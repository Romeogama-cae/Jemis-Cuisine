import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { hashPassword, requireRoles } from '@/lib/server/auth';
import { publishEvent } from '@/lib/server/realtime';
import { getStore, persistStore, sanitizeUser } from '@/lib/server/store';
import { collectAllIdentifiers, generateStaffMatricule } from '@/lib/server/identifiers';

export const dynamic = 'force-dynamic';

const createUserSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Nom complet requis (2 caractères minimum).').max(80),
    username: z
      .string()
      .trim()
      .min(3)
      .max(40)
      .regex(/^[a-zA-Z0-9._-]+$/)
      .optional(),
    role: z.enum(['serveur', 'cuisine', 'caisse', 'livreur', 'gerant']),
    email: z.string().trim().email('Adresse e-mail invalide.').max(120),
    phone: z.string().trim().max(30).optional().or(z.literal('')).nullable(),
    password: z.string().min(6, 'Mot de passe de 6 caractères minimum.').max(128),
    confirmPassword: z.string().min(6).max(128),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Les mots de passe ne correspondent pas.',
  });

const patchUserSchema = z.object({
  id: z.string().min(1),
  fullName: z.string().trim().min(2).max(80).optional(),
  email: z.string().trim().email().max(120).optional(),
  phone: z.string().trim().max(30).optional().or(z.literal('')).nullable(),
  role: z.enum(['serveur', 'cuisine', 'caisse', 'livreur', 'gerant']).optional(),
  approvalStatus: z.enum(['pending', 'approved', 'rejected']).optional(),
  isActive: z.boolean().optional(),
  newPassword: z.string().min(6).max(128).optional(),
});

export async function GET(req: NextRequest) {
  const auth = requireRoles(req, ['gerant']);
  if ('error' in auth) return auth.error;

  return NextResponse.json(
    {
      users: getStore().staffUsers.map(sanitizeUser),
    },
    {
      headers: {
        'Cache-Control': 'no-store, max-age=0',
      },
    }
  );
}

export async function POST(req: NextRequest) {
  const auth = requireRoles(req, ['gerant']);
  if ('error' in auth) return auth.error;

  try {
    const body = await req.json();
    const parsed = createUserSchema.safeParse(body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message;
      return NextResponse.json(
        {
          error:
            firstIssue ||
            'Champs invalides (nom complet, rôle, adresse e-mail et mot de passe confirmé requis).',
        },
        { status: 400 }
      );
    }

    const store = getStore();
    const cleanEmail = parsed.data.email.toLowerCase();
    if (store.staffUsers.some((u) => u.email && u.email.toLowerCase() === cleanEmail)) {
      return NextResponse.json({ error: 'Cette adresse e-mail est déjà utilisée.' }, { status: 409 });
    }

    const usedIds = collectAllIdentifiers(store);
    const matricule = generateStaffMatricule(parsed.data.role, usedIds);
    const cleanUsername = parsed.data.username
      ? parsed.data.username.toLowerCase()
      : matricule.toLowerCase();
    if (store.staffUsers.some((u) => u.username.toLowerCase() === cleanUsername)) {
      return NextResponse.json({ error: 'Cet identifiant existe déjà.' }, { status: 409 });
    }

    const { hash, salt } = hashPassword(parsed.data.password);
    const user = {
      id: crypto.randomUUID(),
      matricule,
      username: cleanUsername,
      email: cleanEmail,
      phone: (parsed.data.phone || '').trim() || null,
      fullName: parsed.data.fullName,
      role: parsed.data.role,
      approvalStatus: 'approved' as const,
      isActive: true,
      createdAt: new Date().toISOString(),
      passwordHash: hash,
      passwordSalt: salt,
    };
    store.staffUsers.push(user);
    persistStore(store);
    publishEvent({ type: 'staff_updated' });
    return NextResponse.json({ user: sanitizeUser(user) }, { status: 201 });
  } catch (err) {
    console.error('[staff/users POST]', err);
    return NextResponse.json({ error: 'Erreur lors de la création du compte.' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const auth = requireRoles(req, ['gerant']);
  if ('error' in auth) return auth.error;

  try {
    const body = await req.json();
    const parsed = patchUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Modification invalide.' }, { status: 400 });
    }

    const store = getStore();
    const user = store.staffUsers.find((u) => u.id === parsed.data.id);
    if (!user) {
      return NextResponse.json({ error: 'Compte introuvable.' }, { status: 404 });
    }

    if (
      user.id === auth.user.id &&
      (parsed.data.isActive === false || parsed.data.approvalStatus === 'rejected')
    ) {
      return NextResponse.json(
        { error: 'Vous ne pouvez pas désactiver ou refuser votre propre compte gérant.' },
        { status: 400 }
      );
    }

    if (parsed.data.email !== undefined) {
      const nextEmail = parsed.data.email.toLowerCase();
      if (store.staffUsers.some((u) => u.id !== user.id && u.email && u.email.toLowerCase() === nextEmail)) {
        return NextResponse.json({ error: 'Cette adresse e-mail est déjà utilisée.' }, { status: 409 });
      }
      user.email = nextEmail;
    }

    if (parsed.data.fullName !== undefined) user.fullName = parsed.data.fullName;
    if (parsed.data.phone !== undefined) user.phone = (parsed.data.phone || '').trim() || null;
    if (parsed.data.role !== undefined) user.role = parsed.data.role;
    if (parsed.data.approvalStatus !== undefined) {
      user.approvalStatus = parsed.data.approvalStatus;
      user.isActive = parsed.data.approvalStatus === 'approved';
    }
    if (parsed.data.isActive !== undefined) user.isActive = parsed.data.isActive;
    if (parsed.data.newPassword) {
      const { hash, salt } = hashPassword(parsed.data.newPassword);
      user.passwordHash = hash;
      user.passwordSalt = salt;
    }

    persistStore(store);
    publishEvent({ type: 'staff_updated' });
    return NextResponse.json({ user: sanitizeUser(user) });
  } catch (err) {
    console.error('[staff/users PATCH]', err);
    return NextResponse.json({ error: 'Erreur lors de la mise à jour.' }, { status: 500 });
  }
}

import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createSession, hashPassword } from '@/lib/server/auth';
import { publishEvent } from '@/lib/server/realtime';
import { getStore, persistStore, sanitizeUser } from '@/lib/server/store';
import { collectAllIdentifiers, generateStaffMatricule } from '@/lib/server/identifiers';

const setupSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Nom complet requis (2 caractères minimum).').max(80),
    role: z.enum(['serveur', 'cuisine', 'caisse', 'livreur', 'gerant']).default('gerant'),
    username: z
      .string()
      .trim()
      .min(3)
      .max(40)
      .regex(/^[a-zA-Z0-9._-]+$/)
      .optional(),
    email: z.string().trim().email('Adresse e-mail invalide.').max(120),
    phone: z.string().trim().max(30).optional().or(z.literal('')).nullable(),
    password: z.string().min(6, 'Mot de passe de 6 caractères minimum.').max(128),
    confirmPassword: z.string().min(6).max(128),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Les mots de passe ne correspondent pas.',
  });

export async function POST(req: NextRequest) {
  try {
    const store = getStore();
    const body = await req.json();
    const parsed = setupSchema.safeParse(body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message;
      return NextResponse.json(
        {
          error:
            firstIssue ||
            'Champs invalides (nom complet, rôle, adresse e-mail valide et confirmation du mot de passe requis).',
        },
        { status: 400 }
      );
    }

    const { fullName, role, username, email, phone, password } = parsed.data;
    const cleanEmail = email.toLowerCase();
    const cleanPhone = (phone || '').trim() || null;

    if (store.staffUsers.some((u) => u.email && u.email.toLowerCase() === cleanEmail)) {
      return NextResponse.json(
        { error: 'Cette adresse e-mail est déjà utilisée.' },
        { status: 409 }
      );
    }

    const usedIds = collectAllIdentifiers(store);
    const matricule = generateStaffMatricule(role, usedIds);
    const resolvedUsername = username
      ? username.toLowerCase()
      : matricule.toLowerCase();
    if (store.staffUsers.some((u) => u.username.toLowerCase() === resolvedUsername)) {
      return NextResponse.json({ error: 'Cet identifiant existe déjà.' }, { status: 409 });
    }

    // Seul le tout premier compte gérant est approuvé automatiquement pour initialiser l'application.
    // Toutes les autres demandes restent en attente jusqu'à validation par un gérant connecté.
    const hasApprovedManager = store.staffUsers.some(
      (u) => u.role === 'gerant' && u.isActive && (u.approvalStatus ?? 'approved') === 'approved'
    );
    const autoApprove = !hasApprovedManager && role === 'gerant';

    const { hash, salt } = hashPassword(password);
    const nowIso = new Date().toISOString();

    const newUser = {
      id: crypto.randomUUID(),
      matricule,
      username: resolvedUsername,
      email: cleanEmail,
      phone: cleanPhone,
      fullName,
      role,
      approvalStatus: autoApprove ? ('approved' as const) : ('pending' as const),
      isActive: autoApprove,
      createdAt: nowIso,
      passwordHash: hash,
      passwordSalt: salt,
    };

    store.staffUsers.push(newUser);
    persistStore(store);
    publishEvent({ type: 'staff_updated' });

    if (!autoApprove) {
      return NextResponse.json(
        {
          pendingApproval: true,
          user: sanitizeUser(newUser),
          message:
            'Votre compte a été créé et attend l’approbation du gérant avant que vous puissiez vous connecter.',
        },
        { status: 201 }
      );
    }

    const token = createSession(newUser.id, newUser.role);
    return NextResponse.json({
      pendingApproval: false,
      token,
      user: sanitizeUser(newUser),
    });
  } catch (err) {
    console.error('[auth/setup]', err);
    return NextResponse.json({ error: 'Erreur lors de la création du compte.' }, { status: 500 });
  }
}

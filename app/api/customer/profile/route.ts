import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { hashPassword, requireCustomer, verifyPassword } from '@/lib/server/auth';
import { getStore, persistStore, sanitizeCustomer } from '@/lib/server/store';

const updateProfileSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Nom complet requis (min. 2 caractères).').max(80).optional(),
    phone: z.string().trim().min(6, 'Numéro de téléphone invalide.').max(30).optional(),
    defaultAddress: z.string().trim().max(300).optional(),
    language: z.enum(['fr', 'en']).optional(),
    currentPassword: z.string().max(128).optional(),
    newPassword: z.string().min(8, 'Le nouveau mot de passe doit contenir au moins 8 caractères.').max(128).optional().or(z.literal('')),
    confirmNewPassword: z.string().max(128).optional(),
  })
  .refine(
    (data) => {
      if (!data.newPassword) return true;
      return data.newPassword === data.confirmNewPassword;
    },
    {
      message: 'Les nouveaux mots de passe ne correspondent pas.',
      path: ['confirmNewPassword'],
    }
  );

export async function PATCH(req: NextRequest) {
  const auth = requireCustomer(req);
  if ('error' in auth) return auth.error;

  try {
    const body = await req.json();
    const parsed = updateProfileSchema.safeParse(body);
    if (!parsed.success) {
      const firstError = parsed.error.issues[0]?.message || 'Informations de profil invalides.';
      return NextResponse.json({ error: firstError }, { status: 400 });
    }

    const store = getStore();
    if (!Array.isArray(store.customerUsers)) {
      return NextResponse.json({ error: 'Compte client introuvable.' }, { status: 404 });
    }

    const target = store.customerUsers.find((c) => c.id === auth.customer.id);
    if (!target) {
      return NextResponse.json({ error: 'Compte client introuvable.' }, { status: 404 });
    }

    if (parsed.data.newPassword && parsed.data.newPassword.length > 0) {
      if (!parsed.data.currentPassword) {
        return NextResponse.json(
          { error: 'Veuillez saisir votre mot de passe actuel pour le modifier.' },
          { status: 400 }
        );
      }
      const valid = verifyPassword(
        parsed.data.currentPassword,
        target.passwordHash,
        target.passwordSalt
      );
      if (!valid) {
        return NextResponse.json(
          { error: 'Le mot de passe actuel est incorrect.' },
          { status: 403 }
        );
      }
      const { hash, salt } = hashPassword(parsed.data.newPassword);
      target.passwordHash = hash;
      target.passwordSalt = salt;
    }

    if (typeof parsed.data.fullName === 'string') {
      target.fullName = parsed.data.fullName.trim();
    }
    if (typeof parsed.data.phone === 'string') {
      target.phone = parsed.data.phone.trim();
    }
    if (typeof parsed.data.defaultAddress === 'string') {
      target.defaultAddress = parsed.data.defaultAddress.trim();
    }
    if (parsed.data.language === 'fr' || parsed.data.language === 'en') {
      target.language = parsed.data.language;
    }
    target.updatedAt = new Date().toISOString();

    persistStore(store);

    return NextResponse.json(
      { customer: sanitizeCustomer(target) },
      { status: 200, headers: { 'Cache-Control': 'no-store, max-age=0' } }
    );
  } catch {
    return NextResponse.json(
      { error: 'Impossible de mettre à jour votre profil.' },
      { status: 500 }
    );
  }
}

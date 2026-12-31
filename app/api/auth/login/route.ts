import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createSession, verifyPassword } from '@/lib/server/auth';
import { getStore, sanitizeUser } from '@/lib/server/store';
import { ROLE_LABELS } from '@/lib/types';

const loginSchema = z.object({
  username: z.string().trim().min(1).max(120),
  password: z.string().min(1).max(128),
  expectedRole: z.enum(['serveur', 'cuisine', 'caisse', 'livreur', 'gerant']).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Identifiant et mot de passe requis.' }, { status: 400 });
    }

    const identifier = parsed.data.username.trim().toLowerCase();
    const user = getStore().staffUsers.find(
      (u) =>
        u.username.toLowerCase() === identifier ||
        (u.matricule && u.matricule.toLowerCase() === identifier) ||
        (u.email && u.email.toLowerCase() === identifier)
    );

    if (!user || !verifyPassword(parsed.data.password, user.passwordHash, user.passwordSalt)) {
      return NextResponse.json(
        { error: 'Identifiant ou mot de passe incorrect.' },
        { status: 401 }
      );
    }

    const approvalStatus = user.approvalStatus ?? 'approved';
    if (approvalStatus === 'pending') {
      return NextResponse.json(
        { error: 'Votre compte est en attente d’approbation par le gérant.' },
        { status: 403 }
      );
    }
    if (approvalStatus === 'rejected') {
      return NextResponse.json(
        { error: 'Votre demande de compte a été refusée par le gérant.' },
        { status: 403 }
      );
    }
    if (!user.isActive) {
      return NextResponse.json(
        { error: 'Ce compte est désactivé. Contactez le gérant.' },
        { status: 403 }
      );
    }

    // Contrôle strict d'interface : chaque membre se connecte uniquement à son poste
    if (parsed.data.expectedRole && user.role !== parsed.data.expectedRole) {
      return NextResponse.json(
        {
          error: `Ce compte appartient au poste « ${ROLE_LABELS[user.role]} ». Veuillez sélectionner l’onglet « ${ROLE_LABELS[user.role]} » pour vous connecter.`,
        },
        { status: 403 }
      );
    }

    const token = createSession(user.id, user.role);
    return NextResponse.json({
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    console.error('[auth/login]', err);
    return NextResponse.json({ error: 'Erreur lors de la connexion.' }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireRoles } from '@/lib/server/auth';
import { publishEvent } from '@/lib/server/realtime';
import { getStore, updateReservationStatus } from '@/lib/server/store';

export const dynamic = 'force-dynamic';

const patchSchema = z.object({
  id: z.string().min(1),
  status: z.enum(['en_attente', 'confirmee', 'annulee']),
  responseNote: z.string().trim().max(300).optional(),
});

export async function GET(req: NextRequest) {
  const auth = requireRoles(req, ['gerant', 'serveur']);
  if ('error' in auth) return auth.error;

  const store = getStore();
  return NextResponse.json(
    {
      reservations: Array.isArray(store.reservations) ? store.reservations : [],
    },
    {
      headers: {
        'Cache-Control': 'no-store, max-age=0',
      },
    }
  );
}

export async function PATCH(req: NextRequest) {
  const auth = requireRoles(req, ['gerant', 'serveur']);
  if ('error' in auth) return auth.error;

  try {
    const body = await req.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Mise à jour invalide.' }, { status: 400 });
    }
    const updated = updateReservationStatus(
      parsed.data.id,
      parsed.data.status,
      parsed.data.responseNote
    );
    if (!updated) {
      return NextResponse.json({ error: 'Réservation introuvable.' }, { status: 404 });
    }
    publishEvent({ type: 'reservations_updated' });
    return NextResponse.json({ reservation: updated });
  } catch {
    return NextResponse.json(
      { error: 'Impossible de mettre à jour la réservation.' },
      { status: 500 }
    );
  }
}

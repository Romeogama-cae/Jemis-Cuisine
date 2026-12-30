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
  assignedWaiterId: z.string().trim().max(120).optional().nullable(),
});

export async function GET(req: NextRequest) {
  const auth = requireRoles(req, ['gerant', 'serveur']);
  if ('error' in auth) return auth.error;

  const store = getStore();
  const allReservations = Array.isArray(store.reservations) ? store.reservations : [];

  if (auth.user.role === 'gerant') {
    const waiters = (store.staffUsers || [])
      .filter(
        (u) =>
          u.role === 'serveur' &&
          u.isActive &&
          (u.approvalStatus ?? 'approved') === 'approved'
      )
      .map((u) => ({
        id: u.id,
        fullName: u.fullName,
        username: u.username,
      }));

    return NextResponse.json(
      {
        reservations: allReservations,
        waiters,
      },
      {
        headers: {
          'Cache-Control': 'no-store, max-age=0',
        },
      }
    );
  }

  // Les serveurs reçoivent uniquement les réservations validées par le gérant et transférées à eux (ou à tous)
  const waiterReservations = allReservations.filter(
    (r) =>
      r.status === 'confirmee' &&
      (!r.assignedWaiterId || r.assignedWaiterId === auth.user.id)
  );

  return NextResponse.json(
    {
      reservations: waiterReservations,
    },
    {
      headers: {
        'Cache-Control': 'no-store, max-age=0',
      },
    }
  );
}

export async function PATCH(req: NextRequest) {
  // Seul le gérant valide/refuse une réservation et choisit le serveur destinataire
  const auth = requireRoles(req, ['gerant']);
  if ('error' in auth) return auth.error;

  try {
    const body = await req.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Mise à jour invalide.' }, { status: 400 });
    }

    const store = getStore();
    let assignedWaiterId: string | null = null;
    let assignedWaiterName: string | null = null;

    if (parsed.data.status === 'confirmee') {
      const activeWaiters = (store.staffUsers || []).filter(
        (u) =>
          u.role === 'serveur' &&
          u.isActive &&
          (u.approvalStatus ?? 'approved') === 'approved'
      );
      const requestedWaiterId = (parsed.data.assignedWaiterId || '').trim();
      if (activeWaiters.length > 0 && (!requestedWaiterId || requestedWaiterId === 'all')) {
        return NextResponse.json(
          { error: 'Veuillez sélectionner le serveur désigné pour cette réservation.' },
          { status: 400 }
        );
      }
      if (requestedWaiterId && requestedWaiterId !== 'all') {
        const waiter = activeWaiters.find((u) => u.id === requestedWaiterId);
        if (!waiter) {
          return NextResponse.json(
            { error: 'Le serveur sélectionné est introuvable ou inactif.' },
            { status: 400 }
          );
        }
        assignedWaiterId = waiter.id;
        assignedWaiterName = waiter.fullName;
      } else {
        assignedWaiterId = null;
        assignedWaiterName = null;
      }
    }

    const nowIso = new Date().toISOString();
    const updated = updateReservationStatus(parsed.data.id, parsed.data.status, {
      responseNote: parsed.data.responseNote,
      assignedWaiterId: parsed.data.status === 'confirmee' ? assignedWaiterId : null,
      assignedWaiterName: parsed.data.status === 'confirmee' ? assignedWaiterName : null,
      validatedByName: parsed.data.status === 'en_attente' ? null : auth.user.fullName,
      validatedAt: parsed.data.status === 'en_attente' ? null : nowIso,
    });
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

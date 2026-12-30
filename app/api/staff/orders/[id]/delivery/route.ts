import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireRoles } from '@/lib/server/auth';
import { getStore, sanitizeOrder, transitionDeliveryOrder } from '@/lib/server/store';

const deliverySchema = z.object({
  action: z.enum(['claim', 'deliver', 'assign']),
  driverId: z.string().trim().max(120).optional().nullable(),
  driverPhone: z.string().trim().max(30).optional().nullable(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = requireRoles(req, ['livreur', 'serveur', 'gerant']);
  if ('error' in auth) return auth.error;

  try {
    const { id } = await context.params;
    const body = await req.json();
    const parsed = deliverySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Action de livraison invalide.' }, { status: 400 });
    }

    let driver: { id: string; fullName: string; phone?: string | null } | null = null;
    if (parsed.data.action === 'assign') {
      if (auth.user.role !== 'gerant' && auth.user.role !== 'serveur') {
        return NextResponse.json(
          { error: 'Seul un gérant ou un serveur peut assigner un livreur.' },
          { status: 403 }
        );
      }
      const driverId = (parsed.data.driverId || '').trim();
      const found = getStore().staffUsers.find(
        (u) =>
          u.id === driverId &&
          u.role === 'livreur' &&
          u.isActive &&
          (u.approvalStatus ?? 'approved') === 'approved'
      );
      if (!found) {
        return NextResponse.json(
          { error: 'Livreur introuvable ou inactif.' },
          { status: 400 }
        );
      }
      driver = {
        id: found.id,
        fullName: found.fullName,
        phone: found.phone ?? null,
      };
    }

    const updated = transitionDeliveryOrder({
      orderId: id,
      action: parsed.data.action,
      actor: {
        id: auth.user.id,
        fullName: auth.user.fullName,
        role: auth.user.role,
        phone: auth.user.phone ?? null,
      },
      driver,
      driverPhoneOverride: parsed.data.driverPhone ?? null,
    });

    return NextResponse.json({ order: sanitizeOrder(updated) });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Action impossible.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

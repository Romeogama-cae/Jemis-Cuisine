import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireRoles } from '@/lib/server/auth';
import { recordOrderPayment, sanitizeOrder } from '@/lib/server/store';

const paySchema = z.object({
  method: z.enum(['especes', 'mobile_money']),
  amountTenderedMinor: z.number().finite().min(0).optional().nullable(),
  mobileProvider: z.enum(['mpesa', 'airtel_money', 'orange_money', 'afrimoney']).optional().nullable(),
  mobileReference: z.string().trim().max(64).optional().nullable(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = requireRoles(req, ['caisse', 'gerant']);
  if ('error' in auth) return auth.error;

  try {
    const body = await req.json();
    const parsed = paySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Informations de paiement invalides.' }, { status: 400 });
    }
    const { id } = await context.params;
    const order = recordOrderPayment({
      orderId: id,
      method: parsed.data.method,
      amountTenderedMinor: parsed.data.amountTenderedMinor,
      mobileProvider: parsed.data.mobileProvider,
      mobileReference: parsed.data.mobileReference,
      actor: { id: auth.user.id, fullName: auth.user.fullName },
    });
    return NextResponse.json({ order: sanitizeOrder(order) });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Erreur lors de l’encaissement.' },
      { status: 400 }
    );
  }
}

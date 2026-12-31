import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireRoles } from '@/lib/server/auth';
import { recordOrderPayment, sanitizeOrder } from '@/lib/server/store';

const paySchema = z.object({
  method: z.enum(['especes', 'mobile_money', 'carte']),
  amountTenderedMinor: z.number().finite().min(0).optional().nullable(),
  mobileProvider: z.enum(['mpesa', 'airtel_money', 'orange_money', 'afrimoney']).optional().nullable(),
  mobilePhone: z.string().trim().max(30).optional().nullable(),
  mobileReference: z.string().trim().max(64).optional().nullable(),
  cardBrand: z.enum(['visa', 'mastercard', 'amex', 'unionpay']).optional().nullable(),
  cardLast4: z.string().trim().regex(/^\d{4}$/).optional().nullable(),
  cardHolder: z.string().trim().max(80).optional().nullable(),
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
      mobilePhone: parsed.data.mobilePhone,
      mobileReference: parsed.data.mobileReference,
      cardBrand: parsed.data.cardBrand,
      cardLast4: parsed.data.cardLast4,
      cardHolder: parsed.data.cardHolder,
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

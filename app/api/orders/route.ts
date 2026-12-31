import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireCustomer } from '@/lib/server/auth';
import { createOrderServerSide, sanitizeOrder } from '@/lib/server/store';

const createOrderSchema = z.object({
  idempotencyKey: z.string().trim().min(8).max(120),
  fulfillment: z.enum(['sur_place', 'a_emporter', 'livraison']),
  tableCode: z.string().trim().max(24).optional().nullable(),
  customerName: z.string().trim().max(80).optional().nullable(),
  customerPhone: z.string().trim().max(30).optional().nullable(),
  customerEmail: z.string().trim().email().max(120).optional().or(z.literal('')).nullable(),
  deliveryAddress: z.string().trim().max(400).optional().nullable(),
  paymentMethod: z.enum(['mobile_money', 'carte', 'especes']),
  paymentMobileProvider: z.enum(['mpesa', 'airtel_money', 'orange_money', 'afrimoney']).optional().nullable(),
  paymentMobilePhone: z.string().trim().max(30).optional().nullable(),
  paymentMobileReference: z.string().trim().max(64).optional().nullable(),
  paymentCardBrand: z.enum(['visa', 'mastercard', 'amex', 'unionpay']).optional().nullable(),
  paymentCardLast4: z.string().trim().regex(/^\d{4}$/).optional().nullable(),
  paymentCardHolder: z.string().trim().max(80).optional().nullable(),
  notes: z.string().trim().max(300).optional(),
  items: z
    .array(
      z.object({
        menuItemId: z.string().min(1).max(80),
        quantity: z.number().int().min(1).max(50),
        note: z.string().trim().max(160).optional(),
      })
    )
    .min(1)
    .max(40),
});

export async function POST(req: NextRequest) {
  const auth = requireCustomer(req);
  if ('error' in auth) {
    return NextResponse.json(
      { error: 'Connexion client requise pour passer une commande.' },
      { status: 401, headers: { 'Cache-Control': 'no-store, max-age=0' } }
    );
  }
  const customer = auth.customer;

  try {
    const body = await req.json();
    const parsed = createOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Données de commande invalides. Vérifiez votre panier et vos coordonnées.' },
        { status: 400 }
      );
    }

    const result = createOrderServerSide({
      idempotencyKey: parsed.data.idempotencyKey,
      fulfillment: parsed.data.fulfillment,
      tableCode: parsed.data.tableCode,
      customerName: parsed.data.customerName || customer?.fullName || null,
      customerPhone: parsed.data.customerPhone || customer?.phone || null,
      customerEmail: parsed.data.customerEmail || customer?.email || null,
      customerId: customer?.id || null,
      deliveryAddress: parsed.data.deliveryAddress || customer?.defaultAddress || null,
      paymentMethod: parsed.data.paymentMethod,
      paymentMobileProvider: parsed.data.paymentMobileProvider ?? null,
      paymentMobilePhone: parsed.data.paymentMobilePhone ?? null,
      paymentMobileReference: parsed.data.paymentMobileReference ?? null,
      paymentCardBrand: parsed.data.paymentCardBrand ?? null,
      paymentCardLast4: parsed.data.paymentCardLast4 ?? null,
      paymentCardHolder: parsed.data.paymentCardHolder ?? null,
      notes: parsed.data.notes,
      items: parsed.data.items,
      source: 'client_qr',
    });

    return NextResponse.json(
      {
        order: sanitizeOrder(result.order),
        trackingToken: result.trackingToken,
        duplicate: result.duplicate,
      },
      { status: result.duplicate ? 200 : 201 }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erreur lors de l’envoi de la commande.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

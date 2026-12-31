import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireRoles } from '@/lib/server/auth';
import { createOrderServerSide, getStore, sanitizeOrder } from '@/lib/server/store';

export const dynamic = 'force-dynamic';

const staffOrderSchema = z.object({
  idempotencyKey: z.string().trim().min(8).max(120),
  fulfillment: z.enum(['sur_place', 'a_emporter', 'livraison']),
  tableCode: z.string().trim().max(24).optional().nullable(),
  customerName: z.string().trim().max(80).optional().nullable(),
  customerPhone: z.string().trim().max(30).optional().nullable(),
  customerEmail: z.string().trim().email().max(120).optional().nullable().or(z.literal('')),
  deliveryAddress: z.string().trim().max(400).optional().nullable(),
  paymentMethod: z.enum(['mobile_money', 'carte', 'especes']),
  paymentMobileProvider: z.enum(['mpesa', 'airtel_money', 'orange_money', 'afrimoney']).optional().nullable(),
  paymentCardBrand: z.enum(['visa', 'mastercard', 'amex', 'unionpay']).optional().nullable(),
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

export async function GET(req: NextRequest) {
  const auth = requireRoles(req, ['serveur', 'cuisine', 'caisse', 'livreur', 'gerant']);
  if ('error' in auth) return auth.error;

  const role = auth.user.role;
  const store = getStore();
  const all = store.orders;

  // Isolation stricte par rôle : la cuisine ne reçoit JAMAIS les commandes non validées par un serveur
  let visible = all;
  if (role === 'cuisine') {
    visible = all
      .filter((o) => o.status === 'validee_cuisine' || o.status === 'prete')
      .sort((a, b) => {
        const ta = new Date(a.validatedAt || a.createdAt).getTime();
        const tb = new Date(b.validatedAt || b.createdAt).getTime();
        return ta - tb; // Ordre FIFO strict
      });
  } else if (role === 'caisse') {
    visible = all.filter((o) => o.status !== 'en_attente_serveur');
  } else if (role === 'livreur') {
    visible = all.filter(
      (o) =>
        o.fulfillment === 'livraison' &&
        (o.status === 'validee_cuisine' ||
          o.status === 'prete' ||
          o.status === 'servie' ||
          o.status === 'payee')
    );
  }

  const drivers =
    role === 'gerant' || role === 'serveur'
      ? (store.staffUsers || [])
          .filter(
            (u) =>
              u.role === 'livreur' &&
              u.isActive &&
              (u.approvalStatus ?? 'approved') === 'approved'
          )
          .map((u) => ({
            id: u.id,
            fullName: u.fullName,
            username: u.username,
            phone: u.phone ?? null,
          }))
      : undefined;

  return NextResponse.json(
    {
      orders: visible.map(sanitizeOrder),
      ...(drivers ? { drivers } : {}),
    },
    {
      headers: {
        'Cache-Control': 'no-store, max-age=0',
      },
    }
  );
}

export async function POST(req: NextRequest) {
  const auth = requireRoles(req, ['serveur', 'gerant']);
  if ('error' in auth) return auth.error;

  try {
    const body = await req.json();
    const parsed = staffOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Données de commande invalides.' }, { status: 400 });
    }

    const result = createOrderServerSide({
      idempotencyKey: parsed.data.idempotencyKey,
      fulfillment: parsed.data.fulfillment,
      tableCode: parsed.data.tableCode,
      customerName: parsed.data.customerName,
      customerPhone: parsed.data.customerPhone,
      customerEmail: parsed.data.customerEmail || null,
      deliveryAddress: parsed.data.deliveryAddress || null,
      paymentMethod: parsed.data.paymentMethod,
      paymentMobileProvider: parsed.data.paymentMobileProvider ?? null,
      paymentCardBrand: parsed.data.paymentCardBrand ?? null,
      notes: parsed.data.notes,
      items: parsed.data.items,
      source: 'serveur',
      actor: { id: auth.user.id, fullName: auth.user.fullName },
    });

    return NextResponse.json(
      { order: sanitizeOrder(result.order), duplicate: result.duplicate },
      { status: result.duplicate ? 200 : 201 }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erreur lors de la création.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

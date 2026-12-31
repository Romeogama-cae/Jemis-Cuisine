import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireCustomer } from '@/lib/server/auth';
import { publishEvent } from '@/lib/server/realtime';
import { createReservationRequest } from '@/lib/server/store';

const reservationSchema = z.object({
  idempotencyKey: z.string().trim().min(8).max(120),
  customerName: z.string().trim().min(2).max(80),
  customerPhone: z.string().trim().min(6).max(30),
  customerEmail: z.string().trim().email().max(120).optional().or(z.literal('')).nullable(),
  date: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().trim().regex(/^\d{2}:\d{2}$/),
  partySize: z.number().int().min(1).max(30),
  zone: z.string().trim().max(40).optional(),
  notes: z.string().trim().max(400).optional(),
  paymentChoice: z.enum(['mobile_money', 'carte', 'express', 'en_ligne']).optional(),
  paymentMobileProvider: z.enum(['mpesa', 'airtel_money', 'orange_money', 'afrimoney']).optional().nullable(),
  paymentMobilePhone: z.string().trim().max(30).optional().nullable(),
  paymentMobileReference: z.string().trim().max(64).optional().nullable(),
  paymentCardBrand: z.enum(['visa', 'mastercard', 'amex', 'unionpay']).optional().nullable(),
  paymentCardLast4: z.string().trim().regex(/^\d{4}$/).optional().nullable(),
  paymentCardHolder: z.string().trim().max(80).optional().nullable(),
});

export async function POST(req: NextRequest) {
  const auth = requireCustomer(req);
  if ('error' in auth) {
    return NextResponse.json(
      { error: 'Connexion client requise pour effectuer une réservation.' },
      { status: 401, headers: { 'Cache-Control': 'no-store, max-age=0' } }
    );
  }
  const customer = auth.customer;

  try {
    const body = await req.json();
    const parsed = reservationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            'Veuillez vérifier vos coordonnées, la date, l’heure et le nombre de personnes.',
        },
        { status: 400 }
      );
    }

    const result = createReservationRequest({
      ...parsed.data,
      customerEmail: parsed.data.customerEmail || customer?.email || null,
      customerId: customer?.id || null,
    });
    if (!result.duplicate) {
      publishEvent({ type: 'reservations_updated' });
    }
    return NextResponse.json(
      {
        reservation: result.reservation,
        duplicate: result.duplicate,
      },
      { status: result.duplicate ? 200 : 201 }
    );
  } catch {
    return NextResponse.json(
      { error: 'Impossible d’enregistrer votre demande de réservation.' },
      { status: 500 }
    );
  }
}

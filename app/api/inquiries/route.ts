import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createCustomerInquiry } from '@/lib/server/store';
import { publishEvent } from '@/lib/server/realtime';

const inquirySchema = z.object({
  idempotencyKey: z.string().trim().min(8).max(120),
  type: z.enum(['contact', 'evenement']),
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().min(6).max(30),
  email: z.string().trim().email().max(120).optional().or(z.literal('')),
  eventType: z.string().trim().max(80).optional().nullable(),
  preferredDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .or(z.literal(''))
    .nullable(),
  guests: z.number().int().min(1).max(200).optional().nullable(),
  message: z.string().trim().min(5).max(1200),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = inquirySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Veuillez renseigner votre nom, téléphone et message (5 caractères min.).' },
        { status: 400 }
      );
    }

    const result = createCustomerInquiry({
      idempotencyKey: parsed.data.idempotencyKey,
      type: parsed.data.type,
      name: parsed.data.name,
      phone: parsed.data.phone,
      email: parsed.data.email || '',
      eventType: parsed.data.eventType || null,
      preferredDate: parsed.data.preferredDate || null,
      guests: parsed.data.guests ?? null,
      message: parsed.data.message,
    });

    if (!result.duplicate) {
      publishEvent({ type: 'inquiries_updated' });
    }

    return NextResponse.json(
      { inquiry: result.inquiry, duplicate: result.duplicate },
      { status: result.duplicate ? 200 : 201 }
    );
  } catch {
    return NextResponse.json(
      { error: 'Impossible d’enregistrer votre message.' },
      { status: 500 }
    );
  }
}

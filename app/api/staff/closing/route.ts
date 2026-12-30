import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireRoles } from '@/lib/server/auth';
import { createDailyClosing, getStore } from '@/lib/server/store';

export const dynamic = 'force-dynamic';

const closingSchema = z.object({
  cashDeclaredMinor: z.number().finite().min(0),
  notes: z.string().trim().max(300).optional(),
});

export async function GET(req: NextRequest) {
  const auth = requireRoles(req, ['caisse', 'gerant']);
  if ('error' in auth) return auth.error;

  const store = getStore();
  return NextResponse.json(
    { closings: store.closings },
    {
      headers: {
        'Cache-Control': 'no-store, max-age=0',
      },
    }
  );
}

export async function POST(req: NextRequest) {
  const auth = requireRoles(req, ['caisse', 'gerant']);
  if ('error' in auth) return auth.error;

  try {
    const body = await req.json();
    const parsed = closingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Montant de caisse invalide.' }, { status: 400 });
    }
    const closing = createDailyClosing({
      cashDeclaredMinor: parsed.data.cashDeclaredMinor,
      notes: parsed.data.notes,
      actor: { id: auth.user.id, fullName: auth.user.fullName },
    });
    return NextResponse.json({ closing }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Erreur lors de la clôture.' },
      { status: 400 }
    );
  }
}

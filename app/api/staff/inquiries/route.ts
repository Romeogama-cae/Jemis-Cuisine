import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireRoles } from '@/lib/server/auth';
import { publishEvent } from '@/lib/server/realtime';
import { getStore, updateInquiryStatus } from '@/lib/server/store';

export const dynamic = 'force-dynamic';

const patchSchema = z.object({
  id: z.string().min(1),
  status: z.enum(['nouveau', 'traite']),
});

export async function GET(req: NextRequest) {
  const auth = requireRoles(req, ['gerant']);
  if ('error' in auth) return auth.error;

  const store = getStore();
  return NextResponse.json({
    inquiries: Array.isArray(store.inquiries) ? store.inquiries : [],
  });
}

export async function PATCH(req: NextRequest) {
  const auth = requireRoles(req, ['gerant']);
  if ('error' in auth) return auth.error;

  try {
    const body = await req.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Statut invalide.' }, { status: 400 });
    }
    const updated = updateInquiryStatus(parsed.data.id, parsed.data.status);
    if (!updated) {
      return NextResponse.json({ error: 'Message introuvable.' }, { status: 404 });
    }
    publishEvent({ type: 'inquiries_updated' });
    return NextResponse.json({ inquiry: updated });
  } catch {
    return NextResponse.json(
      { error: 'Impossible de mettre à jour le message.' },
      { status: 500 }
    );
  }
}

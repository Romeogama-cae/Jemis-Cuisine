import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireRoles } from '@/lib/server/auth';
import { sanitizeOrder, transitionRefuseOrder } from '@/lib/server/store';

const refuseSchema = z.object({
  reason: z.string().trim().min(3).max(240),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = requireRoles(req, ['serveur', 'gerant']);
  if ('error' in auth) return auth.error;

  try {
    const body = await req.json();
    const parsed = refuseSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Veuillez indiquer un motif de refus (minimum 3 caractères).' },
        { status: 400 }
      );
    }
    const { id } = await context.params;
    const order = transitionRefuseOrder(id, parsed.data.reason, {
      id: auth.user.id,
      fullName: auth.user.fullName,
    });
    return NextResponse.json({ order: sanitizeOrder(order) });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Impossible de refuser.' },
      { status: 400 }
    );
  }
}

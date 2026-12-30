import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireRoles } from '@/lib/server/auth';
import { cancelOrderWithAudit, sanitizeOrder } from '@/lib/server/store';

const cancelSchema = z.object({
  reason: z.string().trim().min(3).max(300),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = requireRoles(req, ['caisse', 'gerant']);
  if ('error' in auth) return auth.error;

  try {
    const body = await req.json();
    const parsed = cancelSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Motif d’annulation obligatoire (minimum 3 caractères).' },
        { status: 400 }
      );
    }
    const { id } = await context.params;
    const order = cancelOrderWithAudit({
      orderId: id,
      reason: parsed.data.reason,
      actor: { id: auth.user.id, fullName: auth.user.fullName, role: auth.user.role },
    });
    return NextResponse.json({ order: sanitizeOrder(order) });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Erreur lors de l’annulation.' },
      { status: 400 }
    );
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { requireRoles } from '@/lib/server/auth';
import { sanitizeOrder, transitionServedOrder } from '@/lib/server/store';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = requireRoles(req, ['serveur', 'gerant']);
  if ('error' in auth) return auth.error;

  try {
    const { id } = await context.params;
    const order = transitionServedOrder(id, {
      id: auth.user.id,
      fullName: auth.user.fullName,
    });
    return NextResponse.json({ order: sanitizeOrder(order) });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Impossible de marquer servie.' },
      { status: 400 }
    );
  }
}

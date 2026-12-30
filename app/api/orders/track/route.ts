import { NextRequest, NextResponse } from 'next/server';
import { getStore, hashTrackingToken, sanitizeOrder } from '@/lib/server/store';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const code = (req.nextUrl.searchParams.get('code') || '').trim().toUpperCase();
  const token = (req.nextUrl.searchParams.get('token') || '').trim();

  if (!code || !token) {
    return NextResponse.json({ error: 'Code et jeton de suivi requis.' }, { status: 400 });
  }

  const order = getStore().orders.find((o) => o.orderCode.toUpperCase() === code);
  if (!order) {
    return NextResponse.json({ error: 'Commande introuvable.' }, { status: 404 });
  }

  if (order.trackingTokenHash !== hashTrackingToken(token)) {
    return NextResponse.json({ error: 'Accès non autorisé à cette commande.' }, { status: 403 });
  }

  return NextResponse.json({ order: sanitizeOrder(order) });
}

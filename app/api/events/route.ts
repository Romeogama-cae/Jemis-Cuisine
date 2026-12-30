import { NextRequest } from 'next/server';
import { consumeCustomerSseTicket, consumeSseTicket } from '@/lib/server/auth';
import { subscribeEvents } from '@/lib/server/realtime';
import { getStore, hashTrackingToken } from '@/lib/server/store';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const ticket = req.nextUrl.searchParams.get('ticket');
  const orderCode = (req.nextUrl.searchParams.get('orderCode') || '').trim().toUpperCase();
  const trackToken = (req.nextUrl.searchParams.get('trackToken') || '').trim();

  let scope: 'staff' | 'customer' | 'order' | 'menu' = 'menu';
  let staffRole: string | null = null;
  let allowedOrderCode: string | null = null;

  if (ticket) {
    if (ticket.startsWith('cst_')) {
      const customerAuth = consumeCustomerSseTicket(ticket);
      if (!customerAuth) {
        return new Response('Ticket SSE client invalide ou expiré', { status: 401 });
      }
      scope = 'customer';
    } else {
      const auth = consumeSseTicket(ticket);
      if (!auth) {
        return new Response('Ticket SSE invalide ou expiré', { status: 401 });
      }
      scope = 'staff';
      staffRole = auth.role;
    }
  } else if (orderCode && trackToken) {
    const order = getStore().orders.find((o) => o.orderCode.toUpperCase() === orderCode);
    if (!order || order.trackingTokenHash !== hashTrackingToken(trackToken)) {
      return new Response('Jeton de suivi invalide', { status: 403 });
    }
    scope = 'order';
    allowedOrderCode = order.orderCode.toUpperCase();
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    start(controller) {
      const send = (data: unknown) => {
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
        } catch {
          // Flux fermé
        }
      };

      send({ type: 'connected', scope, ts: new Date().toISOString() });

      const unsubscribe = subscribeEvents((evt) => {
        if (scope === 'menu') {
          if (
            evt.type === 'menu_updated' ||
            evt.type === 'config_updated' ||
            evt.type === 'tables_updated' ||
            evt.type === 'reviews_updated'
          ) {
            send(evt);
          }
          return;
        }
        if (scope === 'customer') {
          if (
            evt.type === 'order_created' ||
            evt.type === 'order_updated' ||
            evt.type === 'reservations_updated' ||
            evt.type === 'menu_updated' ||
            evt.type === 'config_updated' ||
            evt.type === 'reviews_updated'
          ) {
            // Ping sans données sensibles : le client recharge /api/customer/me avec son jeton Bearer
            send({ type: evt.type, ts: evt.ts });
          }
          return;
        }
        if (scope === 'order') {
          if (
            evt.type === 'menu_updated' ||
            evt.type === 'config_updated' ||
            (evt.orderCode && evt.orderCode.toUpperCase() === allowedOrderCode)
          ) {
            send(evt);
          }
          return;
        }
        // Personnel authentifié : cuisine et livreur ne reçoivent pas les notifications en_attente_serveur
        if (
          (staffRole === 'cuisine' || staffRole === 'livreur') &&
          (evt.type === 'order_created' || evt.type === 'order_updated') &&
          evt.status === 'en_attente_serveur'
        ) {
          return;
        }
        // Les réservations concernent uniquement le gérant et les serveurs
        if (
          evt.type === 'reservations_updated' &&
          staffRole !== 'gerant' &&
          staffRole !== 'serveur'
        ) {
          return;
        }
        send(evt);
      });

      const heartbeat = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(`: ping ${Date.now()}\n\n`));
        } catch {
          clearInterval(heartbeat);
        }
      }, 15000);

      req.signal.addEventListener('abort', () => {
        clearInterval(heartbeat);
        unsubscribe();
        try {
          controller.close();
        } catch {
          // Déjà fermé
        }
      });
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    },
  });
}

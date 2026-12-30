import { NextRequest, NextResponse } from 'next/server';
import { requireCustomer } from '@/lib/server/auth';
import { getCustomerOrders, getCustomerReservations } from '@/lib/server/store';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const auth = requireCustomer(req);
  if ('error' in auth) return auth.error;

  const orders = getCustomerOrders(auth.customer);
  const reservations = getCustomerReservations(auth.customer);

  return NextResponse.json(
    {
      customer: auth.customer,
      orders,
      reservations,
    },
    {
      status: 200,
      headers: {
        'Cache-Control': 'no-store, max-age=0',
      },
    }
  );
}

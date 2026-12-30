import { NextRequest, NextResponse } from 'next/server';
import { createCustomerSseTicket, requireCustomer } from '@/lib/server/auth';

export async function POST(req: NextRequest) {
  const auth = requireCustomer(req);
  if ('error' in auth) return auth.error;

  const ticket = createCustomerSseTicket(auth.customer.id);
  return NextResponse.json(
    { ticket },
    { status: 200, headers: { 'Cache-Control': 'no-store, max-age=0' } }
  );
}

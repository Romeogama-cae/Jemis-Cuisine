import { NextRequest, NextResponse } from 'next/server';
import { destroyCustomerSession, getBearerToken } from '@/lib/server/auth';

export async function POST(req: NextRequest) {
  const token = getBearerToken(req);
  if (token) {
    destroyCustomerSession(token);
  }
  return NextResponse.json(
    { ok: true },
    { status: 200, headers: { 'Cache-Control': 'no-store, max-age=0' } }
  );
}

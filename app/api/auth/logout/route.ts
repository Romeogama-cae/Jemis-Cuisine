import { NextRequest, NextResponse } from 'next/server';
import { destroySession, getBearerToken } from '@/lib/server/auth';

export async function POST(req: NextRequest) {
  const token = getBearerToken(req);
  if (token) {
    destroySession(token);
  }
  return NextResponse.json({ ok: true });
}

import { NextRequest, NextResponse } from 'next/server';
import { createSseTicket, getAuthenticatedUser } from '@/lib/server/auth';

export async function POST(req: NextRequest) {
  const user = getAuthenticatedUser(req);
  if (!user) {
    return NextResponse.json({ error: 'Authentification requise.' }, { status: 401 });
  }
  const ticket = createSseTicket(user.id, user.role);
  return NextResponse.json({ ticket });
}

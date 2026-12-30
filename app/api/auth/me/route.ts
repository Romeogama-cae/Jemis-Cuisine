import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/server/auth';
import { getStore } from '@/lib/server/store';

export async function GET(req: NextRequest) {
  const user = getAuthenticatedUser(req);
  const needsInitialSetup = getStore().staffUsers.length === 0;
  if (!user) {
    return NextResponse.json({ user: null, needsInitialSetup }, { status: 401 });
  }
  return NextResponse.json({ user, needsInitialSetup });
}

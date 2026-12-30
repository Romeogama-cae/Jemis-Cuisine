import { NextResponse } from 'next/server';
import { getPublicRestaurantPayload } from '@/lib/server/store';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json(getPublicRestaurantPayload());
}

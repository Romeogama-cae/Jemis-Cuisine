import { NextRequest, NextResponse } from 'next/server';
import { requireRoles } from '@/lib/server/auth';
import { buildManagerReport } from '@/lib/server/store';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const auth = requireRoles(req, ['gerant']);
  if ('error' in auth) return auth.error;

  return NextResponse.json(
    { report: buildManagerReport() },
    {
      headers: {
        'Cache-Control': 'no-store, max-age=0',
      },
    }
  );
}

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireRoles } from '@/lib/server/auth';
import { getAllReviews, moderateCustomerReview } from '@/lib/server/store';

export const dynamic = 'force-dynamic';

const patchSchema = z.object({
  id: z.string().trim().min(1).max(120),
  action: z.enum(['approve', 'reject', 'delete']),
});

export async function GET(req: NextRequest) {
  const auth = requireRoles(req, ['gerant']);
  if ('error' in auth) return auth.error;

  return NextResponse.json(
    {
      reviews: getAllReviews(),
    },
    {
      headers: {
        'Cache-Control': 'no-store, max-age=0',
      },
    }
  );
}

export async function PATCH(req: NextRequest) {
  const auth = requireRoles(req, ['gerant']);
  if ('error' in auth) return auth.error;

  try {
    const body = await req.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Action invalide.' }, { status: 400 });
    }

    const result = moderateCustomerReview({
      id: parsed.data.id,
      action: parsed.data.action,
      actorName: auth.user.fullName,
    });

    if (!result.ok) {
      return NextResponse.json({ error: 'Commentaire introuvable.' }, { status: 404 });
    }

    return NextResponse.json({
      ok: true,
      review: result.review || null,
    });
  } catch {
    return NextResponse.json(
      { error: 'Impossible de mettre à jour ce commentaire.' },
      { status: 500 }
    );
  }
}

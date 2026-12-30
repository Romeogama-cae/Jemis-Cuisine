import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createCustomerReview, getApprovedReviews } from '@/lib/server/store';

export const dynamic = 'force-dynamic';

const reviewSchema = z
  .object({
    rating: z.number().int().min(1).max(5),
    comment: z.string().trim().min(5).max(600),
    isAnonymous: z.boolean(),
    authorName: z.string().trim().max(80).optional().nullable(),
  })
  .superRefine((data, ctx) => {
    if (!data.isAnonymous) {
      const name = (data.authorName || '').trim();
      if (name.length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['authorName'],
          message: 'Veuillez indiquer votre nom ou cocher « Rester anonyme ».',
        });
      }
    }
  });

export async function GET() {
  return NextResponse.json(
    {
      reviews: getApprovedReviews(),
    },
    {
      headers: {
        'Cache-Control': 'no-store, max-age=0',
      },
    }
  );
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = reviewSchema.safeParse(body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message;
      return NextResponse.json(
        {
          error:
            firstIssue ||
            'Veuillez choisir une note (1 à 5) et rédiger un commentaire (5 caractères min.).',
        },
        { status: 400 }
      );
    }

    const review = createCustomerReview({
      rating: parsed.data.rating,
      comment: parsed.data.comment,
      isAnonymous: parsed.data.isAnonymous,
      authorName: parsed.data.isAnonymous ? null : parsed.data.authorName || null,
    });

    return NextResponse.json(
      {
        id: review.id,
        status: review.status,
        message:
          'Merci pour votre commentaire ! Il sera publié après validation par la direction.',
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: 'Impossible d’enregistrer votre commentaire pour le moment.' },
      { status: 500 }
    );
  }
}

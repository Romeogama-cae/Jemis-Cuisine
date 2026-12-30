import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireRoles } from '@/lib/server/auth';
import { publishEvent } from '@/lib/server/realtime';
import { getStore, persistStore, updateCurrency } from '@/lib/server/store';
import { isValidSafeUrl } from '@/lib/types';

export const dynamic = 'force-dynamic';

const configSchema = z.object({
  name: z.string().trim().min(2).max(60).optional(),
  tagline: z.string().trim().max(140).optional(),
  address: z.string().trim().max(220).optional(),
  phone: z.string().trim().max(40).optional(),
  secondaryPhone: z.string().trim().max(40).optional(),
  email: z.string().trim().max(120).optional(),
  instagramHandle: z.string().trim().max(60).optional(),
  instagramUrl: z.string().trim().max(240).optional(),
  facebookUrl: z.string().trim().max(280).optional(),
  whatsappNumber: z.string().trim().max(30).optional(),
  logoUrl: z.string().trim().max(400).optional().nullable(),
  accentColor: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .optional(),
  currency: z.enum(['FC', 'USD']).optional(),
  usdRateFc: z.number().finite().min(500).max(20000).optional(),
  receiptFooter: z.string().trim().max(220).optional(),
});

export async function GET(req: NextRequest) {
  const auth = requireRoles(req, ['gerant']);
  if ('error' in auth) return auth.error;

  return NextResponse.json({ restaurant: getStore().restaurant });
}

export async function PATCH(req: NextRequest) {
  const auth = requireRoles(req, ['gerant']);
  if ('error' in auth) return auth.error;

  try {
    const body = await req.json();
    const parsed = configSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Paramètres invalides.' }, { status: 400 });
    }
    if (parsed.data.logoUrl !== undefined && !isValidSafeUrl(parsed.data.logoUrl)) {
      return NextResponse.json({ error: 'URL de logo invalide.' }, { status: 400 });
    }
    if (parsed.data.instagramUrl !== undefined && parsed.data.instagramUrl && !isValidSafeUrl(parsed.data.instagramUrl)) {
      return NextResponse.json({ error: 'URL Instagram invalide.' }, { status: 400 });
    }
    if (parsed.data.facebookUrl !== undefined && parsed.data.facebookUrl && !isValidSafeUrl(parsed.data.facebookUrl)) {
      return NextResponse.json({ error: 'URL Facebook invalide.' }, { status: 400 });
    }

    const store = getStore();
    if (parsed.data.name !== undefined) store.restaurant.name = parsed.data.name;
    if (parsed.data.tagline !== undefined) store.restaurant.tagline = parsed.data.tagline;
    if (parsed.data.address !== undefined) store.restaurant.address = parsed.data.address;
    if (parsed.data.phone !== undefined) store.restaurant.phone = parsed.data.phone;
    if (parsed.data.secondaryPhone !== undefined) store.restaurant.secondaryPhone = parsed.data.secondaryPhone;
    if (parsed.data.email !== undefined) store.restaurant.email = parsed.data.email;
    if (parsed.data.instagramHandle !== undefined) store.restaurant.instagramHandle = parsed.data.instagramHandle;
    if (parsed.data.instagramUrl !== undefined) store.restaurant.instagramUrl = parsed.data.instagramUrl;
    if (parsed.data.facebookUrl !== undefined) store.restaurant.facebookUrl = parsed.data.facebookUrl;
    if (parsed.data.whatsappNumber !== undefined) store.restaurant.whatsappNumber = parsed.data.whatsappNumber;
    if (parsed.data.logoUrl !== undefined) store.restaurant.logoUrl = parsed.data.logoUrl || null;
    if (parsed.data.accentColor !== undefined) store.restaurant.accentColor = parsed.data.accentColor;
    if (parsed.data.usdRateFc !== undefined) store.restaurant.usdRateFc = parsed.data.usdRateFc;
    if (parsed.data.receiptFooter !== undefined) store.restaurant.receiptFooter = parsed.data.receiptFooter;
    if (parsed.data.currency !== undefined && parsed.data.currency !== store.restaurant.currency) {
      updateCurrency(parsed.data.currency);
    }

    store.restaurant.updatedAt = new Date().toISOString();
    persistStore(store);
    publishEvent({ type: 'config_updated' });
    publishEvent({ type: 'menu_updated' });

    return NextResponse.json({ restaurant: store.restaurant });
  } catch (err) {
    console.error('[staff/config PATCH]', err);
    return NextResponse.json({ error: 'Erreur lors de la sauvegarde.' }, { status: 500 });
  }
}

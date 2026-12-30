import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireRoles } from '@/lib/server/auth';
import { publishEvent } from '@/lib/server/realtime';
import { getStore, persistStore } from '@/lib/server/store';
import { isValidSafeUrl } from '@/lib/types';

export const dynamic = 'force-dynamic';

const createCategorySchema = z.object({
  kind: z.literal('category'),
  name: z.string().trim().min(2).max(60),
});

const createItemSchema = z.object({
  kind: z.literal('item'),
  categoryId: z.string().min(1),
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(260).optional().default(''),
  priceMinor: z.number().int().min(0).max(50_000_000),
  imageUrl: z.string().trim().max(400).optional().nullable(),
  prepMinutes: z.number().int().min(1).max(180).optional().default(15),
  isAvailable: z.boolean().optional().default(true),
});

const patchItemSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(2).max(80).optional(),
  description: z.string().trim().max(260).optional(),
  categoryId: z.string().min(1).optional(),
  priceMinor: z.number().int().min(0).max(50_000_000).optional(),
  imageUrl: z.string().trim().max(400).optional().nullable(),
  prepMinutes: z.number().int().min(1).max(180).optional(),
  isAvailable: z.boolean().optional(),
});

export async function GET(req: NextRequest) {
  const auth = requireRoles(req, ['serveur', 'cuisine', 'caisse', 'gerant']);
  if ('error' in auth) return auth.error;

  const store = getStore();
  return NextResponse.json({
    categories: store.categories.slice().sort((a, b) => a.sortOrder - b.sortOrder),
    menuItems: store.menuItems.slice().sort((a, b) => a.sortOrder - b.sortOrder),
  });
}

export async function POST(req: NextRequest) {
  const auth = requireRoles(req, ['gerant']);
  if ('error' in auth) return auth.error;

  try {
    const body = await req.json();
    const store = getStore();

    if (body?.kind === 'category') {
      const parsed = createCategorySchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: 'Nom de catégorie invalide.' }, { status: 400 });
      }
      const category = {
        id: `cat-${crypto.randomUUID().slice(0, 8)}`,
        name: parsed.data.name,
        sortOrder: store.categories.length + 1,
        isActive: true,
      };
      store.categories.push(category);
      persistStore(store);
      publishEvent({ type: 'menu_updated' });
      return NextResponse.json({ category }, { status: 201 });
    }

    const parsed = createItemSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Données du plat invalides.' }, { status: 400 });
    }
    if (!store.categories.some((c) => c.id === parsed.data.categoryId)) {
      return NextResponse.json({ error: 'Catégorie introuvable.' }, { status: 400 });
    }
    if (!isValidSafeUrl(parsed.data.imageUrl)) {
      return NextResponse.json({ error: 'URL d’image invalide.' }, { status: 400 });
    }

    const item = {
      id: `item-${crypto.randomUUID().slice(0, 8)}`,
      categoryId: parsed.data.categoryId,
      name: parsed.data.name,
      description: parsed.data.description,
      priceMinor: parsed.data.priceMinor,
      imageUrl: parsed.data.imageUrl || null,
      isAvailable: parsed.data.isAvailable,
      prepMinutes: parsed.data.prepMinutes,
      sortOrder: store.menuItems.length + 1,
    };
    store.menuItems.push(item);
    persistStore(store);
    publishEvent({ type: 'menu_updated' });
    return NextResponse.json({ item }, { status: 201 });
  } catch (err) {
    console.error('[staff/menu POST]', err);
    return NextResponse.json({ error: 'Erreur lors de la création.' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const auth = requireRoles(req, ['gerant']);
  if ('error' in auth) return auth.error;

  try {
    const body = await req.json();
    const parsed = patchItemSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Modification invalide.' }, { status: 400 });
    }
    const store = getStore();
    const item = store.menuItems.find((i) => i.id === parsed.data.id);
    if (!item) {
      return NextResponse.json({ error: 'Plat introuvable.' }, { status: 404 });
    }
    if (parsed.data.imageUrl !== undefined && !isValidSafeUrl(parsed.data.imageUrl)) {
      return NextResponse.json({ error: 'URL d’image invalide.' }, { status: 400 });
    }
    if (parsed.data.categoryId !== undefined && !store.categories.some((c) => c.id === parsed.data.categoryId)) {
      return NextResponse.json({ error: 'Catégorie introuvable.' }, { status: 400 });
    }

    if (parsed.data.name !== undefined) item.name = parsed.data.name;
    if (parsed.data.description !== undefined) item.description = parsed.data.description;
    if (parsed.data.categoryId !== undefined) item.categoryId = parsed.data.categoryId;
    if (parsed.data.priceMinor !== undefined) item.priceMinor = parsed.data.priceMinor;
    if (parsed.data.imageUrl !== undefined) item.imageUrl = parsed.data.imageUrl || null;
    if (parsed.data.prepMinutes !== undefined) item.prepMinutes = parsed.data.prepMinutes;
    if (parsed.data.isAvailable !== undefined) item.isAvailable = parsed.data.isAvailable;

    persistStore(store);
    publishEvent({ type: 'menu_updated' });
    return NextResponse.json({ item });
  } catch (err) {
    console.error('[staff/menu PATCH]', err);
    return NextResponse.json({ error: 'Erreur lors de la mise à jour.' }, { status: 500 });
  }
}

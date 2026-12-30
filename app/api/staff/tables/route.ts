import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireRoles } from '@/lib/server/auth';
import { publishEvent } from '@/lib/server/realtime';
import { getStore, persistStore } from '@/lib/server/store';

export const dynamic = 'force-dynamic';

const createTableSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2)
    .max(16)
    .regex(/^[a-zA-Z0-9_-]+$/),
  label: z.string().trim().min(2).max(40),
  zone: z.string().trim().min(2).max(40).default('Salle'),
  capacity: z.number().int().min(1).max(30).default(4),
});

const patchTableSchema = z.object({
  id: z.string().min(1),
  label: z.string().trim().min(2).max(40).optional(),
  zone: z.string().trim().min(2).max(40).optional(),
  capacity: z.number().int().min(1).max(30).optional(),
  isActive: z.boolean().optional(),
});

export async function GET(req: NextRequest) {
  const auth = requireRoles(req, ['serveur', 'caisse', 'gerant']);
  if ('error' in auth) return auth.error;

  return NextResponse.json({ tables: getStore().tables });
}

export async function POST(req: NextRequest) {
  const auth = requireRoles(req, ['gerant']);
  if ('error' in auth) return auth.error;

  try {
    const body = await req.json();
    const parsed = createTableSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Code ou libellé de table invalide.' }, { status: 400 });
    }
    const store = getStore();
    const cleanCode = parsed.data.code.toUpperCase();
    if (store.tables.some((t) => t.code.toUpperCase() === cleanCode)) {
      return NextResponse.json({ error: `Le code ${cleanCode} existe déjà.` }, { status: 409 });
    }
    const table = {
      id: `tbl-${crypto.randomUUID().slice(0, 8)}`,
      code: cleanCode,
      label: parsed.data.label,
      zone: parsed.data.zone,
      capacity: parsed.data.capacity,
      isActive: true,
    };
    store.tables.push(table);
    persistStore(store);
    publishEvent({ type: 'tables_updated' });
    return NextResponse.json({ table }, { status: 201 });
  } catch (err) {
    console.error('[staff/tables POST]', err);
    return NextResponse.json({ error: 'Erreur lors de la création de table.' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const auth = requireRoles(req, ['gerant']);
  if ('error' in auth) return auth.error;

  try {
    const body = await req.json();
    const parsed = patchTableSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Données invalides.' }, { status: 400 });
    }
    const store = getStore();
    const table = store.tables.find((t) => t.id === parsed.data.id);
    if (!table) {
      return NextResponse.json({ error: 'Table introuvable.' }, { status: 404 });
    }
    if (parsed.data.label !== undefined) table.label = parsed.data.label;
    if (parsed.data.zone !== undefined) table.zone = parsed.data.zone;
    if (parsed.data.capacity !== undefined) table.capacity = parsed.data.capacity;
    if (parsed.data.isActive !== undefined) table.isActive = parsed.data.isActive;

    persistStore(store);
    publishEvent({ type: 'tables_updated' });
    return NextResponse.json({ table });
  } catch (err) {
    console.error('[staff/tables PATCH]', err);
    return NextResponse.json({ error: 'Erreur lors de la mise à jour.' }, { status: 500 });
  }
}

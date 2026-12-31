import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createCustomerSession, hashPassword } from '@/lib/server/auth';
import {
  getCustomerOrders,
  getCustomerReservations,
  getStore,
  persistStore,
  sanitizeCustomer,
  type StoredCustomerUser,
} from '@/lib/server/store';
import { collectAllIdentifiers, generateCustomerCode } from '@/lib/server/identifiers';

const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Nom complet requis (min. 2 caractères).').max(80),
    email: z.string().trim().email('Adresse e-mail invalide.').max(120),
    phone: z.string().trim().min(6, 'Numéro de téléphone invalide.').max(30),
    defaultAddress: z.string().trim().max(300).optional(),
    language: z.enum(['fr', 'en']).optional(),
    password: z.string().min(8, 'Le mot de passe doit contenir au moins 8 caractères.').max(128),
    confirmPassword: z.string().min(1),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Les mots de passe ne correspondent pas.',
    path: ['confirmPassword'],
  });

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      const firstError = parsed.error.issues[0]?.message || 'Informations invalides.';
      return NextResponse.json({ error: firstError }, { status: 400 });
    }

    const store = getStore();
    if (!Array.isArray(store.customerUsers)) {
      store.customerUsers = [];
    }

    const normalizedEmail = parsed.data.email.trim().toLowerCase();
    const exists = store.customerUsers.some(
      (c) => c.email.trim().toLowerCase() === normalizedEmail
    );
    if (exists) {
      return NextResponse.json(
        { error: 'Un compte client existe déjà avec cette adresse e-mail.' },
        { status: 409 }
      );
    }

    const { hash, salt } = hashPassword(parsed.data.password);
    const nowIso = new Date().toISOString();
    const usedIds = collectAllIdentifiers(store);

    const newCustomer: StoredCustomerUser = {
      id: `cus-${crypto.randomUUID()}`,
      customerCode: generateCustomerCode(usedIds),
      fullName: parsed.data.fullName.trim(),
      email: normalizedEmail,
      phone: parsed.data.phone.trim(),
      defaultAddress: (parsed.data.defaultAddress || '').trim(),
      language: parsed.data.language === 'en' ? 'en' : 'fr',
      createdAt: nowIso,
      updatedAt: nowIso,
      passwordHash: hash,
      passwordSalt: salt,
    };

    store.customerUsers.unshift(newCustomer);
    persistStore(store);

    const token = createCustomerSession(newCustomer.id);
    const safeCustomer = sanitizeCustomer(newCustomer);

    return NextResponse.json(
      {
        token,
        customer: safeCustomer,
        orders: getCustomerOrders(safeCustomer),
        reservations: getCustomerReservations(safeCustomer),
      },
      {
        status: 201,
        headers: { 'Cache-Control': 'no-store, max-age=0' },
      }
    );
  } catch {
    return NextResponse.json(
      { error: 'Impossible de créer votre compte client pour le moment.' },
      { status: 500 }
    );
  }
}

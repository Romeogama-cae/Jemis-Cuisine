import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createCustomerSession, verifyPassword } from '@/lib/server/auth';
import {
  getCustomerOrders,
  getCustomerReservations,
  getStore,
  sanitizeCustomer,
} from '@/lib/server/store';

const loginSchema = z.object({
  email: z.string().trim().email('Adresse e-mail invalide.').max(120),
  password: z.string().min(1, 'Mot de passe requis.').max(128),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Veuillez renseigner une adresse e-mail et un mot de passe valides.' },
        { status: 400 }
      );
    }

    const normalizedEmail = parsed.data.email.trim().toLowerCase();
    const users = getStore().customerUsers;
    const customer = Array.isArray(users)
      ? users.find((c) => c.email.trim().toLowerCase() === normalizedEmail)
      : undefined;

    if (!customer || !verifyPassword(parsed.data.password, customer.passwordHash, customer.passwordSalt)) {
      return NextResponse.json(
        { error: 'Adresse e-mail ou mot de passe incorrect.' },
        { status: 401 }
      );
    }

    const token = createCustomerSession(customer.id);
    const safeCustomer = sanitizeCustomer(customer);

    return NextResponse.json(
      {
        token,
        customer: safeCustomer,
        orders: getCustomerOrders(safeCustomer),
        reservations: getCustomerReservations(safeCustomer),
      },
      {
        status: 200,
        headers: { 'Cache-Control': 'no-store, max-age=0' },
      }
    );
  } catch {
    return NextResponse.json(
      { error: 'Impossible de vous connecter pour le moment.' },
      { status: 500 }
    );
  }
}

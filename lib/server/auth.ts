import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import type { PublicCustomerUser, PublicStaffUser, StaffRole } from '@/lib/types';
import { getStore, sanitizeCustomer, sanitizeUser } from '@/lib/server/store';

interface SessionEntry {
  userId: string;
  role: StaffRole;
  createdAt: number;
  expiresAt: number;
}

interface CustomerSessionEntry {
  customerId: string;
  createdAt: number;
  expiresAt: number;
}

interface SseTicketEntry {
  userId: string;
  role: StaffRole;
  expiresAt: number;
}

interface CustomerSseTicketEntry {
  customerId: string;
  expiresAt: number;
}

const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 heures
const CUSTOMER_SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 jours
const SSE_TICKET_TTL_MS = 30 * 1000; // 30 secondes, usage unique

const globalForAuth = globalThis as unknown as {
  __restaurantSessions?: Map<string, SessionEntry>;
  __restaurantSseTickets?: Map<string, SseTicketEntry>;
  __customerSessions?: Map<string, CustomerSessionEntry>;
  __customerSseTickets?: Map<string, CustomerSseTicketEntry>;
  __restaurantSessionSecret?: string;
};

function getSessionSecret(): string {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) {
    return process.env.SESSION_SECRET;
  }
  if (!globalForAuth.__restaurantSessionSecret) {
    globalForAuth.__restaurantSessionSecret = crypto.randomBytes(32).toString('hex');
  }
  return globalForAuth.__restaurantSessionSecret;
}

function getSessions(): Map<string, SessionEntry> {
  if (!globalForAuth.__restaurantSessions) {
    globalForAuth.__restaurantSessions = new Map();
  }
  return globalForAuth.__restaurantSessions;
}

function getSseTickets(): Map<string, SseTicketEntry> {
  if (!globalForAuth.__restaurantSseTickets) {
    globalForAuth.__restaurantSseTickets = new Map();
  }
  return globalForAuth.__restaurantSseTickets;
}

function hashSessionToken(token: string): string {
  return crypto
    .createHmac('sha256', getSessionSecret())
    .update(token)
    .digest('hex');
}

export function hashPassword(password: string, existingSalt?: string): { hash: string; salt: string } {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash: derived, salt };
}

export function verifyPassword(password: string, storedHash: string, salt: string): boolean {
  const { hash } = hashPassword(password, salt);
  const a = Buffer.from(hash, 'hex');
  const b = Buffer.from(storedHash, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

const ROLE_PREFIX: Record<StaffRole, string> = {
  gerant: 'ger',
  serveur: 'srv',
  cuisine: 'cui',
  caisse: 'cai',
  livreur: 'liv',
};

export function generateStaffUsername(
  role: StaffRole,
  existingUsers: { username: string; matricule?: string | null }[]
): string {
  const taken = new Set<string>();
  for (const u of existingUsers) {
    if (u.username) taken.add(u.username.toUpperCase());
    if (u.matricule) taken.add(u.matricule.toUpperCase());
  }
  const prefix = ROLE_PREFIX[role].toUpperCase();
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const bytes = crypto.randomBytes(6);
    let seg = '';
    for (let i = 0; i < 6; i += 1) seg += alphabet[bytes[i] % alphabet.length];
    const candidate = `MAT-${prefix}-${seg}`;
    if (!taken.has(candidate)) return candidate;
  }
  return `MAT-${prefix}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
}

export function createSession(userId: string, role: StaffRole): string {
  const token = crypto.randomBytes(32).toString('base64url');
  const tokenKey = hashSessionToken(token);
  const now = Date.now();
  getSessions().set(tokenKey, {
    userId,
    role,
    createdAt: now,
    expiresAt: now + SESSION_TTL_MS,
  });
  return token;
}

export function destroySession(token: string): void {
  const tokenKey = hashSessionToken(token);
  getSessions().delete(tokenKey);
}

export function createSseTicket(userId: string, role: StaffRole): string {
  const ticket = crypto.randomBytes(24).toString('base64url');
  getSseTickets().set(ticket, {
    userId,
    role,
    expiresAt: Date.now() + SSE_TICKET_TTL_MS,
  });
  return ticket;
}

export function consumeSseTicket(ticket: string): { userId: string; role: StaffRole } | null {
  const map = getSseTickets();
  const entry = map.get(ticket);
  if (!entry) return null;
  map.delete(ticket);
  if (entry.expiresAt < Date.now()) return null;
  const user = getStore().staffUsers.find(
    (u) => u.id === entry.userId && u.isActive && (u.approvalStatus ?? 'approved') === 'approved'
  );
  if (!user) return null;
  return { userId: user.id, role: user.role };
}

export function getBearerToken(req: NextRequest): string | null {
  const header = req.headers.get('authorization');
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token.length > 10 ? token : null;
}

export function getAuthenticatedUser(req: NextRequest): PublicStaffUser | null {
  const token = getBearerToken(req);
  if (!token) return null;
  const tokenKey = hashSessionToken(token);
  const entry = getSessions().get(tokenKey);
  if (!entry) return null;
  if (entry.expiresAt < Date.now()) {
    getSessions().delete(tokenKey);
    return null;
  }
  const user = getStore().staffUsers.find(
    (u) => u.id === entry.userId && u.isActive && (u.approvalStatus ?? 'approved') === 'approved'
  );
  if (!user) {
    getSessions().delete(tokenKey);
    return null;
  }
  return sanitizeUser(user);
}

export function requireRoles(
  req: NextRequest,
  allowedRoles: StaffRole[]
): { user: PublicStaffUser } | { error: NextResponse } {
  const user = getAuthenticatedUser(req);
  if (!user) {
    return {
      error: NextResponse.json(
        { error: 'Authentification requise.' },
        { status: 401 }
      ),
    };
  }
  if (!allowedRoles.includes(user.role)) {
    return {
      error: NextResponse.json(
        { error: 'Accès refusé pour votre rôle.' },
        { status: 403 }
      ),
    };
  }
  return { user };
}

function getCustomerSessions(): Map<string, CustomerSessionEntry> {
  if (!globalForAuth.__customerSessions) {
    globalForAuth.__customerSessions = new Map();
  }
  return globalForAuth.__customerSessions;
}

function getCustomerSseTickets(): Map<string, CustomerSseTicketEntry> {
  if (!globalForAuth.__customerSseTickets) {
    globalForAuth.__customerSseTickets = new Map();
  }
  return globalForAuth.__customerSseTickets;
}

function hashCustomerSessionToken(token: string): string {
  return crypto
    .createHmac('sha256', getSessionSecret())
    .update(`customer:${token}`)
    .digest('hex');
}

export function createCustomerSession(customerId: string): string {
  const token = crypto.randomBytes(32).toString('base64url');
  const tokenKey = hashCustomerSessionToken(token);
  const now = Date.now();
  getCustomerSessions().set(tokenKey, {
    customerId,
    createdAt: now,
    expiresAt: now + CUSTOMER_SESSION_TTL_MS,
  });
  return token;
}

export function destroyCustomerSession(token: string): void {
  const tokenKey = hashCustomerSessionToken(token);
  getCustomerSessions().delete(tokenKey);
}

export function createCustomerSseTicket(customerId: string): string {
  const ticket = `cst_${crypto.randomBytes(24).toString('base64url')}`;
  getCustomerSseTickets().set(ticket, {
    customerId,
    expiresAt: Date.now() + SSE_TICKET_TTL_MS,
  });
  return ticket;
}

export function consumeCustomerSseTicket(ticket: string): { customerId: string } | null {
  const map = getCustomerSseTickets();
  const entry = map.get(ticket);
  if (!entry) return null;
  map.delete(ticket);
  if (entry.expiresAt < Date.now()) return null;
  const users = getStore().customerUsers;
  const customer = Array.isArray(users)
    ? users.find((c) => c.id === entry.customerId)
    : undefined;
  if (!customer) return null;
  return { customerId: customer.id };
}

export function getAuthenticatedCustomer(req: NextRequest): PublicCustomerUser | null {
  const token = getBearerToken(req);
  if (!token) return null;
  const tokenKey = hashCustomerSessionToken(token);
  const entry = getCustomerSessions().get(tokenKey);
  if (!entry) return null;
  if (entry.expiresAt < Date.now()) {
    getCustomerSessions().delete(tokenKey);
    return null;
  }
  const users = getStore().customerUsers;
  const customer = Array.isArray(users)
    ? users.find((c) => c.id === entry.customerId)
    : undefined;
  if (!customer) {
    getCustomerSessions().delete(tokenKey);
    return null;
  }
  return sanitizeCustomer(customer);
}

export function requireCustomer(
  req: NextRequest
): { customer: PublicCustomerUser } | { error: NextResponse } {
  const customer = getAuthenticatedCustomer(req);
  if (!customer) {
    return {
      error: NextResponse.json(
        { error: 'Connexion client requise.' },
        { status: 401 }
      ),
    };
  }
  return { customer };
}

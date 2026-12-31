import crypto from 'crypto';
import type { StaffRole } from '@/lib/types';

/**
 * Alphabet lisible sans ambiguïté (exclut 0, O, 1, I) pour tous les matricules et codes.
 */
const SAFE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const ROLE_MATRICULE_CODE: Record<StaffRole, string> = {
  gerant: 'GER',
  serveur: 'SRV',
  cuisine: 'CUI',
  caisse: 'CAI',
  livreur: 'LIV',
};

function randomSegment(length: number): string {
  const bytes = crypto.randomBytes(length);
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += SAFE_ALPHABET[bytes[i] % SAFE_ALPHABET.length];
  }
  return out;
}

export function collectAllIdentifiers(store: {
  staffUsers?: { matricule?: string | null; username?: string | null }[];
  customerUsers?: { customerCode?: string | null }[];
  orders?: { orderCode?: string | null; receiptNumber?: string | null }[];
  reservations?: { reservationCode?: string | null; voucherCode?: string | null }[];
  inquiries?: { inquiryCode?: string | null }[];
}): Set<string> {
  const used = new Set<string>();
  const add = (val: string | null | undefined) => {
    if (val) used.add(val.trim().toUpperCase());
  };

  for (const u of store.staffUsers || []) {
    add(u.matricule);
    add(u.username);
  }
  for (const c of store.customerUsers || []) {
    add(c.customerCode);
  }
  for (const o of store.orders || []) {
    add(o.orderCode);
    add(o.receiptNumber);
  }
  for (const r of store.reservations || []) {
    add(r.reservationCode);
    add(r.voucherCode);
  }
  for (const q of store.inquiries || []) {
    add(q.inquiryCode);
  }
  return used;
}

function generateUniqueWithPrefix(
  prefix: string,
  segmentLength: number,
  taken: Set<string>
): string {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const candidate = `${prefix}-${randomSegment(segmentLength)}`;
    const normalized = candidate.toUpperCase();
    if (!taken.has(normalized)) {
      taken.add(normalized);
      return candidate;
    }
  }
  const fallback = `${prefix}-${crypto.randomBytes(5).toString('hex').toUpperCase()}`;
  taken.add(fallback);
  return fallback;
}

export function generateStaffMatricule(role: StaffRole, taken: Set<string>): string {
  return generateUniqueWithPrefix(`MAT-${ROLE_MATRICULE_CODE[role]}`, 6, taken);
}

export function generateCustomerCode(taken: Set<string>): string {
  return generateUniqueWithPrefix('CLI', 6, taken);
}

export function generateOrderCode(taken: Set<string>): string {
  return generateUniqueWithPrefix('CMD', 6, taken);
}

export function generateReceiptNumber(taken: Set<string>, year = new Date().getFullYear()): string {
  return generateUniqueWithPrefix(`REC-${year}`, 6, taken);
}

export function generateReservationCode(taken: Set<string>): string {
  return generateUniqueWithPrefix('RES', 6, taken);
}

export function generateVoucherCode(
  type: 'bon_paiement' | 'bon_confirmation',
  taken: Set<string>
): string {
  const prefix = type === 'bon_paiement' ? 'BON-PAY' : 'BON-RES';
  return generateUniqueWithPrefix(prefix, 6, taken);
}

export function generateInquiryCode(taken: Set<string>): string {
  return generateUniqueWithPrefix('MSG', 6, taken);
}

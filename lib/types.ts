export type StaffRole = 'serveur' | 'cuisine' | 'caisse' | 'livreur' | 'gerant';
export type CurrencyCode = 'FC' | 'USD';
export type SiteLanguage = 'fr' | 'en';
export type FulfillmentType = 'sur_place' | 'a_emporter' | 'livraison';
export type DeliveryStatus = 'en_attente_livreur' | 'en_cours' | 'livree';
export type PaymentMethod = 'mobile_money' | 'carte' | 'especes';
export type MobileMoneyProvider = 'mpesa' | 'airtel_money' | 'orange_money' | 'afrimoney';
export type CardBrand = 'visa' | 'mastercard' | 'amex' | 'unionpay';
export type ReservationPaymentChoice = 'mobile_money' | 'carte' | 'express' | 'en_ligne';
export type ReservationVoucherType = 'bon_paiement' | 'bon_confirmation';

export type OrderStatus =
  | 'en_attente_serveur'
  | 'validee_cuisine'
  | 'prete'
  | 'servie'
  | 'payee'
  | 'refusee'
  | 'annulee';

export interface OpeningHourRow {
  label: string;
  value: string;
}

export interface RestaurantConfig {
  name: string;
  tagline: string;
  address: string;
  phone: string;
  secondaryPhone?: string;
  email?: string;
  instagramHandle?: string;
  instagramUrl?: string;
  facebookUrl?: string;
  whatsappNumber?: string;
  hours?: OpeningHourRow[];
  googleRatingLabel?: string;
  logoUrl: string | null;
  accentColor: string;
  currency: CurrencyCode;
  usdRateFc: number;
  receiptFooter: string;
  updatedAt: string;
}

export interface MenuCategory {
  id: string;
  name: string;
  sortOrder: number;
  isActive: boolean;
}

export interface MenuItem {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  /** Stocké en unité entière FC (ex: 35000 = 35 000 FC) ou cents USD si currency = USD. */
  priceMinor: number;
  imageUrl: string | null;
  isAvailable: boolean;
  prepMinutes: number;
  sortOrder: number;
}

export interface DiningTable {
  id: string;
  code: string;
  label: string;
  zone: string;
  capacity: number;
  isActive: boolean;
}

export type StaffApprovalStatus = 'pending' | 'approved' | 'rejected';

export interface PublicStaffUser {
  id: string;
  matricule?: string;
  username: string;
  email?: string | null;
  phone?: string | null;
  fullName: string;
  role: StaffRole;
  approvalStatus?: StaffApprovalStatus;
  isActive: boolean;
  createdAt: string;
}

export interface PublicCustomerUser {
  id: string;
  customerCode?: string;
  fullName: string;
  email: string;
  phone: string;
  defaultAddress: string;
  language: SiteLanguage;
  createdAt: string;
  updatedAt: string;
}

export interface OrderItem {
  id: string;
  menuItemId: string;
  name: string;
  unitPriceMinor: number;
  quantity: number;
  lineTotalMinor: number;
  note: string;
}

export interface PaymentRecord {
  method: PaymentMethod;
  amountDueMinor: number;
  amountTenderedMinor: number | null;
  changeDueMinor: number | null;
  mobileProvider: MobileMoneyProvider | null;
  mobilePhone?: string | null;
  mobileReference: string | null;
  cardBrand?: CardBrand | null;
  cardLast4?: string | null;
  cardHolder?: string | null;
  cashierId: string;
  cashierName: string;
  paidAt: string;
}

export interface CancellationRecord {
  id: string;
  orderId: string;
  orderCode: string;
  previousStatus: OrderStatus;
  reason: string;
  authorId: string;
  authorName: string;
  authorRole: StaffRole;
  amountMinor: number;
  currency: CurrencyCode;
  createdAt: string;
}

export interface Order {
  id: string;
  orderCode: string;
  idempotencyKey: string;
  tableId: string | null;
  tableCode: string | null;
  tableLabel: string | null;
  fulfillment: FulfillmentType;
  customerName: string | null;
  customerPhone: string | null;
  customerEmail?: string | null;
  customerId?: string | null;
  deliveryAddress?: string | null;
  paymentMethod: PaymentMethod;
  paymentMobileProvider?: MobileMoneyProvider | null;
  paymentMobilePhone?: string | null;
  paymentMobileReference?: string | null;
  paymentCardBrand?: CardBrand | null;
  paymentCardLast4?: string | null;
  paymentCardHolder?: string | null;
  status: OrderStatus;
  items: OrderItem[];
  totalMinor: number;
  currency: CurrencyCode;
  notes: string;
  source: 'client_qr' | 'serveur';
  createdAt: string;
  validatedById: string | null;
  validatedByName: string | null;
  validatedAt: string | null;
  readyById: string | null;
  readyByName: string | null;
  readyAt: string | null;
  servedById: string | null;
  servedByName: string | null;
  servedAt: string | null;
  driverId?: string | null;
  driverName?: string | null;
  driverPhone?: string | null;
  deliveryStatus?: DeliveryStatus | null;
  driverAssignedAt?: string | null;
  deliveredAt?: string | null;
  paidAt: string | null;
  receiptNumber: string | null;
  payment: PaymentRecord | null;
  refusalReason: string | null;
  refusedByName: string | null;
  refusedAt: string | null;
  cancellation: CancellationRecord | null;
}

export interface DailyClosing {
  id: string;
  businessDate: string;
  closedAt: string;
  closedById: string;
  closedByName: string;
  ordersPaidCount: number;
  ordersCancelledCount: number;
  cashExpectedMinor: number;
  cashDeclaredMinor: number;
  cashVarianceMinor: number;
  mobileMoneyByProvider: Record<MobileMoneyProvider, number>;
  mobileMoneyTotalMinor: number;
  cardTotalMinor?: number;
  cardByBrand?: Record<CardBrand, number>;
  totalNetMinor: number;
  currency: CurrencyCode;
  notes: string;
}

export interface ManagerReport {
  businessDate: string;
  currency: CurrencyCode;
  salesNetMinor: number;
  salesGrossMinor: number;
  cancelledAmountMinor: number;
  paidCount: number;
  activeCount: number;
  pendingWaiterCount: number;
  refusedCount: number;
  cancelledCount: number;
  cashTotalMinor: number;
  cardTotalMinor?: number;
  cardByBrand?: Record<CardBrand, number>;
  mobileMoneyTotalMinor: number;
  mobileMoneyByProvider: Record<MobileMoneyProvider, number>;
  avgPrepMinutes: number | null;
  avgServiceMinutes: number | null;
  hourlySales: { hour: string; totalMinor: number; orders: number }[];
  topItems: { name: string; quantity: number; revenueMinor: number }[];
  cancellations: CancellationRecord[];
  closings: DailyClosing[];
}

export type ReservationStatus = 'en_attente' | 'confirmee' | 'annulee';

export interface ReservationRequest {
  id: string;
  reservationCode: string;
  idempotencyKey: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  customerId?: string | null;
  date: string;
  time: string;
  partySize: number;
  zone: string;
  notes: string;
  paymentChoice?: ReservationPaymentChoice;
  paymentMobileProvider?: MobileMoneyProvider | null;
  paymentMobilePhone?: string | null;
  paymentMobileReference?: string | null;
  paymentCardBrand?: CardBrand | null;
  paymentCardLast4?: string | null;
  paymentCardHolder?: string | null;
  voucherCode?: string | null;
  voucherType?: ReservationVoucherType | null;
  voucherGeneratedAt?: string | null;
  status: ReservationStatus;
  responseNote?: string | null;
  assignedWaiterId?: string | null;
  assignedWaiterName?: string | null;
  validatedByName?: string | null;
  validatedAt?: string | null;
  createdAt: string;
}

export type InquiryType = 'contact' | 'evenement';
export type InquiryStatus = 'nouveau' | 'traite';

export interface CustomerInquiry {
  id: string;
  inquiryCode: string;
  idempotencyKey: string;
  type: InquiryType;
  name: string;
  phone: string;
  email: string;
  eventType?: string | null;
  preferredDate?: string | null;
  guests?: number | null;
  message: string;
  status: InquiryStatus;
  createdAt: string;
}

export interface ExperiencePost {
  id: string;
  category: string;
  title: string;
  summary: string;
  body: string;
  imageUrl: string;
  scheduleLabel: string;
  createdAt: string;
}

export type ReviewStatus = 'en_attente' | 'approuve' | 'rejete';

export interface CustomerReview {
  id: string;
  authorName: string | null;
  isAnonymous: boolean;
  rating: number;
  comment: string;
  status: ReviewStatus;
  createdAt: string;
  reviewedAt: string | null;
  reviewedBy: string | null;
}

export interface PublicCustomerReview {
  id: string;
  authorName: string;
  isAnonymous: boolean;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface BootstrapPayload {
  restaurant: RestaurantConfig;
  categories: MenuCategory[];
  menuItems: MenuItem[];
  tables: DiningTable[];
  experiences?: ExperiencePost[];
  needsInitialSetup: boolean;
}

export const ROLE_LABELS: Record<StaffRole, string> = {
  serveur: 'Serveur',
  cuisine: 'Cuisine',
  caisse: 'Caisse',
  livreur: 'Livreur',
  gerant: 'Gérant',
};

export const DELIVERY_STATUS_LABELS: Record<DeliveryStatus, string> = {
  en_attente_livreur: 'En attente d’un livreur',
  en_cours: 'En cours de livraison',
  livree: 'Livrée',
};

export const RESERVATION_PAYMENT_LABELS: Record<ReservationPaymentChoice, string> = {
  mobile_money: 'Mobile Money',
  carte: 'Carte bancaire',
  express: 'Paiement express (sur place)',
  en_ligne: 'Paiement en ligne',
};

export const STATUS_LABELS: Record<OrderStatus, string> = {
  en_attente_serveur: 'En attente serveur',
  validee_cuisine: 'En cuisine',
  prete: 'Prête à servir',
  servie: 'Servie',
  payee: 'Payée',
  refusee: 'Refusée',
  annulee: 'Annulée',
};

export const MOBILE_MONEY_LABELS: Record<MobileMoneyProvider, string> = {
  mpesa: 'M-Pesa',
  airtel_money: 'Airtel Money',
  orange_money: 'Orange Money',
  afrimoney: 'Afrimoney',
};

export const CARD_BRAND_LABELS: Record<CardBrand, string> = {
  visa: 'Visa',
  mastercard: 'Mastercard',
  amex: 'American Express',
  unionpay: 'UnionPay',
};

export const ACCENT_PRESETS = [
  { label: 'Or Logo', value: '#F59B0A' },
  { label: 'Or Ambré', value: '#D97706' },
  { label: 'Ocre Fleuve', value: '#B85D3B' },
  { label: 'Vert Équateur', value: '#2F7D57' },
  { label: 'Bleu Pool', value: '#3B78B8' },
];

export function formatMoney(amountMinor: number, currency: CurrencyCode): string {
  if (currency === 'USD') {
    const dollars = amountMinor / 100;
    return `${dollars.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} $`;
  }
  return `${Math.round(amountMinor).toLocaleString('fr-FR')} FC`;
}

export function formatMoneyOrPending(amountMinor: number, currency: CurrencyCode): string {
  if (!amountMinor || amountMinor <= 0) {
    return 'Prix à confirmer';
  }
  return formatMoney(amountMinor, currency);
}

export function formatOrderDestination(
  order: Pick<Order, 'fulfillment' | 'tableLabel' | 'tableCode' | 'customerName' | 'deliveryAddress'>
): string {
  if (order.fulfillment === 'sur_place') {
    return `Sur place · ${order.tableLabel || order.tableCode || ''}`.trim();
  }
  if (order.fulfillment === 'livraison') {
    const base = `Livraison · ${order.customerName || ''}`.trim();
    return order.deliveryAddress ? `${base} (${order.deliveryAddress})` : base;
  }
  const base = `À emporter · ${order.customerName || ''}`.trim();
  return order.deliveryAddress ? `${base} (${order.deliveryAddress})` : base;
}

export function formatMinorInput(amountMinor: number, currency: CurrencyCode): string {
  if (currency === 'USD') {
    return (amountMinor / 100).toFixed(2);
  }
  return String(Math.round(amountMinor));
}

export function parseMoneyInput(raw: string, currency: CurrencyCode): number {
  const cleaned = raw.replace(/\s+/g, '').replace(',', '.');
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num < 0) return NaN;
  if (currency === 'USD') return Math.round(num * 100);
  return Math.round(num);
}

export function isValidSafeUrl(value: string | null | undefined): boolean {
  if (!value) return true;
  if (value.startsWith('/')) return !value.startsWith('//');
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function formatElapsed(fromIso: string, nowMs: number): { label: string; minutes: number } {
  const diffSec = Math.max(0, Math.floor((nowMs - new Date(fromIso).getTime()) / 1000));
  const minutes = Math.floor(diffSec / 60);
  const seconds = diffSec % 60;
  return {
    label: `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`,
    minutes,
  };
}

export function formatTimeShort(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDateTimeFr(iso: string): string {
  return new Date(iso).toLocaleString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

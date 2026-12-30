'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Crosshair,
  FileText,
  MapPin,
  MessageCircle,
  Minus,
  Phone,
  Plus,
  Search,
  ShoppingBag,
  Truck,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type {
  BootstrapPayload,
  FulfillmentType,
  MenuItem,
  Order,
  OrderStatus,
  PaymentMethod,
} from '@/lib/types';
import {
  formatMoney,
  formatMoneyOrPending,
  formatOrderDestination,
  isValidSafeUrl,
  STATUS_LABELS,
} from '@/lib/types';
import { PublicShell } from '@/components/PublicShell';
import { ConnectionBanner } from '@/components/ConnectionBanner';
import { useCustomerAuth } from '@/components/CustomerAuthContext';
import { useLanguage } from '@/components/LanguageContext';
import { ORDER_STATUS_I18N, type Translations } from '@/lib/i18n';
import type { SiteLanguage } from '@/lib/types';
import { EDITORIAL_EASE, StrokeRevealHeading } from '@/components/MotionPrimitives';
import { ReceiptModal } from '@/components/ReceiptModal';

interface CartLine {
  menuItemId: string;
  quantity: number;
  note: string;
}

interface TrackedOrderRef {
  orderCode: string;
  trackingToken: string;
}

function getProgressSteps(
  fulfillment: FulfillmentType,
  t: Translations
): { key: OrderStatus; label: string }[] {
  return [
    { key: 'en_attente_serveur', label: t.order.stepWaiter },
    { key: 'validee_cuisine', label: t.order.stepKitchen },
    { key: 'prete', label: t.order.stepReady },
    {
      key: 'servie',
      label:
        fulfillment === 'a_emporter'
          ? t.order.stepPickedUp
          : fulfillment === 'livraison'
          ? t.order.stepDelivering
          : t.order.stepServed,
    },
    { key: 'payee', label: t.order.stepPaid },
  ];
}

function getStatusLabelForFulfillment(
  status: OrderStatus,
  fulfillment: FulfillmentType,
  lang: SiteLanguage,
  t: Translations
): string {
  if (status === 'servie') {
    if (fulfillment === 'a_emporter') return t.order.stepPickedUp;
    if (fulfillment === 'livraison') return t.order.stepDelivering;
  }
  return ORDER_STATUS_I18N[lang][status] || STATUS_LABELS[status];
}

const FULFILLMENT_OPTIONS: {
  value: FulfillmentType;
  label: string;
  hint: string;
  icon: typeof UtensilsCrossed;
}[] = [
  {
    value: 'sur_place',
    label: 'Sur place',
    hint: 'Service à table · Choisissez votre numéro de table.',
    icon: UtensilsCrossed,
  },
  {
    value: 'a_emporter',
    label: 'À emporter',
    hint: 'Retrait au comptoir · Nom et téléphone requis.',
    icon: ShoppingBag,
  },
  {
    value: 'livraison',
    label: 'Livraison',
    hint: 'Livré chez vous · Nom, téléphone et adresse ou lien GPS requis.',
    icon: Truck,
  },
];

function statusIndex(status: OrderStatus, steps: { key: OrderStatus; label: string }[]): number {
  return steps.findIndex((s) => s.key === status);
}

export function ClientOrderView({
  initialTableCode,
  initialFulfillment,
}: {
  initialTableCode?: string;
  initialFulfillment?: FulfillmentType;
}) {
  const {
    customer,
    isAuthenticated,
    customerAuthFetch,
    refreshCustomerData,
    openAuthModal,
    openProfileDrawer,
  } = useCustomerAuth();
  const { lang, t } = useLanguage();
  const [data, setData] = useState<BootstrapPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [cartStep, setCartStep] = useState<'review' | 'table'>('review');
  const [invoiceOpen, setInvoiceOpen] = useState(false);

  const [fulfillment, setFulfillment] = useState<FulfillmentType>(
    initialTableCode ? 'sur_place' : initialFulfillment || 'sur_place'
  );
  const [tableCode, setTableCode] = useState<string>(initialTableCode?.toUpperCase() || '');
  const [customerName, setCustomerName] = useState(customer?.fullName || '');
  const [customerPhone, setCustomerPhone] = useState(customer?.phone || '');
  const [customerEmail, setCustomerEmail] = useState(customer?.email || '');
  const [deliveryAddress, setDeliveryAddress] = useState(customer?.defaultAddress || '');
  const [deliveryLocationMode, setDeliveryLocationMode] = useState<'address' | 'gps'>('address');
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('especes');
  const [orderNotes, setOrderNotes] = useState('');

  const [syncedCustomerId, setSyncedCustomerId] = useState(customer?.id || '');
  if (customer && customer.id !== syncedCustomerId) {
    setSyncedCustomerId(customer.id);
    if (!customerName.trim()) setCustomerName(customer.fullName);
    if (!customerPhone.trim()) setCustomerPhone(customer.phone);
    if (!customerEmail.trim()) setCustomerEmail(customer.email);
    if (!deliveryAddress.trim()) setDeliveryAddress(customer.defaultAddress || '');
  }

  const pendingIdempotencyRef = useRef<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [trackedRef, setTrackedRef] = useState<TrackedOrderRef | null>(null);
  const [trackedOrder, setTrackedOrder] = useState<Order | null>(null);
  const [sseConnected, setSseConnected] = useState(true);
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});

  const fetchBootstrap = useCallback(async () => {
    try {
      const res = await fetch('/api/bootstrap', { cache: 'no-store' });
      if (!res.ok) throw new Error('Impossible de charger le menu.');
      const payload = (await res.json()) as BootstrapPayload;
      setData(payload);
      setLoadError(null);
      if (initialTableCode) {
        const match = payload.tables.find(
          (t) => t.code.toUpperCase() === initialTableCode.toUpperCase()
        );
        if (match) {
          setTableCode(match.code);
          setFulfillment('sur_place');
        }
      } else if (payload.tables.length > 0) {
        setTableCode((prev) =>
          payload.tables.some((t) => t.code === prev) ? prev : payload.tables[0].code
        );
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Erreur de connexion.');
    } finally {
      setLoading(false);
    }
  }, [initialTableCode]);

  const fetchTrackedOrder = useCallback(async (ref: TrackedOrderRef) => {
    try {
      const res = await fetch(
        `/api/orders/track?code=${encodeURIComponent(ref.orderCode)}&token=${encodeURIComponent(ref.trackingToken)}`,
        { cache: 'no-store' }
      );
      if (!res.ok) return;
      const json = (await res.json()) as { order: Order };
      setTrackedOrder(json.order);
    } catch {
      // Hors ligne
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/bootstrap', { cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok) throw new Error('Impossible de charger le menu.');
        return (await res.json()) as BootstrapPayload;
      })
      .then((payload) => {
        if (!active) return;
        setData(payload);
        setLoadError(null);
        if (initialTableCode) {
          const match = payload.tables.find(
            (t) => t.code.toUpperCase() === initialTableCode.toUpperCase()
          );
          if (match) {
            setTableCode(match.code);
            setFulfillment('sur_place');
          }
        } else if (payload.tables.length > 0) {
          setTableCode((prev) =>
            payload.tables.some((t) => t.code === prev) ? prev : payload.tables[0].code
          );
        }
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(err instanceof Error ? err.message : 'Erreur de connexion.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [initialTableCode]);

  useEffect(() => {
    const query = trackedRef
      ? `?orderCode=${encodeURIComponent(trackedRef.orderCode)}&trackToken=${encodeURIComponent(trackedRef.trackingToken)}`
      : '';
    const es = new EventSource(`/api/events${query}`);

    es.onopen = () => setSseConnected(true);
    es.onerror = () => setSseConnected(false);
    es.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data) as { type: string };
        if (payload.type === 'connected') {
          setSseConnected(true);
        } else if (
          payload.type === 'menu_updated' ||
          payload.type === 'config_updated' ||
          payload.type === 'tables_updated'
        ) {
          fetchBootstrap();
        } else if (
          (payload.type === 'order_updated' || payload.type === 'order_created') &&
          trackedRef
        ) {
          fetchTrackedOrder(trackedRef);
        }
      } catch {
        // Ignorer les pings
      }
    };

    const poll = trackedRef
      ? setInterval(() => {
          if (document.visibilityState === 'visible') {
            fetchTrackedOrder(trackedRef);
          }
        }, 5000)
      : null;

    const onVisible = () => {
      if (document.visibilityState === 'visible' && trackedRef) {
        fetchTrackedOrder(trackedRef);
      }
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      es.close();
      if (poll) clearInterval(poll);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [trackedRef, fetchBootstrap, fetchTrackedOrder]);

  const visibleItems = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    return data.menuItems.filter((item) => {
      if (selectedCategory !== 'all' && item.categoryId !== selectedCategory) return false;
      if (onlyAvailable && !item.isAvailable) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
      );
    });
  }, [data, selectedCategory, search, onlyAvailable]);

  const cartSummary = useMemo(() => {
    if (!data) {
      return { count: 0, estimatedTotalMinor: 0, lines: [] as (CartLine & { item: MenuItem })[] };
    }
    const lines = cart
      .map((line) => {
        const item = data.menuItems.find((m) => m.id === line.menuItemId);
        return item ? { ...line, item } : null;
      })
      .filter((x): x is CartLine & { item: MenuItem } => x !== null);

    return {
      count: lines.reduce((sum, l) => sum + l.quantity, 0),
      estimatedTotalMinor: lines.reduce((sum, l) => sum + l.item.priceMinor * l.quantity, 0),
      lines,
    };
  }, [cart, data]);

  const updateCartQty = (menuItemId: string, delta: number) => {
    pendingIdempotencyRef.current = null;
    setSubmitError(null);
    setCart((prev) => {
      const existing = prev.find((l) => l.menuItemId === menuItemId);
      if (!existing && delta > 0) {
        return [...prev, { menuItemId, quantity: delta, note: '' }];
      }
      if (!existing) return prev;
      const nextQty = existing.quantity + delta;
      if (nextQty <= 0) return prev.filter((l) => l.menuItemId !== menuItemId);
      return prev.map((l) =>
        l.menuItemId === menuItemId ? { ...l, quantity: Math.min(50, nextQty) } : l
      );
    });
  };

  const updateCartNote = (menuItemId: string, note: string) => {
    pendingIdempotencyRef.current = null;
    setCart((prev) =>
      prev.map((l) => (l.menuItemId === menuItemId ? { ...l, note } : l))
    );
  };

  const handleLocateGps = () => {
    setGpsError(null);
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsError(
        'La géolocalisation n’est pas disponible sur cet appareil. Collez directement un lien Google Maps.'
      );
      return;
    }
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toFixed(6);
        const lng = pos.coords.longitude.toFixed(6);
        pendingIdempotencyRef.current = null;
        setDeliveryAddress(`https://www.google.com/maps?q=${lat},${lng}`);
        setGpsLoading(false);
      },
      () => {
        setGpsError(
          'Position GPS refusée ou indisponible. Autorisez la localisation ou collez un lien Google Maps.'
        );
        setGpsLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSubmitOrder = async () => {
    if (!data || submitting || cartSummary.lines.length === 0) return;

    if (fulfillment === 'sur_place' && !tableCode) {
      setCartStep('table');
      setSubmitError(t.order.tableRequiredError);
      return;
    }

    if (!isAuthenticated) {
      openAuthModal('login', t.order.loginRequiredReason);
      return;
    }

    if (fulfillment !== 'sur_place') {
      if (customerName.trim().length < 2 || customerPhone.trim().length < 6) {
        setSubmitError(
          lang === 'en'
            ? 'Please enter your full name and phone number.'
            : 'Veuillez renseigner votre nom et votre numéro de téléphone.'
        );
        return;
      }
      if (fulfillment === 'livraison' && deliveryAddress.trim().length < 5) {
        setSubmitError(
          lang === 'en'
            ? 'Please provide your delivery address or GPS link.'
            : deliveryLocationMode === 'gps'
            ? 'Veuillez coller un lien de position GPS ou appuyer sur « Ma position GPS ».'
            : 'Veuillez indiquer votre adresse de livraison ou choisir l’option position GPS.'
        );
        return;
      }
    }

    if (!pendingIdempotencyRef.current) {
      pendingIdempotencyRef.current = `qr-${crypto.randomUUID()}`;
    }

    setSubmitting(true);
    setSubmitError(null);

    try {
      const res = await customerAuthFetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idempotencyKey: pendingIdempotencyRef.current,
          fulfillment,
          tableCode: fulfillment === 'sur_place' ? tableCode : null,
          customerName: fulfillment !== 'sur_place' ? customerName.trim() : null,
          customerPhone: fulfillment !== 'sur_place' ? customerPhone.trim() : null,
          customerEmail:
            fulfillment !== 'sur_place'
              ? customerEmail.trim() || customer?.email || null
              : customer?.email || null,
          deliveryAddress:
            fulfillment !== 'sur_place' ? deliveryAddress.trim() || null : null,
          paymentMethod,
          notes: orderNotes.trim(),
          items: cartSummary.lines.map((l) => ({
            menuItemId: l.menuItemId,
            quantity: l.quantity,
            note: l.note.trim(),
          })),
        }),
      });

      const json = await res.json();
      if (res.status === 401) {
        openAuthModal('login', t.order.loginRequiredReason);
        return;
      }
      if (!res.ok) {
        setSubmitError(json.error || 'Impossible d’envoyer la commande.');
        return;
      }

      const nextOrder = json.order as Order;
      const nextToken = json.trackingToken as string | null;
      if (nextToken) {
        setTrackedRef({ orderCode: nextOrder.orderCode, trackingToken: nextToken });
      }
      setTrackedOrder(nextOrder);
      setCart([]);
      setOrderNotes('');
      setCartStep('review');
      setCartOpen(false);
      pendingIdempotencyRef.current = null;
      void refreshCustomerData();
    } catch {
      setSubmitError(
        'Connexion interrompue. Appuyez sur « Envoyer » dès le retour du réseau — votre commande ne sera jamais enregistrée deux fois.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#111111] flex items-center justify-center p-6">
        <div className="text-sm text-[#A8A095]">Chargement du menu…</div>
      </div>
    );
  }

  if (loadError || !data) {
    return (
      <div className="min-h-screen bg-[#111111] flex flex-col items-center justify-center p-6 gap-4 text-center">
        <AlertCircle className="w-8 h-8 text-[#FCA5A5]" />
        <p className="text-base font-medium text-[#EFEAE2]">{loadError || 'Menu indisponible'}</p>
        <button
          type="button"
          onClick={fetchBootstrap}
          className="min-h-[44px] px-6 border border-[#F5F2EC]/45 text-xs uppercase tracking-[0.16em] text-[#F5F2EC] hover:bg-[#F5F2EC] hover:text-[#111111] transition-colors cursor-pointer"
        >
          Réessayer
        </button>
      </div>
    );
  }

  const { restaurant, categories, tables, menuItems } = data;
  const accent = restaurant.accentColor || '#F59B0A';
  const activeTable = tables.find((t) => t.code === tableCode);
  const hasPendingPrices = menuItems.some((m) => m.priceMinor <= 0);
  const activeModeLabel =
    fulfillment === 'sur_place'
      ? activeTable
        ? `${t.order.dineIn} · ${activeTable.label}`
        : t.order.dineIn
      : fulfillment === 'a_emporter'
      ? t.order.takeaway
      : t.order.delivery;

  return (
    <PublicShell restaurant={restaurant}>
      <ConnectionBanner
        dark
        sseConnected={sseConnected}
        onRetry={() => {
          fetchBootstrap();
          if (trackedRef) fetchTrackedOrder(trackedRef);
        }}
      />

      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20 pb-32 space-y-10">
        {/* En-tête éditorial identique à /menu */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-white/10 pb-8">
          <StrokeRevealHeading
            as="h1"
            immediate
            eyebrow={`${restaurant.name} · ${activeModeLabel}`}
            accentColor={accent}
            lines={[t.nav.order]}
            className="text-4xl sm:text-5xl leading-[1.08]"
          />
          <div className="flex flex-wrap items-center gap-3 self-start md:self-auto">
            {fulfillment === 'sur_place' && tables.length > 0 && (
              <select
                aria-label="Choisir une table"
                value={tableCode}
                onChange={(e) => {
                  pendingIdempotencyRef.current = null;
                  setTableCode(e.target.value);
                }}
                className="min-h-[46px] px-4 bg-[#151514] border border-white/20 text-xs uppercase tracking-[0.14em] text-[#F5F2EC] focus:outline-none focus:border-[#F59B0A] cursor-pointer"
              >
                {tables.map((t) => (
                  <option key={t.id} value={t.code}>
                    {t.label} · {t.zone}
                  </option>
                ))}
              </select>
            )}
            {cartSummary.count > 0 && (
              <button
                type="button"
                onClick={() => setCartOpen(true)}
                className="btn-editorial min-h-[46px] px-6 inline-flex items-center justify-center gap-2 text-xs uppercase tracking-[0.16em] font-medium whitespace-nowrap cursor-pointer"
              >
                <ShoppingBag className="w-3.5 h-3.5 relative z-10" />
                <span>
                  {t.order.cartTitle} ({cartSummary.count}) ·{' '}
                  {formatMoney(cartSummary.estimatedTotalMinor, restaurant.currency)}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Bandeau compte client pour rattacher automatiquement l'historique */}
        {isAuthenticated && customer ? (
          <div className="border border-[#F7B733]/35 bg-[#F59B0A]/10 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="text-[#F5F2EC]">
              {t.order.signedInAs}{' '}
              <strong className="text-[#F7B733]">{customer.fullName}</strong> ({customer.email}).
            </span>
            <button
              type="button"
              onClick={() => openProfileDrawer('orders')}
              className="text-[11px] uppercase tracking-[0.14em] text-[#F7B733] hover:underline cursor-pointer"
            >
              {t.order.viewHistory} →
            </button>
          </div>
        ) : (
          <div className="border border-white/10 bg-[#151514] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="text-[#C9C2B6]">{t.order.loginHint}</span>
            <button
              type="button"
              onClick={() => openAuthModal('login')}
              className="min-h-[34px] px-3.5 border border-[#F7B733]/50 text-[#F7B733] hover:bg-[#F59B0A]/15 text-[11px] uppercase tracking-[0.14em] cursor-pointer"
            >
              {t.order.loginNow}
            </button>
          </div>
        )}

        {/* Suivi en direct */}
        {trackedOrder && (
          <section
            aria-label={t.order.trackTitle}
            className="bg-[#151514] border border-white/15 p-6 space-y-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#8E877B]">
                  {t.order.orderLabel}{' '}
                  <span className="font-mono-tabular text-[#F5F2EC]">{trackedOrder.orderCode}</span>
                  {' · '}
                  {formatOrderDestination(trackedOrder)}
                </p>
                <h2 className="font-display text-2xl sm:text-3xl mt-1 text-[#F5F2EC]">
                  {getStatusLabelForFulfillment(trackedOrder.status, trackedOrder.fulfillment, lang, t)}
                </h2>
              </div>
              <div className="text-right">
                <div className="font-mono-tabular text-lg font-semibold" style={{ color: accent }}>
                  {formatMoney(trackedOrder.totalMinor, trackedOrder.currency)}
                </div>
                {trackedOrder.currency === 'USD' && restaurant.usdRateFc > 0 && (
                  <div className="text-[11px] font-mono-tabular text-[#A89F92]">
                    ≈ {Math.round((trackedOrder.totalMinor / 100) * restaurant.usdRateFc).toLocaleString(lang === 'en' ? 'en-US' : 'fr-FR')} FC
                  </div>
                )}
                <div className="text-xs text-[#A89F92]">
                  {trackedOrder.paymentMethod === 'especes'
                    ? trackedOrder.fulfillment === 'a_emporter'
                      ? t.order.cashPickup
                      : trackedOrder.fulfillment === 'livraison'
                      ? t.order.cashDelivery
                      : t.order.cashCounter
                    : trackedOrder.fulfillment === 'a_emporter'
                    ? t.order.mobilePickup
                    : t.order.mobileCounter}
                </div>
              </div>
            </div>

            {trackedOrder.status === 'refusee' ? (
              <div className="bg-[#331819] border border-[#991B1B] text-[#FECACA] p-3.5 text-sm">
                <strong>{t.order.refusedTitle}</strong>{' '}
                {trackedOrder.refusalReason || t.order.refusedFallback}
              </div>
            ) : trackedOrder.status === 'annulee' ? (
              <div className="bg-[#331819] border border-[#991B1B] text-[#FECACA] p-3.5 text-sm">
                <strong>{t.order.cancelledTitle}</strong>{' '}
                {trackedOrder.cancellation?.reason || t.order.cancelledFallback}
              </div>
            ) : (
              (() => {
                const steps = getProgressSteps(trackedOrder.fulfillment, t);
                const currentIdx = statusIndex(trackedOrder.status, steps);
                return (
                  <div className="grid grid-cols-5 gap-2">
                    {steps.map((step, idx) => {
                      const reached = idx <= currentIdx;
                      return (
                        <div key={step.key} className="space-y-1.5">
                          <div
                            className="h-1 transition-colors"
                            style={{ backgroundColor: reached ? accent : 'rgba(255,255,255,0.12)' }}
                          />
                          <div
                            className={`text-[11px] uppercase tracking-[0.08em] leading-tight ${
                              reached ? 'font-medium text-[#F5F2EC]' : 'text-[#8E877B]'
                            }`}
                          >
                            {step.label}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })()
            )}

            {trackedOrder.fulfillment === 'livraison' && (
              <div className="border border-sky-500/30 bg-sky-500/10 p-4 space-y-2.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 font-semibold text-sky-200 uppercase tracking-[0.12em]">
                    <Truck className="w-4 h-4 text-sky-300" />
                    {t.order.driverContactTitle}
                  </span>
                  <span className="text-[11px] font-medium text-sky-300">
                    {trackedOrder.deliveryStatus === 'livree'
                      ? t.order.driverDelivered
                      : trackedOrder.deliveryStatus === 'en_cours'
                      ? t.order.driverEnRoute
                      : t.order.driverWaiting}
                  </span>
                </div>
                {trackedOrder.driverName ? (
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="text-[#F5F2EC]">
                      <span className="font-semibold">{trackedOrder.driverName}</span>
                      {trackedOrder.driverPhone && (
                        <span className="ml-2 font-mono-tabular text-sky-200">
                          {trackedOrder.driverPhone}
                        </span>
                      )}
                    </div>
                    {trackedOrder.driverPhone && (
                      <div className="flex flex-wrap gap-2">
                        <a
                          href={`tel:${trackedOrder.driverPhone.replace(/[^\d+]/g, '')}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-emerald-500/40 bg-emerald-500/15 text-emerald-200 text-[11px] font-semibold"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          {t.order.driverCall}
                        </a>
                        <a
                          href={`https://wa.me/${trackedOrder.driverPhone.replace(/[^\d]/g, '')}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-white/20 bg-[#141413] text-[#F5F2EC] text-[11px] font-semibold"
                        >
                          <MessageCircle className="w-3.5 h-3.5 text-emerald-400" />
                          {t.order.driverWhatsapp}
                        </a>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-[#C9C2B6]">
                    {t.order.driverPhonePending} {t.order.driverKeepPhoneNote}
                  </p>
                )}
              </div>
            )}

            <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs text-[#A89F92]">
              <span className="inline-flex items-center gap-2">
                {trackedOrder.status === 'en_attente_serveur' ? (
                  <Clock className="w-3.5 h-3.5" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5" style={{ color: accent }} />
                )}
                {trackedOrder.status === 'en_attente_serveur'
                  ? t.order.msgPendingWaiter
                  : trackedOrder.status === 'validee_cuisine'
                  ? t.order.msgInKitchen
                  : trackedOrder.status === 'prete'
                  ? trackedOrder.fulfillment === 'a_emporter'
                    ? t.order.msgReadyTakeaway
                    : trackedOrder.fulfillment === 'livraison'
                    ? t.order.msgReadyDelivery
                    : t.order.msgReadyDineIn
                  : trackedOrder.status === 'servie'
                  ? trackedOrder.fulfillment === 'a_emporter'
                    ? t.order.msgServedTakeaway
                    : trackedOrder.fulfillment === 'livraison'
                    ? t.order.msgServedDelivery
                    : t.order.msgServedDineIn
                  : trackedOrder.status === 'payee'
                  ? `${t.order.msgPaid} ${trackedOrder.receiptNumber || ''}`
                  : t.order.msgOther}
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setInvoiceOpen(true)}
                  className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-[#F7B733] hover:underline cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" />
                  {t.order.viewInvoice}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTrackedRef(null);
                    setTrackedOrder(null);
                  }}
                  className="text-[11px] uppercase tracking-[0.14em] text-[#F5F2EC] hover:underline cursor-pointer"
                >
                  {t.order.newOrder}
                </button>
              </div>
            </div>
          </section>
        )}

        {/* Notice tarifs en attente — identique à /menu */}
        {hasPendingPrices && (
          <div className="bg-[#151514] border border-white/12 p-4 text-xs sm:text-sm text-[#C9C2B6] leading-relaxed">
            {t.menu.pendingPricesNoticeBefore}{' '}
            <strong className="text-[#F5F2EC]">{t.menu.pendingPricesTag}</strong>{' '}
            {t.menu.pendingPricesNoticeAfter}
          </div>
        )}

        {/* Sélecteur de mode de commande — style éditorial rectangulaire */}
        <div
          role="group"
          aria-label={t.order.serviceModeLabel}
          className="bg-[#151514] border border-white/12 p-4 sm:p-5 space-y-4"
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              {FULFILLMENT_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = fulfillment === opt.value;
                const optLabel =
                  opt.value === 'sur_place'
                    ? t.order.dineIn
                    : opt.value === 'a_emporter'
                    ? t.order.takeaway
                    : t.order.delivery;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      pendingIdempotencyRef.current = null;
                      setSubmitError(null);
                      setFulfillment(opt.value);
                    }}
                    className={`min-h-[40px] px-4 text-xs uppercase tracking-[0.14em] border transition-colors whitespace-nowrap inline-flex items-center gap-2 cursor-pointer ${
                      active
                        ? 'text-[#121110] font-semibold border-transparent'
                        : 'bg-[#111111] border-white/15 text-[#C9C2B6] hover:border-white/40 hover:text-[#F5F2EC]'
                    }`}
                    style={active ? { backgroundColor: accent } : undefined}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    {optLabel}
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-[#B5AEA2]">
              {fulfillment === 'sur_place'
                ? t.order.dineInHint
                : fulfillment === 'a_emporter'
                ? t.order.takeawayHint
                : t.order.deliveryHint}
            </p>
          </div>

          {fulfillment === 'a_emporter' && (
            <div className="pt-4 border-t border-white/10 space-y-2">
              <label
                htmlFor="inline-takeaway-addr"
                className="block text-[11px] uppercase tracking-[0.14em] text-[#C9C2B6]"
              >
                {t.order.addressOptional}
              </label>
              <input
                id="inline-takeaway-addr"
                type="text"
                value={deliveryAddress}
                onChange={(e) => {
                  pendingIdempotencyRef.current = null;
                  setDeliveryAddress(e.target.value);
                }}
                placeholder={t.order.addressPlaceholder}
                className="w-full min-h-[44px] px-3.5 bg-[#111111] border border-white/15 text-sm text-[#F5F2EC] placeholder:text-[#7D766B] focus:outline-none focus:border-[#F59B0A]"
              />
            </div>
          )}

          {fulfillment === 'livraison' && (
            <div className="pt-4 border-t border-white/10 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor={deliveryLocationMode === 'address' ? 'inline-delivery-addr' : 'inline-delivery-gps'}
                  className="text-[11px] uppercase tracking-[0.14em] text-[#C9C2B6]"
                >
                  {t.order.deliveryAddress}
                </label>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setDeliveryLocationMode('address');
                      setGpsError(null);
                    }}
                    className={`px-3 py-1.5 text-[10px] uppercase tracking-[0.12em] border transition-colors cursor-pointer ${
                      deliveryLocationMode === 'address'
                        ? 'text-[#121110] font-semibold border-transparent'
                        : 'bg-[#111111] border-white/15 text-[#A89F92] hover:border-white/40'
                    }`}
                    style={
                      deliveryLocationMode === 'address'
                        ? { backgroundColor: accent }
                        : undefined
                    }
                  >
                    {t.order.modeAddress}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDeliveryLocationMode('gps');
                      setGpsError(null);
                    }}
                    className={`px-3 py-1.5 text-[10px] uppercase tracking-[0.12em] border transition-colors cursor-pointer ${
                      deliveryLocationMode === 'gps'
                        ? 'text-[#121110] font-semibold border-transparent'
                        : 'bg-[#111111] border-white/15 text-[#A89F92] hover:border-white/40'
                    }`}
                    style={
                      deliveryLocationMode === 'gps'
                        ? { backgroundColor: accent }
                        : undefined
                    }
                  >
                    {t.order.modeGps}
                  </button>
                </div>
              </div>

              {deliveryLocationMode === 'address' ? (
                <input
                  id="inline-delivery-addr"
                  type="text"
                  value={deliveryAddress}
                  onChange={(e) => {
                    pendingIdempotencyRef.current = null;
                    setDeliveryAddress(e.target.value);
                  }}
                  placeholder={t.order.addressPlaceholder}
                  className="w-full min-h-[44px] px-3.5 bg-[#111111] border border-white/15 text-sm text-[#F5F2EC] placeholder:text-[#7D766B] focus:outline-none focus:border-[#F59B0A]"
                />
              ) : (
                <div className="space-y-2">
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      id="inline-delivery-gps"
                      type="text"
                      value={deliveryAddress}
                      onChange={(e) => {
                        pendingIdempotencyRef.current = null;
                        setGpsError(null);
                        setDeliveryAddress(e.target.value);
                      }}
                      placeholder={t.order.gpsPlaceholder}
                      className="flex-1 min-h-[44px] px-3.5 bg-[#111111] border border-white/15 text-sm text-[#F5F2EC] placeholder:text-[#7D766B] focus:outline-none focus:border-[#F59B0A]"
                    />
                    <button
                      type="button"
                      disabled={gpsLoading}
                      onClick={handleLocateGps}
                      className="min-h-[44px] px-4 border border-white/20 bg-[#111111] hover:border-white/50 text-[11px] uppercase tracking-[0.14em] text-[#F5F2EC] inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Crosshair className="w-3.5 h-3.5" style={{ color: accent }} />
                      {gpsLoading ? t.order.locating : t.order.useMyGps}
                    </button>
                  </div>
                  {gpsError && (
                    <p className="text-xs text-[#FCA5A5] leading-relaxed">{gpsError}</p>
                  )}
                  {/^https?:\/\//i.test(deliveryAddress.trim()) &&
                    isValidSafeUrl(deliveryAddress.trim()) && (
                      <a
                        href={deliveryAddress.trim()}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs hover:underline"
                        style={{ color: accent }}
                      >
                        <MapPin className="w-3.5 h-3.5" />
                        {t.order.verifyOnMaps}
                      </a>
                    )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Recherche & filtres — identique à /menu */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#8E877B] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.menu.searchPlaceholder}
                className="w-full min-h-[46px] pl-10 pr-4 bg-[#151514] border border-white/15 text-sm text-[#F5F2EC] placeholder:text-[#7D766B] focus:outline-none focus:border-[#F59B0A]"
              />
            </div>
            <label className="min-h-[46px] px-4 bg-[#151514] border border-white/15 inline-flex items-center gap-2.5 text-xs uppercase tracking-[0.14em] text-[#D8D1C5] cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={onlyAvailable}
                onChange={(e) => setOnlyAvailable(e.target.checked)}
                className="accent-[#F59B0A]"
              />
              {t.menu.availableOnly}
            </label>
          </div>

          <div
            role="tablist"
            aria-label={t.menu.allCategories}
            className="flex items-center gap-2 overflow-x-auto pb-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedCategory === 'all'}
              onClick={() => setSelectedCategory('all')}
              className={`min-h-[40px] px-4 text-xs uppercase tracking-[0.14em] border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedCategory === 'all'
                  ? 'text-[#121110] font-semibold border-transparent'
                  : 'bg-[#151514] border-white/15 text-[#C9C2B6] hover:border-white/40'
              }`}
              style={selectedCategory === 'all' ? { backgroundColor: accent } : undefined}
            >
              {t.order.allLabel} ({menuItems.length})
            </button>
            {categories.map((cat) => {
              const active = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`min-h-[40px] px-4 text-xs uppercase tracking-[0.14em] border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'text-[#121110] font-semibold border-transparent'
                      : 'bg-[#151514] border-white/15 text-[#C9C2B6] hover:border-white/40'
                  }`}
                  style={active ? { backgroundColor: accent } : undefined}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Grille du menu — design éditorial identique à /menu */}
        {visibleItems.length === 0 ? (
          <div className="bg-[#151514] border border-white/12 p-12 text-center space-y-2">
            <UtensilsCrossed className="w-6 h-6 mx-auto text-[#8E877B]" />
            <p className="text-sm text-[#A89F92]">{t.menu.emptyState}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {visibleItems.map((item, idx) => {
              const line = cart.find((c) => c.menuItemId === item.id);
              const qty = line?.quantity || 0;
              const showPhoto = item.imageUrl && !imgErrors[item.id];
              const catName =
                categories.find((c) => c.id === item.categoryId)?.name || '';

              return (
                <motion.article
                  key={item.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.35,
                    delay: Math.min(idx * 0.03, 0.24),
                    ease: EDITORIAL_EASE,
                  }}
                  className={`bg-[#151514] border border-white/12 flex flex-col justify-between overflow-hidden ${
                    !item.isAvailable ? 'opacity-65' : ''
                  }`}
                >
                  <div>
                    {showPhoto ? (
                      <div className="aspect-[4/3] bg-[#1C1B19] overflow-hidden">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.imageUrl!}
                          alt={item.name}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setImgErrors((prev) => ({ ...prev, [item.id]: true }))
                          }
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : (
                      <div className="aspect-[4/3] bg-[#1A1917] flex items-center justify-center border-b border-white/8">
                        <UtensilsCrossed className="w-8 h-8 text-white/20" />
                      </div>
                    )}
                    <div className="p-5 space-y-2">
                      <div className="flex items-center justify-between gap-2 text-[11px] uppercase tracking-[0.14em] text-[#8E877B]">
                        <span>{catName}</span>
                        <span>{item.isAvailable ? t.menu.available : t.menu.unavailable}</span>
                      </div>
                      <h2 className="font-display text-xl text-[#F5F2EC] leading-snug">
                        {item.name}
                      </h2>
                      <p className="text-sm text-[#B5AEA2] leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  </div>

                  <div className="px-5 py-4 border-t border-white/10 flex items-center justify-between gap-3">
                    <span
                      className="font-mono-tabular text-sm font-semibold"
                      style={{ color: accent }}
                    >
                      {formatMoneyOrPending(item.priceMinor, restaurant.currency)}
                    </span>

                    {!item.isAvailable ? (
                      <span className="text-[11px] uppercase tracking-[0.14em] text-[#8E877B]">
                        {t.menu.unavailable}
                      </span>
                    ) : item.priceMinor <= 0 ? (
                      <span className="text-[11px] uppercase tracking-[0.12em] text-[#A89F92] text-right">
                        {t.order.pendingPrice}
                      </span>
                    ) : qty === 0 ? (
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.id, 1)}
                        className="text-[11px] uppercase tracking-[0.14em] text-[#F5F2EC] hover:underline whitespace-nowrap cursor-pointer inline-flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" style={{ color: accent }} />
                        {t.order.add}
                      </button>
                    ) : (
                      <div className="flex items-center gap-2 border border-white/20 bg-[#111111]">
                        <button
                          type="button"
                          aria-label={`Retirer ${item.name}`}
                          onClick={() => updateCartQty(item.id, -1)}
                          className="h-8 w-8 flex items-center justify-center text-[#F5F2EC] hover:bg-white/10 cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="font-mono-tabular text-xs font-semibold w-5 text-center text-[#F5F2EC]">
                          {qty}
                        </span>
                        <button
                          type="button"
                          aria-label={`Ajouter ${item.name}`}
                          onClick={() => updateCartQty(item.id, 1)}
                          className="h-8 w-8 text-[#121110] flex items-center justify-center cursor-pointer"
                          style={{ backgroundColor: accent }}
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}
      </section>

      {/* Barre panier flottante éditoriale */}
      <AnimatePresence>
        {cartSummary.count > 0 && !cartOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            transition={{ duration: 0.25, ease: EDITORIAL_EASE }}
            className="fixed bottom-0 left-0 right-0 z-40 px-4 pb-4 pt-3 bg-gradient-to-t from-[#0C0C0B] via-[#0C0C0B]/92 to-transparent"
          >
            <div className="max-w-xl mx-auto">
              <button
                type="button"
                onClick={() => setCartOpen(true)}
                className="w-full min-h-[52px] px-6 text-[#121110] font-semibold text-xs uppercase tracking-[0.16em] flex items-center justify-between gap-4 shadow-xl shadow-black/50 cursor-pointer"
                style={{ backgroundColor: accent }}
              >
                <span className="inline-flex items-center gap-2.5">
                  <ShoppingBag className="w-4 h-4" />
                  {t.order.viewCart} ({cartSummary.count})
                </span>
                <span className="font-mono-tabular font-bold text-sm">
                  {formatMoney(cartSummary.estimatedTotalMinor, restaurant.currency)}
                </span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modale panier / validation — style éditorial rectangulaire */}
      <AnimatePresence>
        {cartOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end md:items-center justify-center md:p-4"
          >
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 16 }}
              transition={{ duration: 0.25, ease: EDITORIAL_EASE }}
              role="dialog"
              aria-modal="true"
              aria-label={t.order.cartTitle}
              className="bg-[#151514] text-[#EFEAE2] w-full md:max-w-lg max-h-[90vh] flex flex-col overflow-hidden border border-white/15"
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-white/12">
                <h2 className="font-display text-2xl text-[#F5F2EC]">{t.order.yourOrder}</h2>
                <button
                  type="button"
                  aria-label={t.order.closeCart}
                  onClick={() => {
                    setCartStep('review');
                    setCartOpen(false);
                  }}
                  className="h-10 w-10 border border-white/15 flex items-center justify-center text-[#A8A095] hover:text-[#F5F2EC] hover:border-white/40 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="overflow-y-auto px-6 py-5 space-y-5">
                {fulfillment === 'sur_place' && cartStep === 'table' ? (
                  <div className="space-y-5">
                    <div className="space-y-1.5">
                      <h3 className="font-display text-2xl text-[#F5F2EC]">
                        {t.order.chooseTableTitle}
                      </h3>
                      <p className="text-xs text-[#A89F92] leading-relaxed">
                        {t.order.chooseTableSubtitle}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      {tables.map((tItem) => {
                        const selected = tableCode === tItem.code;
                        return (
                          <button
                            key={tItem.id}
                            type="button"
                            onClick={() => {
                              pendingIdempotencyRef.current = null;
                              setSubmitError(null);
                              setTableCode(tItem.code);
                            }}
                            className={`text-left border p-3.5 transition-colors cursor-pointer space-y-1 ${
                              selected
                                ? 'border-[#F59B0A] bg-[#F59B0A]/15 text-[#F5F2EC]'
                                : 'border-white/15 bg-[#111111] text-[#D8D1C5] hover:border-[#F7B733]/50'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className="font-mono-tabular text-xs font-bold"
                                style={{ color: selected ? accent : '#F7B733' }}
                              >
                                {tItem.code}
                              </span>
                              {selected && (
                                <CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: accent }} />
                              )}
                            </div>
                            <div className="text-sm font-semibold text-[#F5F2EC]">
                              {tItem.label}
                            </div>
                            <div className="text-[11px] text-[#A89F92]">
                              {tItem.zone} · {tItem.capacity} {t.profile.partyOf}
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {tableCode && (
                      <div className="border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200 flex items-center justify-between gap-2">
                        <span>{t.order.selectedTableLabel} :</span>
                        <strong className="font-semibold text-emerald-100">
                          {tables.find((x) => x.code === tableCode)?.label || tableCode} ({tableCode})
                        </strong>
                      </div>
                    )}

                    {submitError && (
                      <div
                        role="alert"
                        className="bg-[#331819] border border-[#991B1B] text-[#FECACA] p-3 text-xs leading-relaxed"
                      >
                        {submitError}
                      </div>
                    )}
                  </div>
                ) : (
                <>
                <div className="space-y-4">
                  {cartSummary.lines.map((line) => (
                    <div key={line.menuItemId} className="pb-4 border-b border-white/10 space-y-2.5">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="font-medium text-sm text-[#F5F2EC]">{line.item.name}</div>
                          <div className="text-xs font-mono-tabular mt-0.5" style={{ color: accent }}>
                            {formatMoney(line.item.priceMinor * line.quantity, restaurant.currency)}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 border border-white/20 bg-[#111111] shrink-0">
                          <button
                            type="button"
                            onClick={() => updateCartQty(line.menuItemId, -1)}
                            className="h-8 w-8 flex items-center justify-center cursor-pointer text-[#F5F2EC] hover:bg-white/10"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="font-mono-tabular text-xs font-semibold w-5 text-center text-[#F5F2EC]">
                            {line.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateCartQty(line.menuItemId, 1)}
                            className="h-8 w-8 text-[#121110] flex items-center justify-center cursor-pointer"
                            style={{ backgroundColor: accent }}
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <input
                        type="text"
                        value={line.note}
                        onChange={(e) => updateCartNote(line.menuItemId, e.target.value)}
                        placeholder={t.order.itemNotePlaceholder}
                        className="w-full px-3 py-2 text-xs border border-white/15 bg-[#111111] text-[#F5F2EC] placeholder:text-[#7D766B] focus:outline-none focus:border-[#F59B0A]"
                      />
                    </div>
                  ))}
                </div>

                {/* Mode de service */}
                <div className="space-y-2">
                  <label className="block text-[11px] uppercase tracking-[0.14em] text-[#C9C2B6]">
                    {t.order.serviceModeLabel}
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {FULFILLMENT_OPTIONS.map((opt) => {
                      const active = fulfillment === opt.value;
                      const optLabel =
                        opt.value === 'sur_place'
                          ? t.order.dineIn
                          : opt.value === 'a_emporter'
                          ? t.order.takeaway
                          : t.order.delivery;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => {
                            pendingIdempotencyRef.current = null;
                            setFulfillment(opt.value);
                          }}
                          className={`min-h-[40px] border text-xs uppercase tracking-[0.12em] font-medium transition-colors cursor-pointer ${
                            active
                              ? 'text-[#121110] font-semibold border-transparent'
                              : 'bg-[#111111] border-white/15 text-[#C9C2B6] hover:border-white/40'
                          }`}
                          style={active ? { backgroundColor: accent } : undefined}
                        >
                          {optLabel}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Champs spécifiques à la tâche */}
                {fulfillment === 'sur_place' ? (
                  <div className="border border-[#F7B733]/35 bg-[#F59B0A]/10 p-3.5 text-xs text-[#F5F2EC] flex items-center justify-between gap-3">
                    <div>
                      <div className="font-semibold text-[#F7B733]">{t.order.dineIn}</div>
                      <div className="text-[#C9C2B6] mt-0.5">
                        {tableCode
                          ? `${t.order.selectedTableLabel} : ${tables.find((x) => x.code === tableCode)?.label || tableCode}`
                          : t.order.chooseTableSubtitle}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setCartStep('table')}
                      className="px-3 py-1.5 border border-[#F7B733]/50 text-[11px] uppercase tracking-[0.12em] text-[#F7B733] hover:bg-[#F59B0A]/15 shrink-0 cursor-pointer"
                    >
                      {tableCode ? (lang === 'en' ? 'Change' : 'Modifier') : t.order.selectTable}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label
                          htmlFor="cust-name"
                          className="block text-[11px] uppercase tracking-[0.14em] text-[#C9C2B6]"
                        >
                          {t.order.customerName}
                        </label>
                        <input
                          id="cust-name"
                          type="text"
                          value={customerName}
                          onChange={(e) => {
                            pendingIdempotencyRef.current = null;
                            setCustomerName(e.target.value);
                          }}
                          placeholder={t.order.customerNamePlaceholder}
                          className="w-full min-h-[44px] px-3 border border-white/15 bg-[#111111] text-sm text-[#F5F2EC] placeholder:text-[#7D766B] focus:outline-none focus:border-[#F59B0A]"
                        />
                      </div>
                      <div className="space-y-1">
                        <label
                          htmlFor="cust-phone"
                          className="block text-[11px] uppercase tracking-[0.14em] text-[#C9C2B6]"
                        >
                          {t.order.customerPhone}
                        </label>
                        <input
                          id="cust-phone"
                          type="tel"
                          value={customerPhone}
                          onChange={(e) => {
                            pendingIdempotencyRef.current = null;
                            setCustomerPhone(e.target.value);
                          }}
                          placeholder="+243 9XX XXX XXX"
                          className="w-full min-h-[44px] px-3 border border-white/15 bg-[#111111] text-sm text-[#F5F2EC] placeholder:text-[#7D766B] focus:outline-none focus:border-[#F59B0A]"
                        />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <label
                        htmlFor="cust-email"
                        className="block text-[11px] uppercase tracking-[0.14em] text-[#C9C2B6]"
                      >
                        {t.order.customerEmailOptional}
                      </label>
                      <input
                        id="cust-email"
                        type="email"
                        value={customerEmail}
                        onChange={(e) => {
                          pendingIdempotencyRef.current = null;
                          setCustomerEmail(e.target.value);
                        }}
                        placeholder="nom@exemple.com"
                        className="w-full min-h-[44px] px-3 border border-white/15 bg-[#111111] text-sm text-[#F5F2EC] placeholder:text-[#7D766B] focus:outline-none focus:border-[#F59B0A]"
                      />
                    </div>
                    {fulfillment === 'a_emporter' && (
                      <div className="space-y-1 pt-1">
                        <label
                          htmlFor="cust-takeaway-addr"
                          className="block text-[11px] uppercase tracking-[0.14em] text-[#C9C2B6]"
                        >
                          {t.order.addressOptional}
                        </label>
                        <input
                          id="cust-takeaway-addr"
                          type="text"
                          value={deliveryAddress}
                          onChange={(e) => {
                            pendingIdempotencyRef.current = null;
                            setDeliveryAddress(e.target.value);
                          }}
                          placeholder={t.order.addressPlaceholder}
                          className="w-full min-h-[44px] px-3 border border-white/15 bg-[#111111] text-sm text-[#F5F2EC] placeholder:text-[#7D766B] focus:outline-none focus:border-[#F59B0A]"
                        />
                      </div>
                    )}
                    {fulfillment === 'livraison' && (
                      <div className="space-y-2.5 pt-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] uppercase tracking-[0.14em] text-[#C9C2B6]">
                            {t.order.deliveryLocationLabel}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setDeliveryLocationMode('address');
                                setGpsError(null);
                              }}
                              className={`px-2.5 py-1 text-[10px] uppercase tracking-[0.12em] border transition-colors cursor-pointer ${
                                deliveryLocationMode === 'address'
                                  ? 'text-[#121110] font-semibold border-transparent'
                                  : 'bg-[#111111] border-white/15 text-[#A89F92] hover:border-white/40'
                              }`}
                              style={
                                deliveryLocationMode === 'address'
                                  ? { backgroundColor: accent }
                                  : undefined
                              }
                            >
                              {t.order.modeAddress}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setDeliveryLocationMode('gps');
                                setGpsError(null);
                              }}
                              className={`px-2.5 py-1 text-[10px] uppercase tracking-[0.12em] border transition-colors cursor-pointer ${
                                deliveryLocationMode === 'gps'
                                  ? 'text-[#121110] font-semibold border-transparent'
                                  : 'bg-[#111111] border-white/15 text-[#A89F92] hover:border-white/40'
                              }`}
                              style={
                                deliveryLocationMode === 'gps'
                                  ? { backgroundColor: accent }
                                  : undefined
                              }
                            >
                              {t.order.modeGps}
                            </button>
                          </div>
                        </div>

                        {deliveryLocationMode === 'address' ? (
                          <input
                            id="cust-addr"
                            type="text"
                            value={deliveryAddress}
                            onChange={(e) => {
                              pendingIdempotencyRef.current = null;
                              setDeliveryAddress(e.target.value);
                            }}
                            placeholder={t.order.addressPlaceholder}
                            className="w-full min-h-[44px] px-3 border border-white/15 bg-[#111111] text-sm text-[#F5F2EC] placeholder:text-[#7D766B] focus:outline-none focus:border-[#F59B0A]"
                          />
                        ) : (
                          <div className="space-y-2">
                            <input
                              id="cust-gps"
                              type="text"
                              value={deliveryAddress}
                              onChange={(e) => {
                                pendingIdempotencyRef.current = null;
                                setGpsError(null);
                                setDeliveryAddress(e.target.value);
                              }}
                              placeholder={t.order.gpsPlaceholder}
                              className="w-full min-h-[44px] px-3 border border-white/15 bg-[#111111] text-sm text-[#F5F2EC] placeholder:text-[#7D766B] focus:outline-none focus:border-[#F59B0A]"
                            />
                            <button
                              type="button"
                              disabled={gpsLoading}
                              onClick={handleLocateGps}
                              className="w-full min-h-[40px] px-3 border border-white/20 bg-[#111111] hover:border-white/50 text-[11px] uppercase tracking-[0.14em] text-[#F5F2EC] inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
                            >
                              <Crosshair className="w-3.5 h-3.5" style={{ color: accent }} />
                              {gpsLoading ? t.order.locating : t.order.useMyGps}
                            </button>
                            {gpsError && (
                              <p className="text-xs text-[#FCA5A5] leading-relaxed">{gpsError}</p>
                            )}
                            {/^https?:\/\//i.test(deliveryAddress.trim()) &&
                              isValidSafeUrl(deliveryAddress.trim()) && (
                                <a
                                  href={deliveryAddress.trim()}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 text-xs hover:underline"
                                  style={{ color: accent }}
                                >
                                  <MapPin className="w-3.5 h-3.5" />
                                  {t.order.verifyOnMaps}
                                </a>
                              )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Moyen de paiement */}
                <div className="space-y-2">
                  <label className="block text-[11px] uppercase tracking-[0.14em] text-[#C9C2B6]">
                    {t.order.paymentMethod}
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        pendingIdempotencyRef.current = null;
                        setPaymentMethod('especes');
                      }}
                      className={`min-h-[40px] border text-xs uppercase tracking-[0.12em] font-medium transition-colors cursor-pointer ${
                        paymentMethod === 'especes'
                          ? 'text-[#121110] font-semibold border-transparent'
                          : 'bg-[#111111] border-white/15 text-[#C9C2B6] hover:border-white/40'
                      }`}
                      style={paymentMethod === 'especes' ? { backgroundColor: accent } : undefined}
                    >
                      {t.order.cash}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        pendingIdempotencyRef.current = null;
                        setPaymentMethod('mobile_money');
                      }}
                      className={`min-h-[40px] border text-xs uppercase tracking-[0.12em] font-medium transition-colors cursor-pointer ${
                        paymentMethod === 'mobile_money'
                          ? 'text-[#121110] font-semibold border-transparent'
                          : 'bg-[#111111] border-white/15 text-[#C9C2B6] hover:border-white/40'
                      }`}
                      style={paymentMethod === 'mobile_money' ? { backgroundColor: accent } : undefined}
                    >
                      {t.order.mobileMoney}
                    </button>
                  </div>
                  {paymentMethod === 'mobile_money' && (
                    <p className="text-xs text-[#A89F92] leading-relaxed">
                      {t.order.mobileMoneyHint}
                    </p>
                  )}
                </div>

                {/* Note selon la tâche */}
                <div className="space-y-1">
                  <label
                    htmlFor="order-notes"
                    className="block text-[11px] uppercase tracking-[0.14em] text-[#C9C2B6]"
                  >
                    {fulfillment === 'a_emporter'
                      ? t.order.noteTakeaway
                      : fulfillment === 'livraison'
                      ? t.order.noteDelivery
                      : t.order.noteDineIn}
                  </label>
                  <textarea
                    id="order-notes"
                    rows={2}
                    value={orderNotes}
                    onChange={(e) => {
                      pendingIdempotencyRef.current = null;
                      setOrderNotes(e.target.value);
                    }}
                    placeholder={
                      fulfillment === 'a_emporter'
                        ? t.order.placeholderTakeaway
                        : fulfillment === 'livraison'
                        ? t.order.placeholderDelivery
                        : t.order.placeholderDineIn
                    }
                    className="w-full px-3 py-2 border border-white/15 bg-[#111111] text-sm text-[#F5F2EC] placeholder:text-[#7D766B] focus:outline-none focus:border-[#F59B0A]"
                  />
                </div>

                {submitError && (
                  <div
                    role="alert"
                    className="bg-[#331819] border border-[#991B1B] text-[#FECACA] p-3 text-xs leading-relaxed"
                  >
                    {submitError}
                  </div>
                )}
                </>
                )}
              </div>

              <div className="p-6 border-t border-white/12 bg-[#111111] space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-[#A89F92]">{t.order.estimatedTotal}</span>
                  <span className="font-mono-tabular font-bold text-lg text-[#F5F2EC]">
                    {formatMoney(cartSummary.estimatedTotalMinor, restaurant.currency)}
                  </span>
                </div>
                {fulfillment === 'sur_place' && cartStep === 'review' ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSubmitError(null);
                      setCartStep('table');
                    }}
                    className="w-full min-h-[48px] text-[#121110] font-semibold text-xs uppercase tracking-[0.16em] cursor-pointer"
                    style={{ backgroundColor: accent }}
                  >
                    {t.order.continueToTable}
                  </button>
                ) : fulfillment === 'sur_place' && cartStep === 'table' ? (
                  <div className="flex gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setSubmitError(null);
                        setCartStep('review');
                      }}
                      className="min-h-[48px] px-4 border border-white/20 text-[#F5F2EC] text-xs uppercase tracking-[0.14em] inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      {lang === 'en' ? 'Back' : 'Retour'}
                    </button>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={handleSubmitOrder}
                      className="flex-1 min-h-[48px] text-[#121110] font-semibold text-xs uppercase tracking-[0.14em] disabled:opacity-60 cursor-pointer"
                      style={{ backgroundColor: accent }}
                    >
                      {submitting
                        ? t.order.submitting
                        : isAuthenticated
                        ? t.order.confirmAndSendOrder
                        : t.order.signInToOrder}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleSubmitOrder}
                    className="w-full min-h-[48px] text-[#121110] font-semibold text-xs uppercase tracking-[0.16em] disabled:opacity-60 cursor-pointer"
                    style={{ backgroundColor: accent }}
                  >
                    {submitting
                      ? t.order.submitting
                      : isAuthenticated
                      ? t.order.submitOrder
                      : t.order.signInToOrder}
                  </button>
                )}
                <p className="text-[11px] text-center text-[#8C8377]">
                  {isAuthenticated ? t.order.waiterValidationHint : t.order.loginHint}
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {invoiceOpen && trackedOrder && (
        <ReceiptModal
          order={trackedOrder}
          restaurant={restaurant}
          lang={lang}
          title={t.order.viewInvoice}
          onClose={() => setInvoiceOpen(false)}
        />
      )}
    </PublicShell>
  );
}

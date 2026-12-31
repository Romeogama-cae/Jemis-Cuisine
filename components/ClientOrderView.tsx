'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Crosshair,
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
} from '@/lib/types';
import {
  CARD_BRAND_LABELS,
  formatMoney,
  formatMoneyOrPending,
  formatOrderDestination,
  isValidSafeUrl,
  MOBILE_MONEY_LABELS,
  STATUS_LABELS,
} from '@/lib/types';
import { PhoneInput } from '@/components/PhoneInput';
import {
  createInitialPaymentDetails,
  extractCardLast4,
  PaymentSelector,
  validatePaymentDetails,
  type PaymentDetailsValue,
} from '@/components/PaymentSelector';
import { PublicShell } from '@/components/PublicShell';
import { ConnectionBanner } from '@/components/ConnectionBanner';
import { useCustomerAuth } from '@/components/CustomerAuthContext';
import { useLanguage } from '@/components/LanguageContext';
import { ORDER_STATUS_I18N, type Translations } from '@/lib/i18n';
import type { SiteLanguage } from '@/lib/types';
import { EDITORIAL_EASE, StrokeRevealHeading } from '@/components/MotionPrimitives';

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
  const [tableBannerOpen, setTableBannerOpen] = useState(false);
  const [waitingItemId, setWaitingItemId] = useState<string>('');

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
  const [paymentDetails, setPaymentDetails] = useState<PaymentDetailsValue>(() =>
    createInitialPaymentDetails(customer?.phone || '', customer?.fullName || '', 'express')
  );
  const [orderNotes, setOrderNotes] = useState('');

  const [syncedCustomerId, setSyncedCustomerId] = useState(customer?.id || '');
  if (customer && customer.id !== syncedCustomerId) {
    setSyncedCustomerId(customer.id);
    if (!customerName.trim()) setCustomerName(customer.fullName);
    if (!customerPhone.trim()) setCustomerPhone(customer.phone);
    if (!customerEmail.trim()) setCustomerEmail(customer.email);
    if (!deliveryAddress.trim()) setDeliveryAddress(customer.defaultAddress || '');
    setPaymentDetails((prev) => ({
      ...prev,
      mobilePhone: prev.mobilePhone.trim() ? prev.mobilePhone : customer.phone,
      cardHolder: prev.cardHolder.trim() ? prev.cardHolder : customer.fullName,
    }));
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

  const waitingOptions = useMemo(() => {
    if (!data) return [] as MenuItem[];
    const priorityOrder: Record<string, number> = {
      'cat-boissons': 0,
      'cat-cocktails': 1,
      'cat-entrees': 2,
    };
    return data.menuItems
      .filter(
        (m) =>
          m.isAvailable &&
          m.priceMinor > 0 &&
          Object.prototype.hasOwnProperty.call(priorityOrder, m.categoryId)
      )
      .sort((a, b) => {
        const pa = priorityOrder[a.categoryId] ?? 9;
        const pb = priorityOrder[b.categoryId] ?? 9;
        if (pa !== pb) return pa - pb;
        return a.sortOrder - b.sortOrder;
      });
  }, [data]);

  const selectedWaitingItem = useMemo(() => {
    if (fulfillment !== 'sur_place' || !waitingItemId || !data) return null;
    return data.menuItems.find((m) => m.id === waitingItemId && m.isAvailable && m.priceMinor > 0) || null;
  }, [fulfillment, waitingItemId, data]);

  const cartSummary = useMemo(() => {
    if (!data) {
      return {
        count: 0,
        estimatedTotalMinor: 0,
        lines: [] as (CartLine & { item: MenuItem })[],
        waitingItem: null as MenuItem | null,
      };
    }
    const lines = cart
      .map((line) => {
        const item = data.menuItems.find((m) => m.id === line.menuItemId);
        return item ? { ...line, item } : null;
      })
      .filter((x): x is CartLine & { item: MenuItem } => x !== null);

    const waitingPrice = selectedWaitingItem ? selectedWaitingItem.priceMinor : 0;
    const waitingCount = selectedWaitingItem ? 1 : 0;

    return {
      count: lines.reduce((sum, l) => sum + l.quantity, 0) + waitingCount,
      estimatedTotalMinor:
        lines.reduce((sum, l) => sum + l.item.priceMinor * l.quantity, 0) + waitingPrice,
      lines,
      waitingItem: selectedWaitingItem,
    };
  }, [cart, data, selectedWaitingItem]);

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
    if (!data || submitting || (cartSummary.lines.length === 0 && !cartSummary.waitingItem)) return;

    if (fulfillment === 'sur_place' && !tableCode) {
      setCartOpen(false);
      setTableBannerOpen(true);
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

    const paymentErr = validatePaymentDetails(paymentDetails, {
      lang,
      requireReference: false,
      requireCardFullFields: true,
    });
    if (paymentErr) {
      setTableBannerOpen(false);
      setCartOpen(true);
      setSubmitError(paymentErr);
      return;
    }

    if (!pendingIdempotencyRef.current) {
      pendingIdempotencyRef.current = `qr-${crypto.randomUUID()}`;
    }

    const orderItemsPayload = cartSummary.lines.map((l) => ({
      menuItemId: l.menuItemId,
      quantity: l.quantity,
      note: l.note.trim(),
    }));
    if (fulfillment === 'sur_place' && cartSummary.waitingItem) {
      orderItemsPayload.push({
        menuItemId: cartSummary.waitingItem.id,
        quantity: 1,
        note: t.order.waitingItemNote,
      });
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
          paymentMethod: paymentDetails.method === 'express' ? 'especes' : paymentDetails.method,
          paymentMobileProvider:
            paymentDetails.method === 'mobile_money' ? paymentDetails.mobileProvider : null,
          paymentMobilePhone:
            paymentDetails.method === 'mobile_money' ? paymentDetails.mobilePhone.trim() || null : null,
          paymentMobileReference:
            paymentDetails.method === 'mobile_money'
              ? paymentDetails.mobileReference.trim() || null
              : null,
          paymentCardBrand: paymentDetails.method === 'carte' ? paymentDetails.cardBrand : null,
          paymentCardLast4:
            paymentDetails.method === 'carte'
              ? extractCardLast4(paymentDetails.cardNumber) || null
              : null,
          paymentCardHolder:
            paymentDetails.method === 'carte' ? paymentDetails.cardHolder.trim() || null : null,
          notes: orderNotes.trim(),
          items: orderItemsPayload,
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
      setWaitingItemId('');
      setOrderNotes('');
      setTableBannerOpen(false);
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

      <section className="max-w-6xl mx-auto px-5 sm:px-8 py-16 sm:py-24 pb-36 space-y-12">
        {/* En-tête éditorial identique à /menu */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-white/[0.09] pb-9">
          <StrokeRevealHeading
            as="h1"
            immediate
            eyebrow={`${restaurant.name} · ${activeModeLabel}`}
            accentColor={accent}
            lines={[t.nav.order]}
            className="text-4xl sm:text-5xl lg:text-[3.5rem] leading-[1.06]"
          />
          <div className="flex flex-wrap items-center gap-3 self-start md:self-auto">
            {cartSummary.count > 0 && (
              <button
                type="button"
                onClick={() => setCartOpen(true)}
                className="btn-gold h-11 px-6 inline-flex items-center justify-center gap-2 text-[11px] uppercase tracking-[0.18em] font-semibold whitespace-nowrap cursor-pointer"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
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
          <div className="border border-[#F59B0A]/28 bg-[#F59B0A]/[0.07] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="text-[#EAE3D7]">
              {t.order.signedInAs}{' '}
              <strong className="text-[#F7B733]">{customer.fullName}</strong> ({customer.email}).
            </span>
            <button
              type="button"
              onClick={() => openProfileDrawer('orders')}
              className="text-[11px] uppercase tracking-[0.16em] text-[#F7B733] hover:underline cursor-pointer"
            >
              {t.order.viewHistory} →
            </button>
          </div>
        ) : (
          <div className="border border-white/[0.09] bg-[#151412] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="text-[#C9C0B3]">{t.order.loginHint}</span>
            <button
              type="button"
              onClick={() => openAuthModal('login')}
              className="h-9 px-4 border border-[#F59B0A]/45 text-[#F7B733] hover:bg-[#F59B0A]/12 text-[10px] uppercase tracking-[0.18em] cursor-pointer transition-colors"
            >
              {t.order.loginNow}
            </button>
          </div>
        )}

        {/* Suivi en direct */}
        {trackedOrder && (
          <section
            aria-label={t.order.trackTitle}
            className="bg-[#151412] border border-white/[0.12] p-7 sm:p-8 space-y-6"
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
                  {trackedOrder.paymentMethod === 'carte'
                    ? `${lang === 'en' ? 'Bank card' : 'Carte bancaire'}${
                        trackedOrder.paymentCardBrand
                          ? ` · ${CARD_BRAND_LABELS[trackedOrder.paymentCardBrand]}`
                          : ''
                      }${trackedOrder.paymentCardLast4 ? ` •••• ${trackedOrder.paymentCardLast4}` : ''}`
                    : trackedOrder.paymentMethod === 'especes'
                    ? lang === 'en'
                      ? `Express payment (${
                          trackedOrder.fulfillment === 'a_emporter'
                            ? 'pickup'
                            : trackedOrder.fulfillment === 'livraison'
                            ? 'on delivery'
                            : 'on-site'
                        })`
                      : `Paiement express (${
                          trackedOrder.fulfillment === 'a_emporter'
                            ? 'au retrait'
                            : trackedOrder.fulfillment === 'livraison'
                            ? 'à la livraison'
                            : 'sur place'
                        })`
                    : `Mobile Money${
                        trackedOrder.paymentMobileProvider
                          ? ` · ${MOBILE_MONEY_LABELS[trackedOrder.paymentMobileProvider]}`
                          : ''
                      }`}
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
          </section>
        )}

        {/* Notice tarifs en attente */}
        {hasPendingPrices && (
          <p className="border-l border-white/20 pl-4 text-xs sm:text-sm text-[#ABA295] leading-relaxed max-w-3xl italic">
            {t.menu.pendingPricesNoticeBefore}{' '}
            <strong className="text-[#E5DDD0] not-italic">{t.menu.pendingPricesTag}</strong>{' '}
            {t.menu.pendingPricesNoticeAfter}
          </p>
        )}

        {/* Sélecteur de mode de commande — architectural */}
        <div
          role="group"
          aria-label={t.order.serviceModeLabel}
          className="bg-[#151412] border border-white/[0.09] p-5 sm:p-6 space-y-4"
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-px bg-white/[0.09] border border-white/[0.09]">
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
                    className={`h-11 px-5 text-[11px] uppercase tracking-[0.16em] transition-colors whitespace-nowrap inline-flex items-center justify-center gap-2 cursor-pointer ${
                      active
                        ? 'text-[#110E0A] font-semibold'
                        : 'bg-[#121110] text-[#C9C0B3] hover:bg-[#191714] hover:text-[#F4EFE6]'
                    }`}
                    style={active ? { backgroundColor: accent } : undefined}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    {optLabel}
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-[#ABA295]">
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

        {/* Recherche & filtres */}
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#7E766B] absolute left-0 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.menu.searchPlaceholder}
                className="w-full h-11 pl-7 pr-2 bg-transparent border-b border-white/20 text-sm text-[#F4EFE6] placeholder:text-[#6B645A] focus:outline-none focus:border-[#F59B0A] transition-colors"
              />
            </div>
            <label className="inline-flex items-center gap-2.5 text-[11px] uppercase tracking-[0.16em] text-[#C9C0B3] cursor-pointer shrink-0 select-none">
              <input
                type="checkbox"
                checked={onlyAvailable}
                onChange={(e) => setOnlyAvailable(e.target.checked)}
                className="h-3.5 w-3.5 accent-[#F59B0A]"
              />
              {t.menu.availableOnly}
            </label>
          </div>

          <div
            role="tablist"
            aria-label={t.menu.allCategories}
            className="flex items-center gap-6 overflow-x-auto border-b border-white/[0.09]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedCategory === 'all'}
              onClick={() => setSelectedCategory('all')}
              className={`relative pb-3.5 text-[11px] uppercase tracking-[0.18em] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedCategory === 'all'
                  ? 'text-[#F4EFE6] font-medium'
                  : 'text-[#8E877B] hover:text-[#D8CFC2]'
              }`}
            >
              {t.order.allLabel} ({menuItems.length})
              {selectedCategory === 'all' && (
                <motion.span
                  layoutId="order-cat-underline"
                  transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
                  className="absolute bottom-0 left-0 right-0 h-[1.5px]"
                  style={{ backgroundColor: accent }}
                />
              )}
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
                  className={`relative pb-3.5 text-[11px] uppercase tracking-[0.18em] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'text-[#F4EFE6] font-medium'
                      : 'text-[#8E877B] hover:text-[#D8CFC2]'
                  }`}
                >
                  {cat.name}
                  {active && (
                    <motion.span
                      layoutId="order-cat-underline"
                      transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
                      className="absolute bottom-0 left-0 right-0 h-[1.5px]"
                      style={{ backgroundColor: accent }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Grille du menu */}
        {visibleItems.length === 0 ? (
          <div className="border-t border-b border-white/[0.09] py-20 text-center space-y-3">
            <UtensilsCrossed className="w-6 h-6 mx-auto text-[#7E766B]" />
            <p className="text-sm text-[#ABA295]">{t.menu.emptyState}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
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
                    delay: Math.min(idx * 0.025, 0.22),
                    ease: EDITORIAL_EASE,
                  }}
                  className={`group bg-[#151412] border border-white/[0.09] hover:border-white/[0.22] flex flex-col justify-between overflow-hidden transition-colors ${
                    !item.isAvailable ? 'opacity-60' : ''
                  }`}
                >
                  <div>
                    {showPhoto ? (
                      <div className="aspect-[4/3] bg-[#1A1816] overflow-hidden">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.imageUrl!}
                          alt={item.name}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setImgErrors((prev) => ({ ...prev, [item.id]: true }))
                          }
                          className="w-full h-full object-cover group-hover:scale-[1.05] transition-transform duration-700 ease-out"
                        />
                      </div>
                    ) : (
                      <div className="aspect-[4/3] bg-[#181715] flex items-center justify-center border-b border-white/[0.06]">
                        <UtensilsCrossed className="w-7 h-7 text-white/15" />
                      </div>
                    )}
                    <div className="p-6 space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-[10px] uppercase tracking-[0.2em] text-[#8E877B]">
                        <span>{catName}</span>
                        {!item.isAvailable && (
                          <span className="text-[#C8A49B]">{t.menu.unavailable}</span>
                        )}
                      </div>
                      <h2 className="font-display text-2xl text-[#F4EFE6] leading-snug headline-balance">
                        {item.name}
                      </h2>
                      <p className="text-sm text-[#A99F92] leading-relaxed line-clamp-3">
                        {item.description}
                      </p>
                    </div>
                  </div>

                  <div className="px-6 py-4 border-t border-white/[0.07] flex items-center justify-between gap-3">
                    <span
                      className={`font-mono-tabular text-sm ${
                        item.priceMinor > 0 ? 'font-semibold' : 'italic text-[#9F9689]'
                      }`}
                      style={item.priceMinor > 0 ? { color: accent } : undefined}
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
        {cartSummary.count > 0 && !cartOpen && !tableBannerOpen && (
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
                className="btn-gold w-full min-h-[54px] px-7 font-semibold text-[11px] uppercase tracking-[0.18em] flex items-center justify-between gap-4 shadow-2xl shadow-black/60 cursor-pointer"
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
              className="bg-[#151412] text-[#F4EFE6] w-full md:max-w-lg max-h-[90vh] flex flex-col overflow-hidden border border-white/[0.12] shadow-2xl shadow-black/60"
            >
              <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-white/[0.08]">
                <div>
                  {fulfillment === 'sur_place' && (
                    <p
                      className="text-[10px] uppercase tracking-[0.22em] font-medium mb-1"
                      style={{ color: accent }}
                    >
                      {lang === 'en'
                        ? 'Step 1 / 2 · Review cart'
                        : 'Étape 1 / 2 · Votre sélection'}
                    </p>
                  )}
                  <h2 className="font-display text-2xl font-medium text-[#F4EFE6]">
                    {t.order.yourOrder}
                  </h2>
                </div>
                <button
                  type="button"
                  aria-label={t.order.closeCart}
                  onClick={() => setCartOpen(false)}
                  className="h-10 w-10 border border-white/[0.12] flex items-center justify-center text-[#ABA295] hover:text-[#F4EFE6] hover:border-white/35 transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="overflow-y-auto px-6 py-5 space-y-5">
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
                  <div className="space-y-4">
                    {/* Liste déroulante : Un truc en attendant (intégré à la commande et à la facture) */}
                    {waitingOptions.length > 0 && (
                      <div className="border border-white/[0.1] bg-[#0E0D0C] p-4 space-y-2.5">
                        <label
                          htmlFor="waiting-item-select"
                          className="block text-[11px] uppercase tracking-[0.16em] text-[#F4EFE6] font-medium"
                        >
                          {t.order.waitingItemLabel}
                        </label>
                        <select
                          id="waiting-item-select"
                          value={waitingItemId}
                          onChange={(e) => {
                            pendingIdempotencyRef.current = null;
                            setSubmitError(null);
                            setWaitingItemId(e.target.value);
                          }}
                          className="w-full min-h-[44px] px-3 bg-[#151412] border border-white/[0.16] text-sm text-[#F4EFE6] focus:outline-none focus:border-[#F59B0A] cursor-pointer"
                        >
                          <option value="" className="bg-[#151412] text-[#ABA295]">
                            {t.order.waitingItemNone}
                          </option>
                          {waitingOptions.map((opt) => (
                            <option
                              key={opt.id}
                              value={opt.id}
                              className="bg-[#151412] text-[#F4EFE6]"
                            >
                              {opt.name} — {formatMoney(opt.priceMinor, restaurant.currency)}
                            </option>
                          ))}
                        </select>
                        {selectedWaitingItem ? (
                          <div className="flex items-center justify-between gap-2 text-[11px] pt-1 border-t border-white/[0.06]">
                            <span className="text-[#ABA295]">
                              1× {selectedWaitingItem.name} ·{' '}
                              <span className="text-[#F59B0A]">{t.order.waitingItemIncluded}</span>
                            </span>
                            <span className="font-mono-tabular font-semibold text-[#F4EFE6] shrink-0">
                              +{formatMoney(selectedWaitingItem.priceMinor, restaurant.currency)}
                            </span>
                          </div>
                        ) : (
                          <p className="text-[11px] text-[#7E766B] leading-relaxed">
                            {t.order.waitingItemHint}
                          </p>
                        )}
                      </div>
                    )}

                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="space-y-3">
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
                          className="w-full min-h-[44px] px-3 border border-white/15 bg-[#121110] text-sm text-[#F5F2EC] placeholder:text-[#7D766B] focus:outline-none focus:border-[#F59B0A]"
                        />
                      </div>
                      <div className="space-y-1">
                        <label
                          htmlFor="cust-phone"
                          className="block text-[11px] uppercase tracking-[0.14em] text-[#C9C2B6]"
                        >
                          {t.order.customerPhone}
                        </label>
                        <PhoneInput
                          id="cust-phone"
                          value={customerPhone}
                          onChange={(val) => {
                            pendingIdempotencyRef.current = null;
                            setCustomerPhone(val);
                            if (!paymentDetails.mobilePhone.trim()) {
                              setPaymentDetails((prev) => ({ ...prev, mobilePhone: val }));
                            }
                          }}
                          lang={lang}
                          required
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

                {/* Mode de paiement (Express sur place, Mobile Money & Carte bancaire) */}
                <PaymentSelector
                  value={paymentDetails}
                  onChange={(next) => {
                    pendingIdempotencyRef.current = null;
                    setSubmitError(null);
                    setPaymentDetails(next);
                  }}
                  lang={lang}
                  idPrefix="cart-pay"
                  expressSubtitle={
                    fulfillment === 'a_emporter'
                      ? lang === 'en'
                        ? 'Pay on site upon pickup'
                        : 'Réglez sur place lors du retrait'
                      : fulfillment === 'livraison'
                      ? lang === 'en'
                        ? 'Pay on delivery (express / cash)'
                        : 'Réglez à la livraison (express / espèces)'
                      : lang === 'en'
                      ? 'Pay on site at the table or counter'
                      : 'Réglez sur place à la table ou à la caisse'
                  }
                />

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
              </div>

              <div className="p-6 border-t border-white/[0.08] bg-[#0E0D0C] space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-[#ABA295]">{t.order.estimatedTotal}</span>
                  <span className="font-mono-tabular font-semibold text-xl text-[#F4EFE6]">
                    {formatMoney(cartSummary.estimatedTotalMinor, restaurant.currency)}
                  </span>
                </div>
                {fulfillment === 'sur_place' ? (
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setSubmitError(null);
                        setCartOpen(false);
                      }}
                      className="min-h-[48px] px-4 border border-white/[0.18] text-[#F4EFE6] hover:border-white/45 text-[11px] font-medium uppercase tracking-[0.16em] transition-colors cursor-pointer"
                    >
                      {lang === 'en' ? 'Cancel' : 'Annuler'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const paymentErr = validatePaymentDetails(paymentDetails, {
                          lang,
                          requireReference: false,
                          requireCardFullFields: true,
                        });
                        if (paymentErr) {
                          setSubmitError(paymentErr);
                          return;
                        }
                        setSubmitError(null);
                        setCartOpen(false);
                        setTableBannerOpen(true);
                      }}
                      className="btn-gold min-h-[48px] px-4 text-[11px] font-semibold uppercase tracking-[0.16em] cursor-pointer"
                    >
                      {lang === 'en' ? 'Next' : 'Suivant'}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleSubmitOrder}
                    className="btn-gold w-full min-h-[48px] text-[11px] font-semibold uppercase tracking-[0.18em] disabled:opacity-60 cursor-pointer"
                  >
                    {submitting
                      ? t.order.submitting
                      : isAuthenticated
                      ? t.order.submitOrder
                      : t.order.signInToOrder}
                  </button>
                )}
                <p className="text-[11px] text-center text-[#7E766B]">
                  {isAuthenticated ? t.order.waiterValidationHint : t.order.loginHint}
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bannière dédiée au choix de la table (étape 2/2 séparée du panier) */}
      <AnimatePresence>
        {tableBannerOpen && fulfillment === 'sur_place' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[55] bg-black/80 backdrop-blur-sm flex items-end md:items-center justify-center md:p-4"
            onClick={() => setTableBannerOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, y: 28, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.98 }}
              transition={{ duration: 0.25, ease: EDITORIAL_EASE }}
              role="dialog"
              aria-modal="true"
              aria-label={t.order.chooseTableTitle}
              onClick={(e) => e.stopPropagation()}
              className="bg-[#151412] text-[#F4EFE6] w-full md:max-w-xl max-h-[90vh] flex flex-col overflow-hidden border border-white/[0.14] border-t-2 border-t-[#F59B0A] shadow-2xl shadow-black/70"
            >
              <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-white/[0.08] bg-[#0E0D0C]">
                <div>
                  <p
                    className="text-[10px] uppercase tracking-[0.24em] font-medium mb-1"
                    style={{ color: accent }}
                  >
                    {t.order.tableBannerStep}
                  </p>
                  <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#F4EFE6]">
                    {t.order.chooseTableTitle}
                  </h2>
                  <p className="text-xs text-[#ABA295] mt-1 leading-relaxed">
                    {t.order.chooseTableSubtitle}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label={t.order.tableBannerClose}
                  onClick={() => setTableBannerOpen(false)}
                  className="h-10 w-10 border border-white/[0.12] flex items-center justify-center text-[#ABA295] hover:text-[#F4EFE6] hover:border-white/35 transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="overflow-y-auto px-6 py-6 space-y-5">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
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
                        className={`text-left border p-4 transition-all cursor-pointer space-y-1.5 ${
                          selected
                            ? 'border-[#F59B0A] bg-[#F59B0A]/[0.14] text-[#F4EFE6]'
                            : 'border-white/[0.1] bg-[#0E0D0C] text-[#D8D1C5] hover:border-[#F7B733]/45'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="font-mono-tabular text-xs font-semibold"
                            style={{ color: selected ? accent : '#ABA295' }}
                          >
                            {tItem.code}
                          </span>
                          {selected && (
                            <CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: accent }} />
                          )}
                        </div>
                        <div className="text-base font-medium text-[#F4EFE6]">
                          {tItem.label}
                        </div>
                        <div className="text-[11px] text-[#ABA295]">
                          {tItem.zone} · {tItem.capacity} {t.profile.partyOf}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {tableCode && (
                  <div className="border-l-2 border-emerald-400 bg-emerald-500/[0.08] px-4 py-3 text-xs text-emerald-100 flex items-center justify-between gap-2">
                    <span className="text-emerald-200/90">{t.order.selectedTableLabel}</span>
                    <strong className="font-semibold text-emerald-100">
                      {tables.find((x) => x.code === tableCode)?.label || tableCode} ({tableCode})
                    </strong>
                  </div>
                )}

                {cartSummary.waitingItem && (
                  <div className="border border-white/[0.08] bg-[#0E0D0C] px-4 py-3 text-xs flex items-center justify-between gap-3">
                    <span className="text-[#ABA295]">
                      {t.order.waitingItemNote} :{' '}
                      <strong className="text-[#F4EFE6] font-medium">
                        1× {cartSummary.waitingItem.name}
                      </strong>
                    </span>
                    <span className="font-mono-tabular text-[#F59B0A] font-semibold shrink-0">
                      {formatMoney(cartSummary.waitingItem.priceMinor, restaurant.currency)}
                    </span>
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

              <div className="p-6 border-t border-white/[0.08] bg-[#0E0D0C] space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-[#ABA295]">
                    {t.order.estimatedTotal} ({cartSummary.count})
                  </span>
                  <span className="font-mono-tabular font-semibold text-xl text-[#F4EFE6]">
                    {formatMoney(cartSummary.estimatedTotalMinor, restaurant.currency)}
                  </span>
                </div>
                <div className="flex gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setSubmitError(null);
                      setTableBannerOpen(false);
                      setCartOpen(true);
                    }}
                    className="min-h-[48px] px-4 border border-white/[0.16] text-[#F4EFE6] hover:border-white/40 text-[11px] uppercase tracking-[0.16em] inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    {t.order.backToCart}
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleSubmitOrder}
                    className="btn-gold flex-1 min-h-[48px] text-[11px] font-semibold uppercase tracking-[0.16em] disabled:opacity-60 cursor-pointer"
                  >
                    {submitting
                      ? t.order.submitting
                      : isAuthenticated
                      ? t.order.confirmAndSendOrder
                      : t.order.signInToOrder}
                  </button>
                </div>
                <p className="text-[11px] text-center text-[#7E766B]">
                  {isAuthenticated ? t.order.waiterValidationHint : t.order.loginHint}
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </PublicShell>
  );
}

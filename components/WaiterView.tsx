'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  CalendarClock,
  Check,
  ClipboardPlus,
  Clock,
  Download,
  MapPin,
  Minus,
  Phone,
  Plus,
  Printer,
  QrCode,
  Search,
  Truck,
  UserCheck,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import type {
  DiningTable,
  FulfillmentType,
  MenuCategory,
  MenuItem,
  Order,
  ReservationRequest,
  RestaurantConfig,
} from '@/lib/types';
import {
  CARD_BRAND_LABELS,
  DELIVERY_STATUS_LABELS,
  formatMoney,
  formatMoneyOrPending,
  formatOrderDestination,
  formatTimeShort,
  MOBILE_MONEY_LABELS,
  STATUS_LABELS,
} from '@/lib/types';
import { useAuth } from '@/components/AuthContext';
import { PhoneInput } from '@/components/PhoneInput';
import {
  createInitialPaymentDetails,
  PaymentSelector,
  type PaymentDetailsValue,
} from '@/components/PaymentSelector';
import { downloadVoucherPdf } from '@/lib/pdf-export';
import { ReservationVoucherModal } from '@/components/ReservationVoucherModal';

interface WaiterViewProps {
  restaurant: RestaurantConfig;
  orders: Order[];
  categories: MenuCategory[];
  menuItems: MenuItem[];
  tables: DiningTable[];
  liveRefreshKey?: number;
  onRefresh: () => Promise<void>;
}

const FULFILLMENT_LABELS: Record<'all' | FulfillmentType, string> = {
  all: 'Toutes',
  sur_place: 'Sur place',
  a_emporter: 'À emporter',
  livraison: 'Livraison',
};

function formatFcEquivalent(
  amountMinor: number,
  currency: RestaurantConfig['currency'],
  usdRateFc: number
): string | null {
  if (currency !== 'USD' || !usdRateFc || usdRateFc <= 0) return null;
  const fc = Math.round((amountMinor / 100) * usdRateFc);
  return `≈ ${fc.toLocaleString('fr-FR')} FC`;
}

export function WaiterView({
  restaurant,
  orders,
  categories,
  menuItems,
  tables,
  liveRefreshKey,
  onRefresh,
}: WaiterViewProps) {
  const { user, authFetch } = useAuth();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [pageError, setPageError] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [refusingOrder, setRefusingOrder] = useState<Order | null>(null);
  const [refusalReason, setRefusalReason] = useState('');

  // Onglet principal : commandes en salle ou réservations transférées par le gérant
  const [viewTab, setViewTab] = useState<'commandes' | 'reservations'>('commandes');
  const [fulfillmentFilter, setFulfillmentFilter] = useState<'all' | FulfillmentType>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [reservations, setReservations] = useState<ReservationRequest[]>([]);
  const [drivers, setDrivers] = useState<
    { id: string; fullName: string; username: string; phone?: string | null }[]
  >([]);
  const [newTransferredAlert, setNewTransferredAlert] = useState<ReservationRequest | null>(null);
  const [viewingVoucherResv, setViewingVoucherResv] = useState<ReservationRequest | null>(null);
  const [voucherAutoPrint, setVoucherAutoPrint] = useState(false);
  const [pdfBusyId, setPdfBusyId] = useState<string | null>(null);
  const seenResvIdsRef = useRef<Set<string> | null>(null);

  // Prise de commande manuelle serveur (client sans smartphone)
  const [newOrderOpen, setNewOrderOpen] = useState(false);
  const [fulfillment, setFulfillment] = useState<FulfillmentType>('sur_place');
  const [tableCode, setTableCode] = useState(tables[0]?.code || 'T01');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [paymentDetails, setPaymentDetails] = useState<PaymentDetailsValue>(() =>
    createInitialPaymentDetails('', '', 'express')
  );
  const [notes, setNotes] = useState('');
  const [draftItems, setDraftItems] = useState<Record<string, number>>({});
  const [selectedCat, setSelectedCat] = useState('all');
  const [submittingNew, setSubmittingNew] = useState(false);
  const idemRef = useRef<string | null>(null);

  const accent = restaurant.accentColor || '#F59B0A';
  const rateFc = restaurant.usdRateFc || 0;

  const applyWaiterReservations = useCallback((nextList: ReservationRequest[]) => {
    const known = seenResvIdsRef.current;
    if (known === null) {
      seenResvIdsRef.current = new Set(nextList.map((r) => r.id));
    } else {
      const fresh = nextList.find((r) => !known.has(r.id));
      for (const r of nextList) {
        known.add(r.id);
      }
      if (fresh) {
        setNewTransferredAlert(fresh);
      }
    }
    setReservations(nextList);
  }, []);

  useEffect(() => {
    let active = true;
    const fetchResv = () => {
      authFetch('/api/staff/reservations', { cache: 'no-store' })
        .then((res) => (res.ok ? res.json() : null))
        .then((json) => {
          if (active && json) applyWaiterReservations(json.reservations || []);
        })
        .catch(() => {});
      authFetch('/api/staff/orders', { cache: 'no-store' })
        .then((res) => (res.ok ? res.json() : null))
        .then((json) => {
          if (active && json && Array.isArray(json.drivers)) {
            setDrivers(json.drivers);
          }
        })
        .catch(() => {});
    };

    fetchResv();

    const poll = setInterval(() => {
      if (document.visibilityState === 'visible') fetchResv();
    }, 5000);

    return () => {
      active = false;
      clearInterval(poll);
    };
  }, [authFetch, liveRefreshKey, applyWaiterReservations]);

  const matchesFilter = useCallback(
    (o: Order) => {
      if (fulfillmentFilter !== 'all' && o.fulfillment !== fulfillmentFilter) return false;
      const q = searchQuery.trim().toLowerCase();
      if (!q) return true;
      return [
        o.orderCode,
        o.tableLabel || '',
        o.tableCode || '',
        o.customerName || '',
        o.customerPhone || '',
        o.deliveryAddress || '',
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    },
    [fulfillmentFilter, searchQuery]
  );

  const pendingOrders = useMemo(
    () => orders.filter((o) => o.status === 'en_attente_serveur').filter(matchesFilter),
    [orders, matchesFilter]
  );
  const readyOrders = useMemo(
    () => orders.filter((o) => o.status === 'prete').filter(matchesFilter),
    [orders, matchesFilter]
  );
  const inKitchenOrders = useMemo(
    () => orders.filter((o) => o.status === 'validee_cuisine').filter(matchesFilter),
    [orders, matchesFilter]
  );
  const servedUnpaidOrders = useMemo(
    () => orders.filter((o) => o.status === 'servie').filter(matchesFilter),
    [orders, matchesFilter]
  );

  const counts = useMemo(
    () => ({
      pending: orders.filter((o) => o.status === 'en_attente_serveur').length,
      ready: orders.filter((o) => o.status === 'prete').length,
      inKitchen: orders.filter((o) => o.status === 'validee_cuisine').length,
      served: orders.filter((o) => o.status === 'servie').length,
      pendingRes: reservations.filter((r) => r.status === 'en_attente').length,
      confirmedRes: reservations.filter((r) => r.status === 'confirmee').length,
    }),
    [orders, reservations]
  );

  const sortedReservations = useMemo(() => {
    return reservations.slice().sort((a, b) => {
      const rank = (r: ReservationRequest) =>
        r.status === 'confirmee' ? 0 : r.status === 'en_attente' ? 1 : 2;
      const diff = rank(a) - rank(b);
      if (diff !== 0) return diff;
      return `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`);
    });
  }, [reservations]);

  const handleValidate = async (orderId: string) => {
    setBusyId(orderId);
    setPageError(null);
    try {
      const res = await authFetch(`/api/staff/orders/${orderId}/validate`, { method: 'POST' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Échec de la validation.');
      await onRefresh();
    } catch (err) {
      setPageError(err instanceof Error ? err.message : 'Erreur réseau.');
    } finally {
      setBusyId(null);
    }
  };

  const handleRefuseSubmit = async () => {
    if (!refusingOrder) return;
    setBusyId(refusingOrder.id);
    setModalError(null);
    try {
      const res = await authFetch(`/api/staff/orders/${refusingOrder.id}/refuse`, {
        method: 'POST',
        body: JSON.stringify({ reason: refusalReason }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Échec du refus.');
      setRefusingOrder(null);
      setRefusalReason('');
      await onRefresh();
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Erreur réseau.');
    } finally {
      setBusyId(null);
    }
  };

  const handleServed = async (orderId: string) => {
    setBusyId(orderId);
    setPageError(null);
    try {
      const res = await authFetch(`/api/staff/orders/${orderId}/served`, { method: 'POST' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Impossible de marquer servie.');
      await onRefresh();
    } catch (err) {
      setPageError(err instanceof Error ? err.message : 'Erreur réseau.');
    } finally {
      setBusyId(null);
    }
  };

  const handleAssignDriver = async (orderId: string, driverId: string) => {
    if (!driverId) return;
    setBusyId(orderId);
    setPageError(null);
    try {
      const res = await authFetch(`/api/staff/orders/${encodeURIComponent(orderId)}/delivery`, {
        method: 'POST',
        body: JSON.stringify({ action: 'assign', driverId }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Assignation impossible.');
      await onRefresh();
    } catch (err) {
      setPageError(err instanceof Error ? err.message : 'Erreur réseau.');
    } finally {
      setBusyId(null);
    }
  };

  const teamActivityLog = useMemo(() => {
    const entries: { id: string; time: string; label: string; tone: 'gold' | 'green' | 'sky' | 'red' }[] = [];
    for (const o of orders) {
      if (o.validatedAt && o.validatedByName) {
        entries.push({
          id: `${o.id}-val`,
          time: o.validatedAt,
          label: `${o.validatedByName === user?.fullName ? 'Vous' : o.validatedByName} a validé ${o.orderCode} → Cuisine`,
          tone: 'gold',
        });
      }
      if (o.readyAt && o.readyByName) {
        entries.push({
          id: `${o.id}-rdy`,
          time: o.readyAt,
          label: `${o.readyByName} (Cuisine) a marqué ${o.orderCode} prête`,
          tone: 'green',
        });
      }
      if (o.servedAt && o.servedByName) {
        entries.push({
          id: `${o.id}-srv`,
          time: o.servedAt,
          label: `${o.servedByName === user?.fullName ? 'Vous' : o.servedByName} a servi ${o.orderCode}`,
          tone: 'green',
        });
      }
      if (o.driverAssignedAt && o.driverName) {
        entries.push({
          id: `${o.id}-drv`,
          time: o.driverAssignedAt,
          label: `Livreur ${o.driverName} pris en charge pour ${o.orderCode}`,
          tone: 'sky',
        });
      }
      if (o.refusedAt && o.refusedByName) {
        entries.push({
          id: `${o.id}-ref`,
          time: o.refusedAt,
          label: `${o.refusedByName === user?.fullName ? 'Vous' : o.refusedByName} a refusé ${o.orderCode}`,
          tone: 'red',
        });
      }
    }
    return entries.sort((a, b) => (a.time < b.time ? 1 : -1)).slice(0, 8);
  }, [orders, user?.fullName]);

  const draftLines = useMemo(() => {
    return Object.entries(draftItems)
      .filter(([, q]) => q > 0)
      .map(([id, quantity]) => {
        const item = menuItems.find((m) => m.id === id);
        return item ? { item, quantity } : null;
      })
      .filter((x): x is { item: MenuItem; quantity: number } => x !== null);
  }, [draftItems, menuItems]);

  const draftTotal = draftLines.reduce((acc, l) => acc + l.item.priceMinor * l.quantity, 0);
  const draftTotalFc = formatFcEquivalent(draftTotal, restaurant.currency, rateFc);

  const handleCreateManualOrder = async () => {
    if (draftLines.length === 0 || submittingNew) return;
    if (fulfillment !== 'sur_place') {
      if (customerName.trim().length < 2 || customerPhone.trim().length < 6) {
        setModalError('Nom et numéro de téléphone du client obligatoires.');
        return;
      }
      if (fulfillment === 'livraison' && deliveryAddress.trim().length < 4) {
        setModalError('Adresse ou lien GPS obligatoire pour une livraison.');
        return;
      }
    }

    if (!idemRef.current) {
      const rand =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
      idemRef.current = `srv-${rand}`;
    }

    const safeTableCode = tables.some((t) => t.code === tableCode)
      ? tableCode
      : tables[0]?.code || 'T01';

    setSubmittingNew(true);
    setModalError(null);
    try {
      const res = await authFetch('/api/staff/orders', {
        method: 'POST',
        body: JSON.stringify({
          idempotencyKey: idemRef.current,
          fulfillment,
          tableCode: fulfillment === 'sur_place' ? safeTableCode : null,
          customerName: fulfillment !== 'sur_place' ? customerName.trim() : null,
          customerPhone: fulfillment !== 'sur_place' ? customerPhone.trim() : null,
          deliveryAddress:
            fulfillment !== 'sur_place' ? deliveryAddress.trim() || null : null,
          paymentMethod: paymentDetails.method === 'express' ? 'especes' : paymentDetails.method,
          paymentMobileProvider:
            paymentDetails.method === 'mobile_money' ? paymentDetails.mobileProvider : null,
          paymentCardBrand:
            paymentDetails.method === 'carte' ? paymentDetails.cardBrand : null,
          notes,
          items: draftLines.map((l) => ({ menuItemId: l.item.id, quantity: l.quantity })),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Impossible de créer la commande.');
      setDraftItems({});
      setCustomerName('');
      setCustomerPhone('');
      setDeliveryAddress('');
      setPaymentDetails(createInitialPaymentDetails('', '', 'express'));
      setNotes('');
      idemRef.current = null;
      setNewOrderOpen(false);
      await onRefresh();
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Erreur réseau.');
    } finally {
      setSubmittingNew(false);
    }
  };

  const renderClientDetails = (order: Order) => {
    const showDriverBlock = order.fulfillment === 'livraison' && order.status !== 'en_attente_serveur';
    if (
      order.fulfillment === 'sur_place' &&
      !showDriverBlock
    ) {
      return null;
    }
    if (!order.customerPhone && !order.deliveryAddress && !showDriverBlock) {
      return null;
    }
    return (
      <div className="bg-[#121110] border border-[#F7B733]/10 rounded-xl p-2.5 space-y-1.5 text-xs text-[#C9C2B6]">
        {order.customerPhone && (
          <a
            href={`tel:${order.customerPhone}`}
            className="flex items-center gap-1.5 font-mono-tabular text-[#F7B733] hover:underline"
          >
            <Phone className="w-3.5 h-3.5 shrink-0" />
            <span>{order.customerPhone}</span>
          </a>
        )}
        {order.deliveryAddress && (
          <div className="flex items-start gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-[#A89F92] shrink-0 mt-0.5" />
            <span className="break-words">{order.deliveryAddress}</span>
          </div>
        )}
        {showDriverBlock && (
          <div className="pt-1.5 border-t border-[#F7B733]/10 space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="inline-flex items-center gap-1 text-sky-300 font-medium">
                <Truck className="w-3.5 h-3.5 shrink-0" />
                {order.driverName ? `Livreur : ${order.driverName}` : 'Aucun livreur assigné'}
              </span>
              {order.deliveryStatus && (
                <span className="text-[10px] text-[#A89F92]">
                  {DELIVERY_STATUS_LABELS[order.deliveryStatus]}
                </span>
              )}
            </div>
            {order.driverPhone && (
              <a
                href={`tel:${order.driverPhone}`}
                className="inline-flex items-center gap-1 text-[11px] font-mono-tabular text-emerald-300 hover:underline"
              >
                <Phone className="w-3 h-3" />
                {order.driverPhone}
              </a>
            )}
            {drivers.length > 0 && order.deliveryStatus !== 'livree' && (
              <select
                value={order.driverId || ''}
                disabled={busyId === order.id}
                onChange={(e) => handleAssignDriver(order.id, e.target.value)}
                className="w-full min-h-[34px] px-2.5 rounded-lg border border-[#F7B733]/20 bg-[#1A1917] text-[11px] text-[#EFEAE2]"
              >
                <option value="">Assigner un livreur…</option>
                {drivers.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.fullName} {d.phone ? `(${d.phone})` : ''}
                  </option>
                ))}
              </select>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* En-tête service en salle */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-4">
        <h1 className="font-display font-medium text-2xl sm:text-3xl text-[#F4EFE6]">
          Service en salle
        </h1>
        <button
          type="button"
          onClick={() => {
            idemRef.current = null;
            setModalError(null);
            setTableCode(tables[0]?.code || 'T01');
            setNewOrderOpen(true);
          }}
          className="btn-gold min-h-[44px] px-5 text-[11px] uppercase tracking-[0.16em] font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
        >
          <ClipboardPlus className="w-4 h-4" />
          Nouvelle commande
        </button>
      </div>

      {/* Résumé temps réel */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-white/[0.08] bg-[#151412] divide-y lg:divide-y-0 lg:divide-x divide-white/[0.08]">
        <div className="p-5 space-y-1">
          <div className="text-[11px] uppercase tracking-[0.14em] text-[#ABA295]">À valider (clients)</div>
          <div className="font-mono-tabular font-semibold text-3xl text-[#F59B0A]">
            {counts.pending}
          </div>
          <div className="text-xs text-[#7E766B]">Avant envoi en cuisine</div>
        </div>

        <div className="p-5 space-y-1 border-l border-white/[0.08] lg:border-l-0">
          <div className="text-[11px] uppercase tracking-[0.14em] text-[#ABA295]">Prêtes à servir</div>
          <div className="font-mono-tabular font-semibold text-3xl text-[#86EFAC]">
            {counts.ready}
          </div>
          <div className="text-xs text-[#7E766B]">Sorties de cuisine</div>
        </div>

        <div className="p-5 space-y-1">
          <div className="text-[11px] uppercase tracking-[0.14em] text-[#ABA295]">En cuisine</div>
          <div className="font-mono-tabular font-semibold text-3xl text-[#F4EFE6]">
            {counts.inKitchen}
          </div>
          <div className="text-xs text-[#7E766B]">En cours de préparation</div>
        </div>

        <button
          type="button"
          onClick={() => {
            setViewTab('reservations');
            setNewTransferredAlert(null);
          }}
          className="text-left p-5 space-y-1 border-l border-white/[0.08] lg:border-l-0 hover:bg-white/[0.02] cursor-pointer transition-colors"
        >
          <div className="text-[11px] uppercase tracking-[0.14em] text-[#ABA295]">Réservations assignées</div>
          <div className="font-mono-tabular font-semibold text-3xl text-[#F59B0A]">
            {counts.confirmedRes}
          </div>
          <div className="text-xs text-[#7E766B]">
            validée(s) et transférée(s) par le gérant
          </div>
        </button>
      </div>

      {newTransferredAlert && (
        <div className="bg-[#182920] border border-[#2F7D57] text-[#E6F9EE] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm">
            <div className="font-semibold text-[#86EFAC]">
              Nouvelle réservation transférée · {newTransferredAlert.reservationCode}
            </div>
            <div className="text-xs opacity-90 mt-0.5">
              {newTransferredAlert.customerName} ({newTransferredAlert.customerPhone}) —{' '}
              {newTransferredAlert.partySize} pers. le {newTransferredAlert.date} à{' '}
              {newTransferredAlert.time} ({newTransferredAlert.zone})
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setViewTab('reservations');
                setNewTransferredAlert(null);
              }}
              className="min-h-[36px] px-3.5 rounded-lg text-xs font-semibold text-[#121110] cursor-pointer"
              style={{ backgroundColor: accent }}
            >
              Voir
            </button>
            <button
              type="button"
              onClick={() => setNewTransferredAlert(null)}
              className="min-h-[36px] px-3 rounded-lg text-xs border border-white/20 cursor-pointer"
            >
              Fermer
            </button>
          </div>
        </div>
      )}

      {/* Onglets Commandes / Réservations + filtres */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-[#1A1917] border border-[#F7B733]/12 rounded-xl w-fit">
          {(
            [
              {
                key: 'commandes' as const,
                label: `Commandes (${counts.pending + counts.ready + counts.inKitchen + counts.served})`,
              },
              {
                key: 'reservations' as const,
                label: `Réservations${counts.confirmedRes > 0 ? ` (${counts.confirmedRes})` : ''}`,
              },
            ] as const
          ).map(({ key, label }) => {
            const active = viewTab === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setViewTab(key);
                  if (key === 'reservations') setNewTransferredAlert(null);
                }}
                className={`relative min-h-[40px] px-4 rounded-lg text-sm font-medium cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 transition-colors ${
                  active ? 'text-[#F7B733]' : 'text-[#A89F92] hover:text-[#EFEAE2]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="waiter-tab-pill"
                    className="absolute inset-0 rounded-lg bg-[#2A2723]"
                    transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  />
                )}
                {key === 'reservations' && <CalendarClock className="w-4 h-4 relative z-10" />}
                <span className="relative z-10">{label}</span>
              </button>
            );
          })}
        </div>

        {viewTab === 'commandes' && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-[#1A1917] border border-[#F7B733]/12 rounded-xl overflow-x-auto max-w-full">
              {(['all', 'sur_place', 'a_emporter', 'livraison'] as const).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFulfillmentFilter(key)}
                  className={`min-h-[34px] px-3 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer ${
                    fulfillmentFilter === key
                      ? 'bg-[#2A2723] text-[#F7B733]'
                      : 'text-[#A89F92] hover:text-[#EFEAE2]'
                  }`}
                >
                  {FULFILLMENT_LABELS[key]}
                </button>
              ))}
            </div>

            <div className="relative flex-1 sm:flex-none sm:w-56">
              <Search className="w-4 h-4 text-[#A89F92] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Code, table, client…"
                className="w-full min-h-[40px] pl-9 pr-3 rounded-xl bg-[#1A1917] border border-[#F7B733]/16 text-xs text-[#EFEAE2] placeholder:text-[#7D766B] focus:outline-none focus:border-[#F59B0A]"
              />
            </div>
          </div>
        )}
      </div>

      {pageError && (
        <div role="alert" className="bg-[#331819] border border-[#991B1B] text-[#FECACA] rounded-xl p-3.5 text-sm">
          {pageError}
        </div>
      )}

      {viewTab === 'commandes' ? (
        <div className="space-y-6">
          {/* Colonnes : À valider / Prêtes à servir / En cuisine */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* À valider (règle : aucune commande n'arrive en cuisine sans validation serveur) */}
            <section className="space-y-3">
              <h2 className="font-display font-semibold text-base text-[#F7B733] pb-2 border-b border-[#F7B733]/14">
                À valider ({pendingOrders.length})
              </h2>
              {pendingOrders.length === 0 ? (
                <div className="bg-[#1A1917] border border-[#F7B733]/14 rounded-2xl p-6 text-sm text-[#A89F92] text-center">
                  Aucune commande client en attente.
                </div>
              ) : (
                pendingOrders.map((order) => (
                  <article
                    key={order.id}
                    className="bg-[#1A1917] border border-[#F59B0A]/40 rounded-2xl p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-mono-tabular font-bold text-sm text-[#F7B733]">
                          {order.orderCode}
                        </div>
                        <div className="text-xs text-[#C9C2B6]">
                          {formatOrderDestination(order)} · {formatTimeShort(order.createdAt)}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-mono-tabular font-semibold text-sm text-[#F7B733]">
                          {formatMoney(order.totalMinor, order.currency)}
                        </div>
                        {formatFcEquivalent(order.totalMinor, order.currency, rateFc) && (
                          <div className="text-[11px] font-mono-tabular text-[#A89F92]">
                            {formatFcEquivalent(order.totalMinor, order.currency, rateFc)}
                          </div>
                        )}
                      </div>
                    </div>

                    {renderClientDetails(order)}

                    <ul className="space-y-1 text-sm border-t border-b border-[#F7B733]/10 py-2.5">
                      {order.items.map((item) => (
                        <li key={item.id} className="flex justify-between gap-2">
                          <span>
                            <strong className="font-mono-tabular">{item.quantity}×</strong> {item.name}
                            {item.note && (
                              <span className="block text-xs text-[#F7B733]">Note : {item.note}</span>
                            )}
                          </span>
                        </li>
                      ))}
                    </ul>

                    {order.notes && (
                      <p className="text-xs text-[#C9C2B6] bg-[#121110] rounded-lg px-2.5 py-1.5">
                        Note : {order.notes}
                      </p>
                    )}

                    <div className="flex items-center justify-between text-[11px] text-[#8E877B]">
                      <span>{order.source === 'client_qr' ? 'Site client' : 'Prise serveur'}</span>
                      <span>
                        {order.paymentMethod === 'carte'
                          ? `Carte${order.paymentCardBrand ? ` · ${CARD_BRAND_LABELS[order.paymentCardBrand]}` : ''}`
                          : order.paymentMethod === 'mobile_money'
                            ? `Mobile Money${order.paymentMobileProvider ? ` · ${MOBILE_MONEY_LABELS[order.paymentMobileProvider]}` : ''}`
                            : 'Express (sur place)'}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        disabled={busyId === order.id}
                        onClick={() => {
                          setRefusingOrder(order);
                          setRefusalReason('');
                          setModalError(null);
                        }}
                        className="min-h-[44px] px-3.5 rounded-xl border border-[#991B1B]/60 bg-[#121110] text-sm font-medium text-[#FCA5A5] hover:bg-[#331819] cursor-pointer"
                      >
                        Refuser
                      </button>
                      <button
                        type="button"
                        disabled={busyId === order.id}
                        onClick={() => handleValidate(order.id)}
                        className="flex-1 min-h-[44px] px-4 rounded-xl text-[#121110] text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                        style={{ backgroundColor: accent }}
                      >
                        <Check className="w-4 h-4" />
                        Valider → Cuisine
                      </button>
                    </div>
                  </article>
                ))
              )}
            </section>

            {/* Prêtes à servir */}
            <section className="space-y-3">
              <h2 className="font-display font-semibold text-base text-[#F7B733] pb-2 border-b border-[#F7B733]/14">
                Prêtes à servir ({readyOrders.length})
              </h2>
              {readyOrders.length === 0 ? (
                <div className="bg-[#1A1917] border border-[#F7B733]/14 rounded-2xl p-6 text-sm text-[#A89F92] text-center">
                  Aucun plat prêt pour l’instant.
                </div>
              ) : (
                readyOrders.map((order) => (
                  <article
                    key={order.id}
                    className="bg-[#1A1917] border border-[#2F7D57]/60 rounded-2xl p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-mono-tabular font-bold text-sm text-[#F7B733]">
                          {order.orderCode}
                        </div>
                        <div className="text-xs text-[#C9C2B6]">
                          {formatOrderDestination(order)} · Prête {formatTimeShort(order.readyAt)}
                        </div>
                      </div>
                      <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[#182920] border border-[#2F7D57] text-[#86EFAC]">
                        Prête
                      </span>
                    </div>

                    {renderClientDetails(order)}

                    <ul className="space-y-1 text-sm border-t border-b border-[#F7B733]/10 py-2.5">
                      {order.items.map((item) => (
                        <li key={item.id}>
                          <strong className="font-mono-tabular">{item.quantity}×</strong> {item.name}
                        </li>
                      ))}
                    </ul>

                    <div className="space-y-1 text-[11px] border-t border-[#F7B733]/10 pt-2">
                      {order.validatedByName && (
                        <div className="flex items-center gap-1.5 text-[#C9C2B6]">
                          <UserCheck className="w-3.5 h-3.5 text-[#F7B733] shrink-0" />
                          <span>
                            Validée par{' '}
                            <strong className="text-[#F8F1E4]">
                              {order.validatedByName === user?.fullName ? 'vous' : order.validatedByName}
                            </strong>{' '}
                            ({formatTimeShort(order.validatedAt)})
                          </span>
                        </div>
                      )}
                      {order.readyByName && (
                        <div className="text-[#86EFAC]">
                          Prête · {order.readyByName} ({formatTimeShort(order.readyAt)})
                        </div>
                      )}
                      {order.validatedByName && order.validatedByName !== user?.fullName && (
                        <div className="rounded-lg bg-amber-500/10 border border-amber-500/25 px-2 py-1 text-amber-200 font-medium">
                          Prise en charge par votre collègue {order.validatedByName} — coordonnez-vous avant de servir.
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={busyId === order.id}
                      onClick={() => handleServed(order.id)}
                      className="w-full min-h-[44px] px-4 rounded-xl bg-[#2A2723] text-[#F7B733] border border-[#F7B733]/25 text-sm font-semibold hover:bg-[#36322D] inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <UtensilsCrossed className="w-4 h-4" />
                      Marquer servie → Caisse
                    </button>
                  </article>
                ))
              )}
            </section>

            {/* En cours en cuisine */}
            <section className="space-y-3">
              <h2 className="font-display font-semibold text-base text-[#F7B733] pb-2 border-b border-[#F7B733]/14">
                En cuisine ({inKitchenOrders.length})
              </h2>
              {inKitchenOrders.length === 0 ? (
                <div className="bg-[#1A1917] border border-[#F7B733]/14 rounded-2xl p-6 text-sm text-[#A89F92] text-center">
                  Cuisine disponible.
                </div>
              ) : (
                inKitchenOrders.map((order) => (
                  <article
                    key={order.id}
                    className="bg-[#1A1917] border border-[#F7B733]/14 rounded-2xl p-4 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-mono-tabular font-bold text-sm text-[#F7B733]">
                          {order.orderCode}
                        </div>
                        <div className="text-xs text-[#C9C2B6]">
                          {formatOrderDestination(order)}
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-mono-tabular text-[#A89F92]">
                        <Clock className="w-3.5 h-3.5" />
                        {formatTimeShort(order.validatedAt)}
                      </span>
                    </div>

                    {renderClientDetails(order)}

                    <div className="text-xs text-[#A89F92]">
                      {order.items.map((i) => `${i.quantity}× ${i.name}`).join(' · ')}
                    </div>

                    {order.validatedByName && (
                      <div className="flex items-center gap-1.5 text-[11px] text-[#C9C2B6] border-t border-[#F7B733]/10 pt-2">
                        <UserCheck className="w-3.5 h-3.5 text-[#F7B733] shrink-0" />
                        <span>
                          Validée par{' '}
                          <strong className="text-[#F8F1E4]">
                            {order.validatedByName === user?.fullName ? 'vous' : order.validatedByName}
                          </strong>{' '}
                          à {formatTimeShort(order.validatedAt)}
                        </span>
                      </div>
                    )}
                  </article>
                ))
              )}
            </section>
          </div>

          {/* Lien direct avec la caisse : commandes servies en attente d'encaissement */}
          {servedUnpaidOrders.length > 0 && (
            <section className="bg-[#1A1917] border border-[#F7B733]/14 rounded-2xl p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display font-semibold text-base text-[#F7B733]">
                  Servies · En attente d’encaissement ({servedUnpaidOrders.length})
                </h2>
                <span className="text-xs text-[#A89F92]">
                  Transmises automatiquement à la caisse
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {servedUnpaidOrders.map((order) => (
                  <div
                    key={order.id}
                    className="bg-[#121110] border border-[#F7B733]/10 rounded-xl p-3 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-mono-tabular font-semibold text-[#F7B733]">
                        {order.orderCode}
                      </div>
                      <div className="text-[#C9C2B6] truncate">
                        {formatOrderDestination(order)}
                      </div>
                      <div className="text-[11px] text-[#8E877B]">
                        {STATUS_LABELS[order.status]} · {formatTimeShort(order.servedAt)}
                        {order.servedByName && (
                          <span className="text-[#86EFAC]">
                            {' '}
                            · par {order.servedByName === user?.fullName ? 'vous' : order.servedByName}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="text-right shrink-0 font-mono-tabular font-semibold text-[#EFEAE2]">
                      {formatMoney(order.totalMinor, order.currency)}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Journal en direct des interactions entre collègues (éviter les doublons de service) */}
          {teamActivityLog.length > 0 && (
            <section className="bg-[#1A1917] border border-[#F7B733]/14 rounded-2xl p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display font-semibold text-base text-[#F7B733]">
                  Interactions récentes de l’équipe
                </h2>
                <span className="text-xs text-[#A89F92]">
                  Visibilité partagée pour éviter de servir deux fois un client
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {teamActivityLog.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between gap-3 rounded-xl bg-[#121110] border border-[#F7B733]/10 px-3 py-2 text-xs"
                  >
                    <span
                      className={
                        entry.tone === 'green'
                          ? 'text-[#86EFAC]'
                          : entry.tone === 'sky'
                            ? 'text-sky-300'
                            : entry.tone === 'red'
                              ? 'text-[#FCA5A5]'
                              : 'text-[#F8F1E4]'
                      }
                    >
                      {entry.label}
                    </span>
                    <span className="font-mono-tabular text-[11px] text-[#8E877B] shrink-0">
                      {formatTimeShort(entry.time)}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      ) : (
        /* Onglet Réservations validées par le gérant et transférées au serveur */
        <div className="bg-[#1A1917] border border-[#F7B733]/14 rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display font-semibold text-lg text-[#F7B733]">
                Réservations transférées ({reservations.length})
              </h2>
              <p className="text-xs text-[#A89F92] mt-0.5">
                Uniquement les réservations validées par le gérant et assignées à votre service (ou à l’équipe de salle).
              </p>
            </div>
          </div>
          {sortedReservations.length === 0 ? (
            <p className="text-sm text-[#A89F92]">
              Aucune réservation validée ne vous a encore été transférée.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="border-b border-[#F7B733]/14 text-xs text-[#A89F92]">
                  <tr>
                    <th className="py-2.5 pr-4 font-medium">Réf.</th>
                    <th className="py-2.5 pr-4 font-medium">Client</th>
                    <th className="py-2.5 pr-4 font-medium">Date & heure</th>
                    <th className="py-2.5 pr-4 font-medium">Pers. / Espace</th>
                    <th className="py-2.5 pr-4 font-medium">Affectation</th>
                    <th className="py-2.5 text-right font-medium">Statut</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F7B733]/10">
                  {sortedReservations.map((r) => (
                    <tr key={r.id}>
                      <td className="py-3 pr-4 pl-2 font-mono-tabular text-xs font-semibold text-[#F7B733]">
                        {r.reservationCode}
                      </td>
                      <td className="py-3 pr-4">
                        <div className="font-medium">{r.customerName}</div>
                        <a
                          href={`tel:${r.customerPhone}`}
                          className="text-xs font-mono-tabular text-[#F7B733] hover:underline"
                        >
                          {r.customerPhone}
                        </a>
                        {r.notes && (
                          <div className="text-xs text-[#C9C2B6] mt-0.5">« {r.notes} »</div>
                        )}
                        {r.responseNote && (
                          <div className="text-xs text-[#86EFAC] mt-0.5">
                            Note gérant : {r.responseNote}
                          </div>
                        )}
                      </td>
                      <td className="py-3 pr-4 font-mono-tabular text-xs">
                        {r.date} à {r.time}
                      </td>
                      <td className="py-3 pr-4 text-xs">
                        {r.partySize} pers. · {r.zone}
                      </td>
                      <td className="py-3 pr-4 text-xs">
                        <div className="text-[#EFEAE2]">
                          {r.assignedWaiterName || 'Tous les serveurs'}
                        </div>
                        {r.validatedByName && (
                          <div className="text-[11px] text-[#A89F92]">
                            Par {r.validatedByName}
                          </div>
                        )}
                      </td>
                      <td className="py-3 text-right whitespace-nowrap text-xs">
                        <div className="inline-flex flex-col items-end gap-1.5">
                          <span className="inline-block px-2.5 py-1 rounded-full border bg-[#182920] border-[#2F7D57] text-[#86EFAC]">
                            Confirmée
                          </span>
                          {r.voucherCode && (
                            <div className="flex flex-wrap justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setVoucherAutoPrint(false);
                                  setViewingVoucherResv(r);
                                }}
                                className="min-h-[32px] px-2.5 rounded-lg border border-[#F7B733]/40 text-[#F7B733] hover:bg-[#2A241A] inline-flex items-center gap-1 cursor-pointer"
                              >
                                <QrCode className="w-3.5 h-3.5" />
                                Voir
                              </button>
                              <button
                                type="button"
                                disabled={pdfBusyId === r.id}
                                onClick={async () => {
                                  setPdfBusyId(r.id);
                                  try {
                                    await downloadVoucherPdf(r, restaurant, 'fr');
                                  } finally {
                                    setPdfBusyId(null);
                                  }
                                }}
                                className="min-h-[32px] px-2.5 rounded-lg border border-[#F7B733]/40 text-[#F7B733] hover:bg-[#2A241A] inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                              >
                                <Download className="w-3.5 h-3.5" />
                                {pdfBusyId === r.id ? '…' : 'PDF'}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setVoucherAutoPrint(true);
                                  setViewingVoucherResv(r);
                                }}
                                className="min-h-[32px] px-2.5 rounded-lg border border-white/[0.14] text-[#F4EFE6] hover:bg-[#22201D] inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Printer className="w-3.5 h-3.5" />
                                Imprimer
                              </button>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Modal Refus avec motif obligatoire */}
      {refusingOrder && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#1A1917] rounded-2xl border border-[#F7B733]/20 max-w-md w-full p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-lg text-[#F7B733]">
                Refuser {refusingOrder.orderCode}
              </h3>
              <button
                type="button"
                aria-label="Fermer"
                onClick={() => {
                  setRefusingOrder(null);
                  setModalError(null);
                }}
                className="min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center hover:bg-[#22201D] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="refusal-reason" className="text-xs font-semibold text-[#F7B733]">
                Motif du refus *
              </label>
              <textarea
                id="refusal-reason"
                rows={3}
                value={refusalReason}
                onChange={(e) => setRefusalReason(e.target.value)}
                placeholder="Ex. Plat épuisé, client parti, erreur de table…"
                className="w-full px-3 py-2 rounded-xl border border-[#F7B733]/20 bg-[#121110] text-[#EFEAE2] text-sm focus:outline-none focus:border-[#F59B0A]"
              />
            </div>
            {modalError && (
              <div
                role="alert"
                className="text-xs text-[#FECACA] bg-[#331819] border border-[#991B1B] rounded-xl p-2.5"
              >
                {modalError}
              </div>
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setRefusingOrder(null);
                  setModalError(null);
                }}
                className="flex-1 min-h-[44px] rounded-xl border border-[#F7B733]/18 bg-[#121110] text-[#EFEAE2] text-sm font-medium cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={refusalReason.trim().length < 3 || busyId === refusingOrder.id}
                onClick={handleRefuseSubmit}
                className="flex-1 min-h-[44px] rounded-xl bg-[#991B1B] text-white text-sm font-semibold disabled:opacity-50 cursor-pointer"
              >
                Confirmer le refus
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Prise de commande manuelle serveur */}
      {newOrderOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#1A1917] rounded-2xl border border-[#F7B733]/20 max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#F7B733]/14">
              <h3 className="font-display font-bold text-lg text-[#F7B733]">
                Nouvelle commande (prise en salle / téléphone)
              </h3>
              <button
                type="button"
                aria-label="Fermer"
                onClick={() => {
                  setNewOrderOpen(false);
                  setModalError(null);
                }}
                className="min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center hover:bg-[#22201D] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select
                  value={fulfillment}
                  onChange={(e) => setFulfillment(e.target.value as FulfillmentType)}
                  className="min-h-[44px] px-3 rounded-xl border border-[#F7B733]/20 bg-[#121110] text-[#EFEAE2] text-sm focus:outline-none focus:border-[#F59B0A]"
                >
                  <option value="sur_place">Sur place</option>
                  <option value="a_emporter">À emporter</option>
                  <option value="livraison">Livraison</option>
                </select>

                {fulfillment === 'sur_place' ? (
                  <select
                    value={tableCode}
                    onChange={(e) => setTableCode(e.target.value)}
                    className="min-h-[44px] px-3 rounded-xl border border-[#F7B733]/20 bg-[#121110] text-[#EFEAE2] text-sm focus:outline-none focus:border-[#F59B0A]"
                  >
                    {tables.map((t) => (
                      <option key={t.id} value={t.code}>
                        {t.label} · {t.zone}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    placeholder="Nom du client *"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="min-h-[44px] px-3 rounded-xl border border-[#F7B733]/20 bg-[#121110] text-[#EFEAE2] text-sm focus:outline-none focus:border-[#F59B0A]"
                  />
                )}

              </div>

              {fulfillment !== 'sur_place' && (
                <div className="space-y-3">
                  <PhoneInput
                    value={customerPhone}
                    onChange={setCustomerPhone}
                    lang="fr"
                    aria-label="Téléphone du client"
                  />
                  <input
                    type="text"
                    placeholder={
                      fulfillment === 'livraison'
                        ? 'Adresse ou lien GPS (Google Maps / coordonnées) *'
                        : 'Adresse du client (optionnel)'
                    }
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-[#F7B733]/20 bg-[#121110] text-[#EFEAE2] text-sm focus:outline-none focus:border-[#F59B0A]"
                  />
                </div>
              )}

              <div className="pt-1">
                <PaymentSelector
                  value={paymentDetails}
                  onChange={setPaymentDetails}
                  lang="fr"
                  idPrefix="waiter-pay"
                  hideMobileFields
                  hideCardFields
                  expressSubtitle="Le client réglera sur place à la table, à la caisse ou auprès du livreur"
                />
              </div>

              <div className="flex gap-2 overflow-x-auto pb-1">
                <button
                  type="button"
                  onClick={() => setSelectedCat('all')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer border ${
                    selectedCat === 'all'
                      ? 'bg-[#2A2723] text-[#F7B733] border-[#F7B733]'
                      : 'border-[#F7B733]/14 text-[#A89F92]'
                  }`}
                >
                  Tout
                </button>
                {categories.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedCat(c.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer border ${
                      selectedCat === c.id
                        ? 'bg-[#2A2723] text-[#F7B733] border-[#F7B733]'
                        : 'border-[#F7B733]/14 text-[#A89F92]'
                    }`}
                  >
                    {c.name}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {menuItems
                  .filter((i) => i.isAvailable && (selectedCat === 'all' || i.categoryId === selectedCat))
                  .map((item) => {
                    const q = draftItems[item.id] || 0;
                    const priceConfirmed = item.priceMinor > 0;
                    return (
                      <div
                        key={item.id}
                        className={`flex items-center justify-between gap-2 p-3 rounded-xl border border-[#F7B733]/14 ${
                          priceConfirmed ? '' : 'opacity-60'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-medium truncate">{item.name}</div>
                          <div className="text-xs font-mono-tabular text-[#A89F92]">
                            {formatMoneyOrPending(item.priceMinor, restaurant.currency)}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={!priceConfirmed}
                            onClick={() => {
                              idemRef.current = null;
                              setDraftItems((prev) => ({ ...prev, [item.id]: Math.max(0, q - 1) }));
                            }}
                            className="h-9 w-9 rounded-lg border border-[#F7B733]/14 flex items-center justify-center cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="font-mono-tabular text-sm font-semibold w-5 text-center">{q}</span>
                          <button
                            type="button"
                            disabled={!priceConfirmed}
                            title={priceConfirmed ? 'Ajouter' : 'Prix à confirmer par la direction'}
                            onClick={() => {
                              idemRef.current = null;
                              setDraftItems((prev) => ({ ...prev, [item.id]: q + 1 }));
                            }}
                            className="h-9 w-9 rounded-lg text-[#121110] flex items-center justify-center cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                            style={{ backgroundColor: accent }}
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
              </div>

              <input
                type="text"
                placeholder="Note cuisine (allergies, cuisson, sans piment…)"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#F7B733]/20 bg-[#121110] text-[#EFEAE2] text-sm focus:outline-none focus:border-[#F59B0A]"
              />

              {modalError && (
                <div
                  role="alert"
                  className="text-xs text-[#FECACA] bg-[#331819] border border-[#991B1B] rounded-xl p-2.5"
                >
                  {modalError}
                </div>
              )}
            </div>

            <div className="p-4 border-t border-[#F7B733]/14 bg-[#121110] flex items-center justify-between gap-4">
              <div>
                <div className="text-xs text-[#A89F92]">Total indicatif</div>
                <div className="font-mono-tabular font-bold text-lg text-[#F7B733]">
                  {formatMoney(draftTotal, restaurant.currency)}
                  {draftTotalFc && (
                    <span className="text-xs font-normal text-[#A89F92] ml-2">
                      ({draftTotalFc})
                    </span>
                  )}
                </div>
              </div>
              <button
                type="button"
                disabled={draftLines.length === 0 || submittingNew}
                onClick={handleCreateManualOrder}
                className="min-h-[46px] px-5 rounded-xl text-[#121110] text-sm font-semibold disabled:opacity-50 cursor-pointer"
                style={{ backgroundColor: accent }}
              >
                {submittingNew ? 'Envoi…' : 'Envoyer en cuisine'}
              </button>
            </div>
          </div>
        </div>
      )}

      {viewingVoucherResv && (
        <ReservationVoucherModal
          reservation={viewingVoucherResv}
          restaurant={restaurant}
          lang="fr"
          autoPrint={voucherAutoPrint}
          onClose={() => {
            setViewingVoucherResv(null);
            setVoucherAutoPrint(false);
          }}
        />
      )}
    </div>
  );
}

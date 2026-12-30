'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarClock,
  Check,
  ClipboardPlus,
  Clock,
  MapPin,
  Minus,
  Phone,
  Plus,
  Search,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import type {
  DiningTable,
  FulfillmentType,
  MenuCategory,
  MenuItem,
  Order,
  PaymentMethod,
  ReservationRequest,
  RestaurantConfig,
} from '@/lib/types';
import {
  formatMoney,
  formatMoneyOrPending,
  formatOrderDestination,
  formatTimeShort,
  STATUS_LABELS,
} from '@/lib/types';
import { useAuth } from '@/components/AuthContext';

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
  const { authFetch } = useAuth();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [pageError, setPageError] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [refusingOrder, setRefusingOrder] = useState<Order | null>(null);
  const [refusalReason, setRefusalReason] = useState('');

  // Onglet principal : commandes en salle ou réservations partagées avec le gérant
  const [viewTab, setViewTab] = useState<'commandes' | 'reservations'>('commandes');
  const [fulfillmentFilter, setFulfillmentFilter] = useState<'all' | FulfillmentType>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [reservations, setReservations] = useState<ReservationRequest[]>([]);

  // Prise de commande manuelle serveur (client sans smartphone)
  const [newOrderOpen, setNewOrderOpen] = useState(false);
  const [fulfillment, setFulfillment] = useState<FulfillmentType>('sur_place');
  const [tableCode, setTableCode] = useState(tables[0]?.code || 'T01');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('especes');
  const [notes, setNotes] = useState('');
  const [draftItems, setDraftItems] = useState<Record<string, number>>({});
  const [selectedCat, setSelectedCat] = useState('all');
  const [submittingNew, setSubmittingNew] = useState(false);
  const idemRef = useRef<string | null>(null);

  const accent = restaurant.accentColor || '#F59B0A';
  const rateFc = restaurant.usdRateFc || 0;

  const loadReservations = useCallback(async () => {
    try {
      const res = await authFetch('/api/staff/reservations', { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        setReservations(json.reservations || []);
      }
    } catch {
      // Hors ligne
    }
  }, [authFetch]);

  useEffect(() => {
    let active = true;
    const fetchResv = () => {
      authFetch('/api/staff/reservations', { cache: 'no-store' })
        .then((res) => (res.ok ? res.json() : null))
        .then((json) => {
          if (active && json) setReservations(json.reservations || []);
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
  }, [authFetch, liveRefreshKey]);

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

  const updateReservation = async (id: string, status: 'confirmee' | 'annulee') => {
    setBusyId(id);
    setPageError(null);
    try {
      const res = await authFetch('/api/staff/reservations', {
        method: 'PATCH',
        body: JSON.stringify({ id, status }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Action impossible sur la réservation.');
      await loadReservations();
    } catch (err) {
      setPageError(err instanceof Error ? err.message : 'Erreur réseau.');
    } finally {
      setBusyId(null);
    }
  };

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
          paymentMethod,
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
    if (order.fulfillment === 'sur_place' || (!order.customerPhone && !order.deliveryAddress)) {
      return null;
    }
    return (
      <div className="bg-[#121110] border border-[#F7B733]/10 rounded-xl p-2.5 space-y-1 text-xs text-[#C9C2B6]">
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
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* En-tête service en salle */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-[#F7B733]">
            Service en salle
          </h1>
          <p className="text-sm text-[#A89F92] mt-0.5">
            Relié en direct au site client, aux réservations, à la cuisine et à la caisse.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            idemRef.current = null;
            setModalError(null);
            setTableCode(tables[0]?.code || 'T01');
            setNewOrderOpen(true);
          }}
          className="min-h-[44px] px-4 rounded-xl text-[#121110] text-sm font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
          style={{ backgroundColor: accent }}
        >
          <ClipboardPlus className="w-4 h-4" />
          Nouvelle commande
        </button>
      </div>

      {/* Résumé temps réel */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-[#1A1917] border border-[#F59B0A]/30 rounded-2xl p-4 space-y-1">
          <div className="text-xs text-[#A89F92]">À valider (clients)</div>
          <div className="font-mono-tabular font-bold text-2xl text-[#F7B733]">
            {counts.pending}
          </div>
          <div className="text-xs text-[#A89F92]">Avant envoi en cuisine</div>
        </div>

        <div className="bg-[#1A1917] border border-[#F7B733]/14 rounded-2xl p-4 space-y-1">
          <div className="text-xs text-[#A89F92]">Prêtes à servir</div>
          <div className="font-mono-tabular font-bold text-2xl text-[#86EFAC]">
            {counts.ready}
          </div>
          <div className="text-xs text-[#A89F92]">Sorties de cuisine</div>
        </div>

        <div className="bg-[#1A1917] border border-[#F7B733]/14 rounded-2xl p-4 space-y-1">
          <div className="text-xs text-[#A89F92]">En cuisine</div>
          <div className="font-mono-tabular font-bold text-2xl text-[#EFEAE2]">
            {counts.inKitchen}
          </div>
          <div className="text-xs text-[#A89F92]">En cours de préparation</div>
        </div>

        <button
          type="button"
          onClick={() => setViewTab('reservations')}
          className="text-left bg-[#1A1917] border border-[#F7B733]/14 hover:border-[#F7B733]/40 rounded-2xl p-4 space-y-1 cursor-pointer transition-colors"
        >
          <div className="text-xs text-[#A89F92]">Réservations</div>
          <div className="font-mono-tabular font-bold text-2xl text-[#F7B733]">
            {counts.confirmedRes}
          </div>
          <div className="text-xs text-[#A89F92]">
            confirmée(s) · {counts.pendingRes} en attente
          </div>
        </button>
      </div>

      {/* Onglets Commandes / Réservations + filtres */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-[#1A1917] border border-[#F7B733]/12 rounded-xl w-fit">
          <button
            type="button"
            onClick={() => setViewTab('commandes')}
            className={`min-h-[40px] px-4 rounded-lg text-sm font-medium cursor-pointer whitespace-nowrap ${
              viewTab === 'commandes'
                ? 'bg-[#2A2723] text-[#F7B733] shadow-sm'
                : 'text-[#A89F92] hover:text-[#EFEAE2]'
            }`}
          >
            Commandes ({counts.pending + counts.ready + counts.inKitchen + counts.served})
          </button>
          <button
            type="button"
            onClick={() => setViewTab('reservations')}
            className={`min-h-[40px] px-4 rounded-lg text-sm font-medium cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
              viewTab === 'reservations'
                ? 'bg-[#2A2723] text-[#F7B733] shadow-sm'
                : 'text-[#A89F92] hover:text-[#EFEAE2]'
            }`}
          >
            <CalendarClock className="w-4 h-4" />
            Réservations{counts.pendingRes > 0 ? ` (${counts.pendingRes})` : ''}
          </button>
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
                      <span>{order.paymentMethod === 'mobile_money' ? 'Mobile Money' : 'Espèces'}</span>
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

                    {order.readyByName && (
                      <div className="text-[11px] text-[#8E877B]">
                        Préparée par {order.readyByName}
                      </div>
                    )}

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
                      <div className="text-[11px] text-[#8E877B] border-t border-[#F7B733]/8 pt-1.5">
                        Validée par {order.validatedByName}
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
        </div>
      ) : (
        /* Onglet Réservations (relié au site public et au gérant) */
        <div className="bg-[#1A1917] border border-[#F7B733]/14 rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display font-semibold text-lg text-[#F7B733]">
                Réservations ({reservations.length})
              </h2>
              <p className="text-xs text-[#A89F92] mt-0.5">
                Synchronisées en direct avec le site public et l’espace gérant.
              </p>
            </div>
          </div>
          {sortedReservations.length === 0 ? (
            <p className="text-sm text-[#A89F92]">Aucune réservation enregistrée pour le moment.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="border-b border-[#F7B733]/14 text-xs text-[#A89F92]">
                  <tr>
                    <th className="py-2.5 pr-4 font-medium">Réf.</th>
                    <th className="py-2.5 pr-4 font-medium">Client</th>
                    <th className="py-2.5 pr-4 font-medium">Date & heure</th>
                    <th className="py-2.5 pr-4 font-medium">Pers. / Espace</th>
                    <th className="py-2.5 pr-4 font-medium">Statut</th>
                    <th className="py-2.5 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F7B733]/10">
                  {sortedReservations.map((r) => (
                    <tr
                      key={r.id}
                      className={r.status === 'en_attente' ? 'bg-[#2A241A]/35' : undefined}
                    >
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
                      </td>
                      <td className="py-3 pr-4 font-mono-tabular text-xs">
                        {r.date} à {r.time}
                      </td>
                      <td className="py-3 pr-4 text-xs">
                        {r.partySize} pers. · {r.zone}
                      </td>
                      <td className="py-3 pr-4 text-xs">
                        <span
                          className={`inline-block px-2.5 py-1 rounded-full border ${
                            r.status === 'confirmee'
                              ? 'bg-[#182920] border-[#2F7D57] text-[#86EFAC]'
                              : r.status === 'annulee'
                              ? 'bg-[#331819] border-[#991B1B] text-[#FCA5A5]'
                              : 'bg-[#2A241A] border-[#F59B0A]/50 text-[#F7B733]'
                          }`}
                        >
                          {r.status === 'confirmee'
                            ? 'Confirmée'
                            : r.status === 'annulee'
                            ? 'Refusée'
                            : 'En attente'}
                        </span>
                      </td>
                      <td className="py-3 text-right whitespace-nowrap">
                        <div className="inline-flex gap-2">
                          {r.status !== 'confirmee' && (
                            <button
                              type="button"
                              disabled={busyId === r.id}
                              onClick={() => updateReservation(r.id, 'confirmee')}
                              className="min-h-[34px] px-3 rounded-lg text-xs font-semibold text-[#121110] cursor-pointer disabled:opacity-50"
                              style={{ backgroundColor: accent }}
                            >
                              Confirmer
                            </button>
                          )}
                          {r.status !== 'annulee' && (
                            <button
                              type="button"
                              disabled={busyId === r.id}
                              onClick={() => updateReservation(r.id, 'annulee')}
                              className="min-h-[34px] px-3 rounded-lg text-xs border border-[#991B1B]/70 text-[#FCA5A5] cursor-pointer disabled:opacity-50"
                            >
                              Refuser
                            </button>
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
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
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

                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                  className="min-h-[44px] px-3 rounded-xl border border-[#F7B733]/20 bg-[#121110] text-[#EFEAE2] text-sm focus:outline-none focus:border-[#F59B0A]"
                >
                  <option value="especes">Espèces</option>
                  <option value="mobile_money">Mobile Money</option>
                </select>
              </div>

              {fulfillment !== 'sur_place' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="tel"
                    placeholder="Téléphone du client *"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-[#F7B733]/20 bg-[#121110] text-[#EFEAE2] text-sm focus:outline-none focus:border-[#F59B0A]"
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
    </div>
  );
}

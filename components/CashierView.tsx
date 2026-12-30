'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  Ban,
  Calculator,
  MapPin,
  Phone,
  Printer,
  Search,
  Smartphone,
  X,
} from 'lucide-react';
import type {
  DailyClosing,
  FulfillmentType,
  MobileMoneyProvider,
  Order,
  PaymentMethod,
  RestaurantConfig,
} from '@/lib/types';
import {
  formatDateTimeFr,
  formatMinorInput,
  formatMoney,
  formatOrderDestination,
  MOBILE_MONEY_LABELS,
  parseMoneyInput,
  STATUS_LABELS,
} from '@/lib/types';
import { useAuth } from '@/components/AuthContext';
import { ReceiptModal } from '@/components/ReceiptModal';

interface CashierViewProps {
  restaurant: RestaurantConfig;
  orders: Order[];
  closings: DailyClosing[];
  onRefresh: () => Promise<void>;
}

const FULFILLMENT_LABELS: Record<'all' | FulfillmentType, string> = {
  all: 'Toutes',
  sur_place: 'Sur place',
  a_emporter: 'À emporter',
  livraison: 'Livraison',
};

const PAYABLE_PRIORITY: Record<string, number> = {
  servie: 0,
  prete: 1,
  validee_cuisine: 2,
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

export function CashierView({
  restaurant,
  orders,
  closings,
  onRefresh,
}: CashierViewProps) {
  const { authFetch } = useAuth();
  const [payingOrder, setPayingOrder] = useState<Order | null>(null);
  const [method, setMethod] = useState<PaymentMethod>('especes');
  const [tenderedRaw, setTenderedRaw] = useState('');
  const [mobileProvider, setMobileProvider] = useState<MobileMoneyProvider>('mpesa');
  const [mobileReference, setMobileReference] = useState('');
  const [busy, setBusy] = useState(false);
  const [pageError, setPageError] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);

  const [receiptOrder, setReceiptOrder] = useState<Order | null>(null);
  const [cancellingOrder, setCancellingOrder] = useState<Order | null>(null);
  const [cancelReason, setCancelReason] = useState('');

  const [closingOpen, setClosingOpen] = useState(false);
  const [cashDeclaredRaw, setCashDeclaredRaw] = useState('');
  const [closingNotes, setClosingNotes] = useState('');

  const [tab, setTab] = useState<'encaisser' | 'historique'>('encaisser');
  const [fulfillmentFilter, setFulfillmentFilter] = useState<'all' | FulfillmentType>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const accent = restaurant.accentColor || '#F59B0A';
  const rateFc = restaurant.usdRateFc || 0;

  const toPayOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders
      .filter((o) => ['validee_cuisine', 'prete', 'servie'].includes(o.status))
      .filter((o) => fulfillmentFilter === 'all' || o.fulfillment === fulfillmentFilter)
      .filter((o) => {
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
      })
      .sort((a, b) => {
        const pa = PAYABLE_PRIORITY[a.status] ?? 9;
        const pb = PAYABLE_PRIORITY[b.status] ?? 9;
        if (pa !== pb) return pa - pb;
        return a.createdAt.localeCompare(b.createdAt);
      });
  }, [orders, fulfillmentFilter, searchQuery]);

  const historyOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders
      .filter((o) => ['payee', 'annulee', 'refusee'].includes(o.status))
      .filter((o) => fulfillmentFilter === 'all' || o.fulfillment === fulfillmentFilter)
      .filter((o) => {
        if (!q) return true;
        return [
          o.orderCode,
          o.receiptNumber || '',
          o.tableLabel || '',
          o.customerName || '',
          o.customerPhone || '',
          o.payment?.mobileReference || '',
        ]
          .join(' ')
          .toLowerCase()
          .includes(q);
      })
      .sort((a, b) => {
        const ta = a.paidAt || a.cancellation?.createdAt || a.refusedAt || a.createdAt;
        const tb = b.paidAt || b.cancellation?.createdAt || b.refusedAt || b.createdAt;
        return tb.localeCompare(ta);
      });
  }, [orders, fulfillmentFilter, searchQuery]);

  const pipelineCounts = useMemo(() => {
    const allToPay = orders.filter((o) =>
      ['validee_cuisine', 'prete', 'servie'].includes(o.status)
    );
    const pendingTotal = allToPay.reduce((sum, o) => sum + o.totalMinor, 0);
    return {
      inKitchen: orders.filter((o) => o.status === 'validee_cuisine').length,
      readyOrServed: orders.filter((o) => o.status === 'prete' || o.status === 'servie').length,
      payableCount: allToPay.length,
      pendingTotal,
      historyCount: orders.filter((o) => ['payee', 'annulee', 'refusee'].includes(o.status)).length,
    };
  }, [orders]);

  // Totaux de la journée en cours (alignés avec buildManagerReport & createDailyClosing)
  const todayStats = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const paidToday = orders.filter(
      (o) => o.status === 'payee' && o.paidAt && o.paidAt.slice(0, 10) === today
    );
    const cancelledToday = orders.filter(
      (o) =>
        o.status === 'annulee' &&
        o.cancellation &&
        o.cancellation.createdAt.slice(0, 10) === today
    );
    let cash = 0;
    const mobileByProvider: Record<MobileMoneyProvider, number> = {
      mpesa: 0,
      airtel_money: 0,
      orange_money: 0,
      afrimoney: 0,
    };
    for (const o of paidToday) {
      if (o.payment?.method === 'especes') cash += o.payment.amountDueMinor;
      if (o.payment?.method === 'mobile_money' && o.payment.mobileProvider) {
        mobileByProvider[o.payment.mobileProvider] += o.payment.amountDueMinor;
      }
    }
    const mobile = Object.values(mobileByProvider).reduce((a, b) => a + b, 0);
    return {
      count: paidToday.length,
      cancelledCount: cancelledToday.length,
      cash,
      mobile,
      mobileByProvider,
      total: cash + mobile,
    };
  }, [orders]);

  const openPayModal = (order: Order) => {
    setPayingOrder(order);
    setMethod(order.paymentMethod);
    setTenderedRaw(formatMinorInput(order.totalMinor, order.currency));
    setMobileProvider('mpesa');
    setMobileReference('');
    setModalError(null);
    setPageError(null);
  };

  const openCancelModal = (order: Order) => {
    setCancellingOrder(order);
    setCancelReason('');
    setModalError(null);
    setPageError(null);
  };

  const openClosingModal = () => {
    setCashDeclaredRaw(formatMinorInput(todayStats.cash, restaurant.currency));
    setClosingNotes('');
    setModalError(null);
    setPageError(null);
    setClosingOpen(true);
  };

  const tenderedMinor = payingOrder ? parseMoneyInput(tenderedRaw, payingOrder.currency) : NaN;
  const changeDueMinor =
    payingOrder && Number.isFinite(tenderedMinor) ? tenderedMinor - payingOrder.totalMinor : null;

  const closingDeclaredMinor = parseMoneyInput(cashDeclaredRaw, restaurant.currency);
  const closingVarianceMinor = Number.isFinite(closingDeclaredMinor)
    ? closingDeclaredMinor - todayStats.cash
    : null;

  const quickBills =
    payingOrder?.currency === 'USD'
      ? Array.from(new Set([payingOrder.totalMinor, 2000, 5000, 10000])).sort((a, b) => a - b).slice(0, 4)
      : [20000, 50000, 100000, 150000];

  const handleConfirmPay = async () => {
    if (!payingOrder || busy) return;
    setModalError(null);
    setBusy(true);
    try {
      const payload =
        method === 'especes'
          ? { method, amountTenderedMinor: tenderedMinor }
          : { method, mobileProvider, mobileReference: mobileReference.trim() };

      const res = await authFetch(`/api/staff/orders/${payingOrder.id}/pay`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Paiement refusé.');

      const paid = json.order as Order;
      setPayingOrder(null);
      setReceiptOrder(paid);
      await onRefresh();
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Erreur réseau.');
    } finally {
      setBusy(false);
    }
  };

  const handleCancelOrder = async () => {
    if (!cancellingOrder || busy) return;
    setModalError(null);
    setBusy(true);
    try {
      const res = await authFetch(`/api/staff/orders/${cancellingOrder.id}/cancel`, {
        method: 'POST',
        body: JSON.stringify({ reason: cancelReason }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Annulation impossible.');
      setCancellingOrder(null);
      setCancelReason('');
      await onRefresh();
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Erreur réseau.');
    } finally {
      setBusy(false);
    }
  };

  const handleClosing = async () => {
    if (!Number.isFinite(closingDeclaredMinor)) {
      setModalError('Veuillez saisir un montant de caisse valide.');
      return;
    }
    setBusy(true);
    setModalError(null);
    try {
      const res = await authFetch('/api/staff/closing', {
        method: 'POST',
        body: JSON.stringify({
          cashDeclaredMinor: closingDeclaredMinor,
          notes: closingNotes,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Clôture impossible.');
      setClosingOpen(false);
      setCashDeclaredRaw('');
      setClosingNotes('');
      await onRefresh();
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Erreur réseau.');
    } finally {
      setBusy(false);
    }
  };

  const totalFc = formatFcEquivalent(todayStats.total, restaurant.currency, rateFc);
  const cashFc = formatFcEquivalent(todayStats.cash, restaurant.currency, rateFc);
  const pendingFc = formatFcEquivalent(pipelineCounts.pendingTotal, restaurant.currency, rateFc);

  return (
    <div className="space-y-6">
      {/* En-tête caisse */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.08] pb-5">
        <div>
          <p className="text-[10px] uppercase tracking-[0.26em] text-[#F59B0A] mb-1">
            Encaissement & clôture
          </p>
          <h1 className="font-display font-medium text-3xl text-[#F4EFE6]">Caisse & reçus</h1>
          <p className="text-sm text-[#ABA295] mt-1">
            Reliée en direct aux commandes clients, au service, à la cuisine et aux rapports gérant
            {restaurant.currency === 'USD' && rateFc > 0
              ? ` · Taux : 1 $ = ${rateFc.toLocaleString('fr-FR')} FC`
              : ''}
          </p>
        </div>
        <button
          type="button"
          onClick={openClosingModal}
          className="btn-gold min-h-[44px] px-5 text-[11px] uppercase tracking-[0.16em] font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
        >
          <Calculator className="w-4 h-4" />
          Clôturer la journée
        </button>
      </div>

      {/* Résumé temps réel de la journée */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-white/[0.08] bg-[#151412] divide-y lg:divide-y-0 lg:divide-x divide-white/[0.08]">
        <div className="p-5 space-y-1">
          <div className="text-[11px] uppercase tracking-[0.14em] text-[#ABA295]">Encaissé aujourd’hui</div>
          <div className="font-mono-tabular font-semibold text-2xl text-[#F59B0A]">
            {formatMoney(todayStats.total, restaurant.currency)}
          </div>
          <div className="text-xs text-[#7E766B]">
            {todayStats.count} payée{todayStats.count > 1 ? 's' : ''}
            {totalFc ? ` · ${totalFc}` : ''}
          </div>
        </div>

        <div className="p-5 space-y-1 border-l border-white/[0.08] lg:border-l-0">
          <div className="text-[11px] uppercase tracking-[0.14em] text-[#ABA295]">Espèces en caisse</div>
          <div className="font-mono-tabular font-semibold text-2xl text-[#F4EFE6]">
            {formatMoney(todayStats.cash, restaurant.currency)}
          </div>
          <div className="text-xs text-[#7E766B]">
            {cashFc || 'Tiroir espèces du jour'}
          </div>
        </div>

        <div className="p-5 space-y-1">
          <div className="text-[11px] uppercase tracking-[0.14em] text-[#ABA295]">Mobile Money vérifié</div>
          <div className="font-mono-tabular font-semibold text-2xl text-[#F4EFE6]">
            {formatMoney(todayStats.mobile, restaurant.currency)}
          </div>
          <div className="text-xs text-[#7E766B] truncate">
            {todayStats.mobile > 0
              ? (Object.entries(MOBILE_MONEY_LABELS) as [MobileMoneyProvider, string][])
                  .filter(([k]) => todayStats.mobileByProvider[k] > 0)
                  .map(([k, label]) => `${label}: ${formatMoney(todayStats.mobileByProvider[k], restaurant.currency)}`)
                  .join(' · ')
              : 'M-Pesa · Airtel · Orange · Afrimoney'}
          </div>
        </div>

        <div className="p-5 space-y-1 border-l border-white/[0.08] lg:border-l-0">
          <div className="text-[11px] uppercase tracking-[0.14em] text-[#ABA295]">Reste à encaisser</div>
          <div className="font-mono-tabular font-semibold text-2xl text-[#F59B0A]">
            {formatMoney(pipelineCounts.pendingTotal, restaurant.currency)}
          </div>
          <div className="text-xs text-[#7E766B]">
            {pipelineCounts.readyOrServed} prête(s)/servie(s) · {pipelineCounts.inKitchen} cuisine
            {pendingFc ? ` · ${pendingFc}` : ''}
          </div>
        </div>
      </div>

      {/* Onglets + filtres + recherche */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-white/[0.08] pb-3">
        <div className="flex items-center gap-6">
          <button
            type="button"
            onClick={() => setTab('encaisser')}
            className={`pb-2.5 text-[11px] uppercase tracking-[0.16em] border-b-2 -mb-[13px] cursor-pointer whitespace-nowrap transition-colors ${
              tab === 'encaisser'
                ? 'border-[#F59B0A] text-[#F4EFE6] font-semibold'
                : 'border-transparent text-[#ABA295] hover:text-[#F4EFE6]'
            }`}
          >
            À encaisser ({pipelineCounts.payableCount})
          </button>
          <button
            type="button"
            onClick={() => setTab('historique')}
            className={`pb-2.5 text-[11px] uppercase tracking-[0.16em] border-b-2 -mb-[13px] cursor-pointer whitespace-nowrap transition-colors ${
              tab === 'historique'
                ? 'border-[#F59B0A] text-[#F4EFE6] font-semibold'
                : 'border-transparent text-[#ABA295] hover:text-[#F4EFE6]'
            }`}
          >
            Historique ({pipelineCounts.historyCount})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-4 overflow-x-auto max-w-full">
            {(['all', 'sur_place', 'a_emporter', 'livraison'] as const).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setFulfillmentFilter(key)}
                className={`text-[11px] uppercase tracking-[0.12em] whitespace-nowrap cursor-pointer transition-colors ${
                  fulfillmentFilter === key
                    ? 'text-[#F59B0A] font-semibold'
                    : 'text-[#ABA295] hover:text-[#F4EFE6]'
                }`}
              >
                {FULFILLMENT_LABELS[key]}
              </button>
            ))}
          </div>

          <div className="relative flex-1 sm:flex-none sm:w-56">
            <Search className="w-3.5 h-3.5 text-[#ABA295] absolute left-0 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Code, table, client, tél…"
              className="w-full h-9 pl-6 pr-2 bg-transparent border-b border-white/20 text-xs text-[#F4EFE6] placeholder:text-[#7E766B] focus:outline-none focus:border-[#F59B0A]"
            />
          </div>
        </div>
      </div>

      {pageError && (
        <div role="alert" className="bg-[#331819] border border-[#991B1B] text-[#FECACA] rounded-xl p-3.5 text-sm">
          {pageError}
        </div>
      )}

      {tab === 'encaisser' ? (
        toPayOrders.length === 0 ? (
          <div className="bg-[#1A1917] border border-[#F7B733]/14 rounded-2xl p-10 text-center text-sm text-[#A89F92]">
            {pipelineCounts.payableCount === 0
              ? 'Toutes les commandes validées ont été encaissées.'
              : 'Aucune commande ne correspond à ce filtre.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {toPayOrders.map((order) => {
              const fcEq = formatFcEquivalent(order.totalMinor, order.currency, rateFc);
              const isPriority = order.status === 'prete' || order.status === 'servie';
              const hasUnpriced = order.totalMinor <= 0 || order.items.some((it) => it.unitPriceMinor <= 0);
              return (
                <article
                  key={order.id}
                  className={`bg-[#1A1917] rounded-2xl p-4 flex flex-col justify-between gap-4 border ${
                    isPriority ? 'border-[#F59B0A]/45' : 'border-[#F7B733]/14'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono-tabular font-bold text-sm text-[#F7B733]">
                            {order.orderCode}
                          </span>
                          <span
                            className={`text-[11px] px-2 py-0.5 rounded-full font-medium border ${
                              order.status === 'servie'
                                ? 'bg-[#182920] border-[#2F7D57] text-[#86EFAC]'
                                : order.status === 'prete'
                                ? 'bg-[#2A241A] border-[#F59B0A]/60 text-[#F7B733]'
                                : 'bg-[#22201D] border-white/15 text-[#C9C2B6]'
                            }`}
                          >
                            {STATUS_LABELS[order.status]}
                          </span>
                        </div>
                        <div className="text-xs text-[#EFEAE2] font-medium">
                          {formatOrderDestination(order)}
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="font-mono-tabular font-bold text-base text-[#F7B733]">
                          {formatMoney(order.totalMinor, order.currency)}
                        </div>
                        {fcEq && (
                          <div className="text-[11px] font-mono-tabular text-[#A89F92]">
                            {fcEq}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Coordonnées client pour à emporter / livraison */}
                    {order.fulfillment !== 'sur_place' && (order.customerPhone || order.deliveryAddress) && (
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
                    )}

                    {/* Articles */}
                    <ul className="space-y-1 text-xs text-[#A89F92] border-t border-[#F7B733]/10 pt-2.5">
                      {order.items.map((item) => (
                        <li key={item.id} className="space-y-0.5">
                          <div className="flex justify-between gap-2">
                            <span className="text-[#EFEAE2]/90">
                              {item.quantity}× {item.name}
                            </span>
                            <span className="font-mono-tabular shrink-0">
                              {item.unitPriceMinor > 0
                                ? formatMoney(item.lineTotalMinor, order.currency)
                                : 'À confirmer'}
                            </span>
                          </div>
                          {item.note && (
                            <div className="text-[11px] text-[#C9C2B6] pl-3">« {item.note} »</div>
                          )}
                        </li>
                      ))}
                    </ul>

                    {order.notes && (
                      <div className="text-xs text-[#C9C2B6] bg-[#121110] rounded-lg px-2.5 py-1.5">
                        Note : {order.notes}
                      </div>
                    )}

                    {hasUnpriced && (
                      <div className="flex items-start gap-1.5 text-[11px] text-[#F7B733] bg-[#2A241A] border border-[#F59B0A]/40 rounded-lg px-2.5 py-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span>Un ou plusieurs articles ont un prix à confirmer (0).</span>
                      </div>
                    )}

                    {/* Liaison / traçabilité équipe */}
                    <div className="text-[11px] text-[#8E877B] flex flex-wrap gap-x-3 gap-y-0.5 pt-1 border-t border-[#F7B733]/8">
                      <span>{order.source === 'client_qr' ? 'Site client' : 'Prise serveur'}</span>
                      {order.validatedByName && <span>Validée : {order.validatedByName}</span>}
                      {order.readyByName && <span>Cuisine : {order.readyByName}</span>}
                      {order.servedByName && <span>Service : {order.servedByName}</span>}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openPayModal(order)}
                      className="flex-1 min-h-[44px] px-4 rounded-xl text-[#121110] text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                      style={{ backgroundColor: accent }}
                    >
                      {order.paymentMethod === 'mobile_money' ? (
                        <Smartphone className="w-4 h-4" />
                      ) : (
                        <Banknote className="w-4 h-4" />
                      )}
                      Encaisser
                    </button>
                    <button
                      type="button"
                      onClick={() => openCancelModal(order)}
                      aria-label={`Annuler ${order.orderCode}`}
                      title="Annuler avec motif"
                      className="min-h-[44px] min-w-[44px] rounded-xl border border-[#991B1B]/60 text-[#FCA5A5] hover:bg-[#331819] flex items-center justify-center cursor-pointer"
                    >
                      <Ban className="w-4 h-4" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )
      ) : (
        <div className="bg-[#1A1917] border border-[#F7B733]/14 rounded-2xl overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="border-b border-[#F7B733]/14 text-xs text-[#A89F92]">
              <tr>
                <th className="py-3 px-4 font-medium">Commande / Reçu</th>
                <th className="py-3 px-4 font-medium">Client / Table</th>
                <th className="py-3 px-4 font-medium">Paiement / Statut</th>
                <th className="py-3 px-4 font-medium text-right">Montant</th>
                <th className="py-3 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F7B733]/10">
              {historyOrders.map((order) => (
                <tr key={order.id} className="hover:bg-[#121110]">
                  <td className="py-3 px-4">
                    <div className="font-mono-tabular font-semibold text-[#F7B733]">
                      {order.orderCode}
                    </div>
                    <div className="text-xs text-[#A89F92] font-mono-tabular">
                      {order.receiptNumber || '—'} · {formatDateTimeFr(order.paidAt || order.createdAt)}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-xs text-[#C9C2B6]">
                    <div>{formatOrderDestination(order)}</div>
                    {order.fulfillment !== 'sur_place' && order.customerPhone && (
                      <div className="font-mono-tabular text-[#A89F92] mt-0.5">{order.customerPhone}</div>
                    )}
                  </td>
                  <td className="py-3 px-4 text-xs">
                    {order.status === 'annulee' ? (
                      <span className="text-[#FCA5A5] font-medium">
                        Annulée · {order.cancellation?.reason} ({order.cancellation?.authorName})
                      </span>
                    ) : order.status === 'refusee' ? (
                      <span className="text-[#FCA5A5]">
                        Refusée · {order.refusalReason || '—'} ({order.refusedByName || 'Serveur'})
                      </span>
                    ) : order.payment?.method === 'mobile_money' ? (
                      <div className="space-y-0.5">
                        <div>
                          {order.payment.mobileProvider
                            ? MOBILE_MONEY_LABELS[order.payment.mobileProvider]
                            : 'Mobile Money'}
                          {' · '}
                          <span className="font-mono-tabular">{order.payment.mobileReference}</span>
                        </div>
                        <div className="text-[11px] text-[#A89F92]">
                          Par {order.payment.cashierName}
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-0.5">
                        <div>Espèces</div>
                        {order.payment?.cashierName && (
                          <div className="text-[11px] text-[#A89F92]">
                            Par {order.payment.cashierName}
                          </div>
                        )}
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="font-mono-tabular font-semibold">
                      {formatMoney(order.totalMinor, order.currency)}
                    </div>
                    {formatFcEquivalent(order.totalMinor, order.currency, rateFc) && (
                      <div className="text-[11px] font-mono-tabular text-[#A89F92]">
                        {formatFcEquivalent(order.totalMinor, order.currency, rateFc)}
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-2">
                      {order.status !== 'refusee' && (
                        <button
                          type="button"
                          onClick={() => setReceiptOrder(order)}
                          className="min-h-[36px] px-3 rounded-lg border border-[#F7B733]/14 text-xs font-medium inline-flex items-center gap-1.5 hover:bg-[#22201D] cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          Reçu
                        </button>
                      )}
                      {order.status === 'payee' && (
                        <button
                          type="button"
                          onClick={() => openCancelModal(order)}
                          className="min-h-[36px] px-3 rounded-lg border border-[#991B1B]/60 text-[#FCA5A5] text-xs font-medium inline-flex items-center gap-1.5 hover:bg-[#331819] cursor-pointer"
                        >
                          <Ban className="w-3.5 h-3.5" />
                          Annuler
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {historyOrders.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-sm text-[#A89F92]">
                    Aucune transaction enregistrée.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Historique récent des clôtures (partagé avec le gérant) */}
      {closings.length > 0 && (
        <section className="space-y-2.5 pt-2">
          <h2 className="font-display font-semibold text-base text-[#F7B733]">
            Dernières clôtures de journée
          </h2>
          <div className="bg-[#1A1917] border border-[#F7B733]/14 rounded-2xl overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="border-b border-[#F7B733]/14 text-[#A89F92]">
                <tr>
                  <th className="py-2.5 px-4 font-medium">Date</th>
                  <th className="py-2.5 px-4 font-medium">Caissier / Auteur</th>
                  <th className="py-2.5 px-4 font-medium text-right">Espèces attendues</th>
                  <th className="py-2.5 px-4 font-medium text-right">Espèces déclarées</th>
                  <th className="py-2.5 px-4 font-medium text-right">Écart</th>
                  <th className="py-2.5 px-4 font-medium text-right">Mobile Money</th>
                  <th className="py-2.5 px-4 font-medium text-right">Total net</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F7B733]/10">
                {closings.map((c) => (
                  <tr key={c.id}>
                    <td className="py-2.5 px-4 font-mono-tabular">{formatDateTimeFr(c.closedAt)}</td>
                    <td className="py-2.5 px-4">
                      <div>{c.closedByName}</div>
                      {c.notes && <div className="text-[11px] text-[#A89F92]">{c.notes}</div>}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono-tabular">
                      {formatMoney(c.cashExpectedMinor, c.currency)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono-tabular">
                      {formatMoney(c.cashDeclaredMinor, c.currency)}
                    </td>
                    <td
                      className={`py-2.5 px-4 text-right font-mono-tabular font-semibold ${
                        c.cashVarianceMinor === 0 ? 'text-[#86EFAC]' : 'text-[#FCA5A5]'
                      }`}
                    >
                      {formatMoney(c.cashVarianceMinor, c.currency)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono-tabular">
                      {formatMoney(c.mobileMoneyTotalMinor, c.currency)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono-tabular font-semibold text-[#F7B733]">
                      {formatMoney(c.totalNetMinor, c.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Modal Encaissement */}
      {payingOrder && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#1A1917] rounded-2xl border border-[#F7B733]/20 max-w-md w-full p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display font-bold text-lg text-[#F7B733]">
                  Encaisser {payingOrder.orderCode}
                </h3>
                <p className="text-xs text-[#A89F92] mt-0.5">
                  {formatOrderDestination(payingOrder)}
                  {payingOrder.customerPhone ? ` · ${payingOrder.customerPhone}` : ''}
                </p>
                <p className="text-xs text-[#C9C2B6] mt-1">
                  Total dû :{' '}
                  <strong className="font-mono-tabular text-[#F7B733]">
                    {formatMoney(payingOrder.totalMinor, payingOrder.currency)}
                  </strong>
                  {formatFcEquivalent(payingOrder.totalMinor, payingOrder.currency, rateFc) && (
                    <span className="text-[#A89F92] font-mono-tabular ml-1.5">
                      ({formatFcEquivalent(payingOrder.totalMinor, payingOrder.currency, rateFc)})
                    </span>
                  )}
                </p>
              </div>
              <button
                type="button"
                aria-label="Fermer"
                onClick={() => {
                  setPayingOrder(null);
                  setModalError(null);
                }}
                className="min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center hover:bg-[#22201D] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 p-1 bg-[#22201D] rounded-xl">
              <button
                type="button"
                onClick={() => {
                  setMethod('especes');
                  setModalError(null);
                }}
                className={`min-h-[42px] rounded-lg text-sm font-medium cursor-pointer ${
                  method === 'especes' ? 'bg-[#2A2723] text-[#F7B733] shadow-sm' : 'text-[#A89F92]'
                }`}
              >
                Espèces
              </button>
              <button
                type="button"
                onClick={() => {
                  setMethod('mobile_money');
                  setModalError(null);
                }}
                className={`min-h-[42px] rounded-lg text-sm font-medium cursor-pointer ${
                  method === 'mobile_money' ? 'bg-[#2A2723] text-[#F7B733] shadow-sm' : 'text-[#A89F92]'
                }`}
              >
                Mobile Money
              </button>
            </div>

            {method === 'especes' ? (
              <div className="space-y-3">
                <div className="space-y-1">
                  <label htmlFor="tendered-input" className="text-xs font-semibold text-[#F7B733]">
                    Montant remis ({payingOrder.currency})
                  </label>
                  <input
                    id="tendered-input"
                    type="text"
                    inputMode="decimal"
                    value={tenderedRaw}
                    onChange={(e) => setTenderedRaw(e.target.value)}
                    className="w-full min-h-[46px] px-3 rounded-xl border border-[#F7B733]/20 bg-[#121110] text-[#EFEAE2] font-mono-tabular text-lg font-bold focus:outline-none focus:border-[#F59B0A]"
                  />
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {quickBills.map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => setTenderedRaw(formatMinorInput(b, payingOrder.currency))}
                      className="min-h-[38px] rounded-lg border border-[#F7B733]/16 text-xs font-mono-tabular hover:bg-[#22201D] cursor-pointer"
                    >
                      {b === payingOrder.totalMinor
                        ? 'Exact'
                        : payingOrder.currency === 'USD'
                        ? `${b / 100} $`
                        : `${b / 1000}k`}
                    </button>
                  ))}
                </div>
                <div className="rounded-xl bg-[#121110] border border-[#F7B733]/14 p-3 flex items-center justify-between gap-2">
                  <span className="text-xs text-[#A89F92]">Monnaie à rendre</span>
                  <div className="text-right">
                    <div
                      className={`font-mono-tabular font-bold text-lg ${
                        changeDueMinor !== null && changeDueMinor >= 0
                          ? 'text-[#86EFAC]'
                          : 'text-[#FCA5A5]'
                      }`}
                    >
                      {changeDueMinor === null
                        ? '—'
                        : changeDueMinor >= 0
                        ? formatMoney(changeDueMinor, payingOrder.currency)
                        : 'Montant insuffisant'}
                    </div>
                    {changeDueMinor !== null &&
                      changeDueMinor > 0 &&
                      formatFcEquivalent(changeDueMinor, payingOrder.currency, rateFc) && (
                        <div className="text-[11px] font-mono-tabular text-[#A89F92]">
                          {formatFcEquivalent(changeDueMinor, payingOrder.currency, rateFc)}
                        </div>
                      )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-[#A89F92] leading-relaxed">
                  Vérifiez manuellement le SMS ou la notification de réception avant de valider. Aucun débit automatique n’est effectué.
                </p>
                <div className="space-y-1">
                  <label htmlFor="mm-provider" className="text-xs font-semibold text-[#F7B733]">
                    Opérateur
                  </label>
                  <select
                    id="mm-provider"
                    value={mobileProvider}
                    onChange={(e) => setMobileProvider(e.target.value as MobileMoneyProvider)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-[#F7B733]/20 bg-[#121110] text-[#EFEAE2] text-sm focus:outline-none focus:border-[#F59B0A]"
                  >
                    {Object.entries(MOBILE_MONEY_LABELS).map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label htmlFor="mm-ref" className="text-xs font-semibold text-[#F7B733]">
                    Référence de transaction obligatoire *
                  </label>
                  <input
                    id="mm-ref"
                    type="text"
                    value={mobileReference}
                    onChange={(e) => setMobileReference(e.target.value)}
                    placeholder="Ex. MP261229.1432.A9182"
                    className="w-full min-h-[44px] px-3 rounded-xl border border-[#F7B733]/20 bg-[#121110] text-[#EFEAE2] font-mono-tabular text-sm focus:outline-none focus:border-[#F59B0A]"
                  />
                </div>
              </div>
            )}

            {modalError && (
              <div
                role="alert"
                className="text-xs text-[#FECACA] bg-[#331819] border border-[#991B1B] rounded-xl p-2.5"
              >
                {modalError}
              </div>
            )}

            <button
              type="button"
              disabled={
                busy ||
                (method === 'especes' && (changeDueMinor === null || changeDueMinor < 0)) ||
                (method === 'mobile_money' && mobileReference.trim().length < 4)
              }
              onClick={handleConfirmPay}
              className="w-full min-h-[48px] rounded-xl text-[#121110] text-sm font-semibold disabled:opacity-50 cursor-pointer"
              style={{ backgroundColor: accent }}
            >
              {busy ? 'Validation…' : 'Confirmer l’encaissement & afficher le reçu'}
            </button>
          </div>
        </div>
      )}

      {/* Modal Annulation avec motif obligatoire (jamais de suppression) */}
      {cancellingOrder && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#1A1917] rounded-2xl border border-[#F7B733]/20 max-w-md w-full p-5 space-y-4">
            <h3 className="font-display font-bold text-lg text-[#F7B733]">
              Annuler {cancellingOrder.orderCode}
            </h3>
            <p className="text-xs text-[#A89F92] leading-relaxed">
              Une commande n’est jamais supprimée. Cette annulation sera enregistrée dans le journal d’audit du gérant avec votre nom et le motif ci-dessous.
            </p>
            <textarea
              rows={3}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Motif obligatoire (ex. Erreur de saisie, double commande, client parti…)"
              className="w-full px-3 py-2 rounded-xl border border-[#F7B733]/20 bg-[#121110] text-[#EFEAE2] text-sm focus:outline-none focus:border-[#F59B0A]"
            />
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
                  setCancellingOrder(null);
                  setModalError(null);
                }}
                className="flex-1 min-h-[44px] rounded-xl border border-[#F7B733]/18 bg-[#121110] text-[#EFEAE2] text-sm font-medium cursor-pointer"
              >
                Fermer
              </button>
              <button
                type="button"
                disabled={cancelReason.trim().length < 3 || busy}
                onClick={handleCancelOrder}
                className="flex-1 min-h-[44px] rounded-xl bg-[#991B1B] text-white text-sm font-semibold disabled:opacity-50 cursor-pointer"
              >
                Enregistrer l’annulation
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Clôture de journée */}
      {closingOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#1A1917] rounded-2xl border border-[#F7B733]/20 max-w-md w-full p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-lg text-[#F7B733]">
                Clôture de journée
              </h3>
              <button
                type="button"
                aria-label="Fermer"
                onClick={() => {
                  setClosingOpen(false);
                  setModalError(null);
                }}
                className="min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center hover:bg-[#22201D] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="bg-[#121110] border border-[#F7B733]/14 rounded-xl p-3.5 text-sm space-y-1.5">
              <div className="flex justify-between">
                <span className="text-[#A89F92]">Commandes payées</span>
                <span className="font-mono-tabular font-semibold">{todayStats.count}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#A89F92]">Commandes annulées</span>
                <span className="font-mono-tabular font-semibold">{todayStats.cancelledCount}</span>
              </div>
              <div className="flex justify-between border-t border-[#F7B733]/10 pt-1.5">
                <span className="text-[#A89F92]">Espèces attendues</span>
                <span className="font-mono-tabular font-semibold">
                  {formatMoney(todayStats.cash, restaurant.currency)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#A89F92]">Mobile Money vérifié</span>
                <span className="font-mono-tabular font-semibold">
                  {formatMoney(todayStats.mobile, restaurant.currency)}
                </span>
              </div>
              {(Object.entries(MOBILE_MONEY_LABELS) as [MobileMoneyProvider, string][]).map(
                ([key, label]) =>
                  todayStats.mobileByProvider[key] > 0 ? (
                    <div key={key} className="flex justify-between text-xs pl-3 text-[#A89F92]">
                      <span>{label}</span>
                      <span className="font-mono-tabular">
                        {formatMoney(todayStats.mobileByProvider[key], restaurant.currency)}
                      </span>
                    </div>
                  ) : null
              )}
              <div className="flex justify-between border-t border-[#F7B733]/10 pt-1.5 text-[#F7B733] font-semibold">
                <span>Total net du jour</span>
                <span className="font-mono-tabular">
                  {formatMoney(todayStats.total, restaurant.currency)}
                </span>
              </div>
            </div>
            <div className="space-y-1">
              <label htmlFor="cash-declared" className="text-xs font-semibold text-[#F7B733]">
                Espèces comptées dans le tiroir ({restaurant.currency})
              </label>
              <input
                id="cash-declared"
                type="text"
                inputMode="decimal"
                value={cashDeclaredRaw}
                onChange={(e) => setCashDeclaredRaw(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#F7B733]/20 bg-[#121110] text-[#EFEAE2] font-mono-tabular font-bold focus:outline-none focus:border-[#F59B0A]"
              />
              {closingVarianceMinor !== null && (
                <div className="flex justify-between text-xs pt-1">
                  <span className="text-[#A89F92]">Écart constaté</span>
                  <span
                    className={`font-mono-tabular font-semibold ${
                      closingVarianceMinor === 0 ? 'text-[#86EFAC]' : 'text-[#FCA5A5]'
                    }`}
                  >
                    {closingVarianceMinor > 0 ? '+' : ''}
                    {formatMoney(closingVarianceMinor, restaurant.currency)}
                  </span>
                </div>
              )}
            </div>
            <textarea
              rows={2}
              value={closingNotes}
              onChange={(e) => setClosingNotes(e.target.value)}
              placeholder="Remarque éventuelle sur la clôture…"
              className="w-full px-3 py-2 rounded-xl border border-[#F7B733]/20 bg-[#121110] text-[#EFEAE2] text-sm focus:outline-none focus:border-[#F59B0A]"
            />
            {modalError && (
              <div
                role="alert"
                className="text-xs text-[#FECACA] bg-[#331819] border border-[#991B1B] rounded-xl p-2.5"
              >
                {modalError}
              </div>
            )}
            <button
              type="button"
              disabled={busy}
              onClick={handleClosing}
              className="w-full min-h-[46px] rounded-xl text-[#121110] text-sm font-semibold cursor-pointer disabled:opacity-50"
              style={{ backgroundColor: accent }}
            >
              {busy ? 'Enregistrement…' : 'Valider la clôture'}
            </button>
          </div>
        </div>
      )}

      {/* Aperçu & impression reçu thermal 80mm */}
      {receiptOrder && (
        <ReceiptModal
          order={receiptOrder}
          restaurant={restaurant}
          onClose={() => setReceiptOrder(null)}
        />
      )}
    </div>
  );
}

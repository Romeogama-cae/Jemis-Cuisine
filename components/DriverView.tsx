'use client';

import { useState } from 'react';
import { motion } from 'motion/react';
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  Truck,
  UserCheck,
} from 'lucide-react';
import {
  CARD_BRAND_LABELS,
  DELIVERY_STATUS_LABELS,
  MOBILE_MONEY_LABELS,
  STATUS_LABELS,
  formatMoney,
  formatTimeShort,
  isValidSafeUrl,
  type Order,
  type PublicStaffUser,
  type RestaurantConfig,
} from '@/lib/types';
import { PhoneInput } from '@/components/PhoneInput';

interface DriverViewProps {
  token: string;
  currentUser: PublicStaffUser;
  restaurant: RestaurantConfig;
  orders: Order[];
  onRefresh: () => void;
  onNotify: (msg: string, tone?: 'ok' | 'err') => void;
}

function cleanPhoneForHref(raw: string | null | undefined): string {
  if (!raw) return '';
  return raw.replace(/[^\d+]/g, '');
}

function cleanPhoneForWhatsapp(raw: string | null | undefined): string {
  if (!raw) return '';
  return raw.replace(/[^\d]/g, '');
}

export function DriverView({
  token,
  currentUser,
  restaurant,
  orders,
  onRefresh,
  onNotify,
}: DriverViewProps) {
  const [driverPhone, setDriverPhone] = useState(currentUser.phone || '');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [filter, setFilter] = useState<'active' | 'mine' | 'done'>('active');
  const [notice, setNotice] = useState<{ msg: string; tone: 'ok' | 'err' } | null>(null);

  const deliveryOrders = orders.filter((o) => o.fulfillment === 'livraison');
  const waitingToPick = deliveryOrders.filter(
    (o) =>
      o.deliveryStatus !== 'livree' &&
      (o.status === 'prete' || o.status === 'validee_cuisine')
  );
  const myActiveDeliveries = deliveryOrders.filter(
    (o) => o.deliveryStatus === 'en_cours' && o.driverId === currentUser.id
  );
  const completedDeliveries = deliveryOrders.filter(
    (o) => o.deliveryStatus === 'livree' || o.status === 'payee'
  );

  const visibleOrders =
    filter === 'mine'
      ? myActiveDeliveries
      : filter === 'done'
        ? completedDeliveries
        : deliveryOrders.filter((o) => o.deliveryStatus !== 'livree');

  async function handleAction(orderId: string, action: 'claim' | 'deliver') {
    setBusyId(orderId);
    try {
      const res = await fetch(`/api/staff/orders/${encodeURIComponent(orderId)}/delivery`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action,
          driverPhone: driverPhone.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || 'Action impossible.';
        setNotice({ msg, tone: 'err' });
        onNotify(msg, 'err');
        return;
      }
      const okMsg =
        action === 'claim'
          ? 'Livraison prise en charge — votre numéro est visible par le client.'
          : 'Livraison clôturée avec succès.';
      setNotice({ msg: okMsg, tone: 'ok' });
      onNotify(okMsg, 'ok');
      onRefresh();
    } catch {
      const errMsg = 'Erreur réseau lors de la mise à jour.';
      setNotice({ msg: errMsg, tone: 'err' });
      onNotify(errMsg, 'err');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      {notice && (
        <div
          role={notice.tone === 'err' ? 'alert' : 'status'}
          className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs font-medium ${
            notice.tone === 'ok'
              ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
              : 'border-red-500/40 bg-red-500/15 text-red-200'
          }`}
        >
          <span>{notice.msg}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-[11px] uppercase tracking-wider opacity-80 hover:opacity-100 cursor-pointer"
          >
            Fermer
          </button>
        </div>
      )}
      <div className="border-b border-white/[0.08] pb-4">
        <h1 className="font-display font-medium text-2xl sm:text-3xl text-[#F4EFE6]">
          Espace livreur
        </h1>
      </div>

      {/* KPI */}
      <div className="grid sm:grid-cols-3 border border-white/[0.08] bg-[#151412] divide-y sm:divide-y-0 sm:divide-x divide-white/[0.08]">
        <div className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-[0.14em] text-[#ABA295]">
              À récupérer / préparer
            </span>
            <Clock className="h-4 w-4 text-[#F59B0A]" />
          </div>
          <p className="mt-2 font-mono-tabular text-3xl font-semibold text-[#F4EFE6]">
            {waitingToPick.length}
          </p>
        </div>
        <div className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-[0.14em] text-[#ABA295]">
              Mes courses en cours
            </span>
            <Truck className="h-4 w-4 text-sky-400" />
          </div>
          <p className="mt-2 font-mono-tabular text-3xl font-semibold text-sky-300">
            {myActiveDeliveries.length}
          </p>
        </div>
        <div className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-[0.14em] text-[#ABA295]">
              Livraisons terminées
            </span>
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-2 font-mono-tabular text-3xl font-semibold text-emerald-300">
            {completedDeliveries.length}
          </p>
        </div>
      </div>

      {/* Driver contact phone bar */}
      <div className="flex flex-col gap-3 border-l-2 border-[#F59B0A] bg-[#151412] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#F59B0A]">
            Votre numéro partagé avec le client
          </p>
          <p className="mt-1 text-xs text-[#ABA295]">
            Affiché sur le suivi client dès que vous prenez en charge une livraison.
          </p>
        </div>
        <div className="w-full sm:w-80">
          <PhoneInput
            value={driverPhone}
            onChange={setDriverPhone}
            lang="fr"
            aria-label="Votre numéro partagé avec le client"
          />
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-6 border-b border-white/[0.08]">
        {(
          [
            { id: 'active', label: `Livraisons actives (${deliveryOrders.filter((o) => o.deliveryStatus !== 'livree').length})` },
            { id: 'mine', label: `Mes courses (${myActiveDeliveries.length})` },
            { id: 'done', label: `Historique (${completedDeliveries.length})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`relative pb-3 text-[11px] uppercase tracking-[0.16em] transition-colors cursor-pointer ${
              filter === tab.id
                ? 'text-[#F4EFE6] font-semibold'
                : 'text-[#ABA295] hover:text-[#F4EFE6]'
            }`}
          >
            {tab.label}
            {filter === tab.id && (
              <motion.span
                layoutId="driver-tab-underline"
                className="absolute inset-x-0 -bottom-px h-[2px] bg-[#F59B0A]"
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              />
            )}
          </button>
        ))}
      </div>

      {/* Cards */}
      {visibleOrders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#34302A] bg-[#161513] p-10 text-center text-sm text-[#9A9186]">
          <Truck className="mx-auto mb-3 h-8 w-8 text-amber-500/50" />
          Aucune commande de livraison dans cette section pour le moment.
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {visibleOrders.map((order) => {
            const isMine = order.driverId === currentUser.id;
            const isTakenByOther = Boolean(order.driverId && order.driverId !== currentUser.id);
            const isDelivered = order.deliveryStatus === 'livree';
            const rawAddress = order.deliveryAddress || '';
            const isGpsLink =
              (rawAddress.startsWith('http://') || rawAddress.startsWith('https://')) &&
              isValidSafeUrl(rawAddress);
            const phoneHref = cleanPhoneForHref(order.customerPhone);
            const waNumber = cleanPhoneForWhatsapp(order.customerPhone);
            const deliveryStatus = order.deliveryStatus || 'en_attente_livreur';

            return (
              <div
                key={order.id}
                className={`flex flex-col justify-between border p-5 transition-colors ${
                  isDelivered
                    ? 'border-emerald-500/30 bg-[#121714]'
                    : isMine
                      ? 'border-sky-500/45 bg-[#12171D]'
                      : isTakenByOther
                        ? 'border-white/[0.06] bg-[#151412] opacity-80'
                        : 'border-white/[0.12] bg-[#151412]'
                }`}
              >
                <div className="space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-base font-bold text-[#FAF8F4]">
                          {order.orderCode}
                        </span>
                        <span className="rounded-lg bg-[#24211D] px-2 py-0.5 text-[10px] font-bold uppercase text-amber-300">
                          {STATUS_LABELS[order.status]}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-[#9A9186]">
                        Reçue à {formatTimeShort(order.createdAt)}
                        {order.readyAt ? ` · Prête à ${formatTimeShort(order.readyAt)}` : ''}
                      </p>
                    </div>
                    <span
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                        deliveryStatus === 'livree'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : deliveryStatus === 'en_cours'
                            ? 'bg-sky-500/20 text-sky-300'
                            : 'bg-amber-500/20 text-amber-300'
                      }`}
                    >
                      {DELIVERY_STATUS_LABELS[deliveryStatus]}
                    </span>
                  </div>

                  {/* Assigned driver banner so colleagues don't duplicate */}
                  {order.driverName && (
                    <div
                      className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs ${
                        isMine
                          ? 'border-sky-500/30 bg-sky-500/10 text-sky-200'
                          : 'border-amber-500/30 bg-amber-500/10 text-amber-200'
                      }`}
                    >
                      <UserCheck className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        {isMine
                          ? 'Prise en charge par vous'
                          : `Déjà prise en charge par ${order.driverName}`}
                        {order.driverPhone ? ` · ${order.driverPhone}` : ''}
                      </span>
                    </div>
                  )}

                  {/* Customer Contact Block */}
                  <div className="rounded-xl border border-[#2C2A27] bg-[#121110] p-3.5 text-xs">
                    <p className="font-bold text-[#FAF8F4]">
                      {order.customerName || 'Client livraison'}
                    </p>
                    <div className="mt-2 flex items-start gap-2 text-[#D6CEC2]">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                      <div className="min-w-0 flex-1">
                        {isGpsLink ? (
                          <a
                            href={rawAddress}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 break-all font-semibold text-amber-300 underline hover:text-amber-200"
                          >
                            Ouvrir la position GPS
                            <ExternalLink className="h-3 w-3 shrink-0" />
                          </a>
                        ) : (
                          <span>{rawAddress || 'Adresse non précisée'}</span>
                        )}
                      </div>
                    </div>

                    {order.customerPhone && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        <a
                          href={`tel:${phoneHref}`}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/15 px-3 py-1.5 text-[11px] font-bold text-emerald-300 hover:bg-emerald-500/25"
                        >
                          <Phone className="h-3.5 w-3.5" />
                          {order.customerPhone}
                        </a>
                        <a
                          href={`https://wa.me/${waNumber}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#24211D] px-3 py-1.5 text-[11px] font-bold text-[#FAF8F4] hover:bg-[#322E29]"
                        >
                          <MessageCircle className="h-3.5 w-3.5 text-emerald-400" />
                          WhatsApp
                        </a>
                        {rawAddress && !isGpsLink && (
                          <a
                            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(rawAddress)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#24211D] px-3 py-1.5 text-[11px] font-bold text-amber-300 hover:bg-[#322E29]"
                          >
                            <Navigation className="h-3.5 w-3.5" />
                            Maps
                          </a>
                        )}
                      </div>
                    )}

                    {order.notes && (
                      <p className="mt-2.5 rounded-lg bg-[#1A1815] px-2.5 py-1.5 text-[11px] text-amber-200">
                        Note client : {order.notes}
                      </p>
                    )}
                  </div>

                  {/* Items & payment */}
                  <div className="space-y-1.5 text-xs">
                    {order.items.map((item) => (
                      <div key={item.id} className="flex justify-between gap-2 text-[#D6CEC2]">
                        <span>
                          <strong className="text-amber-400">{item.quantity}×</strong> {item.name}
                        </span>
                        <span className="shrink-0 font-mono text-[#B8AFA4]">
                          {formatMoney(item.lineTotalMinor, order.currency)}
                        </span>
                      </div>
                    ))}
                    <div className="flex items-center justify-between border-t border-[#2C2A27] pt-2 font-bold text-[#FAF8F4]">
                      <span>
                        À encaisser (
                        {order.paymentMethod === 'carte'
                          ? `Carte${order.paymentCardBrand ? ` ${CARD_BRAND_LABELS[order.paymentCardBrand]}` : ''}`
                          : order.paymentMethod === 'mobile_money'
                            ? `Mobile Money${order.paymentMobileProvider ? ` ${MOBILE_MONEY_LABELS[order.paymentMobileProvider]}` : ''}`
                            : 'Express (sur place)'}
                        )
                      </span>
                      <span className="font-mono text-amber-400">
                        {formatMoney(order.totalMinor, order.currency)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="mt-4 flex flex-wrap gap-2 border-t border-white/[0.08] pt-4">
                  {!isDelivered && !isTakenByOther && !isMine && (
                    <button
                      type="button"
                      disabled={busyId === order.id}
                      onClick={() => handleAction(order.id, 'claim')}
                      className="btn-gold flex flex-1 min-h-[44px] items-center justify-center gap-2 px-4 text-[11px] uppercase tracking-[0.15em] font-semibold disabled:opacity-50 cursor-pointer"
                    >
                      <Truck className="h-3.5 w-3.5" />
                      {busyId === order.id
                        ? 'En cours…'
                        : 'Prendre en charge & partir'}
                    </button>
                  )}

                  {!isDelivered && isMine && (
                    <button
                      type="button"
                      disabled={busyId === order.id}
                      onClick={() => handleAction(order.id, 'deliver')}
                      className="flex flex-1 min-h-[44px] items-center justify-center gap-2 bg-emerald-600 px-4 text-[11px] uppercase tracking-[0.15em] font-semibold text-white hover:bg-emerald-500 disabled:opacity-50 cursor-pointer transition-colors"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {busyId === order.id ? 'Validation…' : 'Marquer livrée'}
                    </button>
                  )}

                  {isDelivered && (
                    <p className="text-[11px] font-semibold text-emerald-300">
                      Livrée à {formatTimeShort(order.deliveredAt || order.servedAt)}
                      {order.driverName ? ` par ${order.driverName}` : ''}
                    </p>
                  )}
                </div>

                {restaurant.phone && (
                  <p className="mt-2 text-[10px] text-[#7D756C]">
                    Support restaurant : {restaurant.phone}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

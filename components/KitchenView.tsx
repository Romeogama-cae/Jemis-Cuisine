'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Bell, BellOff, Check, CheckCircle2, Clock, Volume2 } from 'lucide-react';
import type { FulfillmentType, Order } from '@/lib/types';
import { formatElapsed, formatOrderDestination, formatTimeShort } from '@/lib/types';
import { playKitchenChime } from '@/lib/audio';
import { useAuth } from '@/components/AuthContext';

interface KitchenViewProps {
  orders: Order[];
  onRefresh: () => Promise<void>;
}

const FULFILLMENT_BADGE: Record<FulfillmentType, string> = {
  sur_place: 'Sur place',
  a_emporter: 'À emporter',
  livraison: 'Livraison',
};

export function KitchenView({ orders, onRefresh }: KitchenViewProps) {
  const { authFetch } = useAuth();
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});
  const seenIdsRef = useRef<Set<string> | null>(null);

  // Horloge temps réel des temps d'attente
  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  // Uniquement les commandes VALIDÉES par un serveur, triées FIFO
  const queue = useMemo(() => {
    return orders
      .filter((o) => o.status === 'validee_cuisine')
      .sort(
        (a, b) =>
          new Date(a.validatedAt || a.createdAt).getTime() -
          new Date(b.validatedAt || b.createdAt).getTime()
      );
  }, [orders]);

  // Tickets prêts en attente d'enlèvement par le serveur (liaison cuisine → salle)
  const readyPassOrders = useMemo(() => {
    return orders
      .filter((o) => o.status === 'prete')
      .sort(
        (a, b) =>
          new Date(b.readyAt || b.createdAt).getTime() -
          new Date(a.readyAt || a.createdAt).getTime()
      );
  }, [orders]);

  const urgentCount = useMemo(() => {
    return queue.filter((o) => formatElapsed(o.validatedAt || o.createdAt, nowMs).minutes >= 20)
      .length;
  }, [queue, nowMs]);

  // Alerte sonore automatique lorsqu'une nouvelle commande validée arrive
  useEffect(() => {
    const currentIds = new Set(queue.map((o) => o.id));
    if (seenIdsRef.current === null) {
      seenIdsRef.current = currentIds;
      return;
    }
    let hasNew = false;
    for (const id of currentIds) {
      if (!seenIdsRef.current.has(id)) {
        hasNew = true;
        break;
      }
    }
    seenIdsRef.current = currentIds;
    if (hasNew && soundEnabled) {
      playKitchenChime();
    }
  }, [queue, soundEnabled]);

  const toggleItemChecked = (itemId: string) => {
    setCheckedItems((prev) => ({ ...prev, [itemId]: !prev[itemId] }));
  };

  const handleMarkReady = async (orderId: string) => {
    setBusyId(orderId);
    setError(null);
    try {
      const res = await authFetch(`/api/staff/orders/${orderId}/ready`, { method: 'POST' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Erreur lors de la mise à jour.');
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur réseau.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6 text-[#F4EFE6]">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.08] pb-5">
        <div>
          <p className="text-[10px] uppercase tracking-[0.26em] text-[#F59B0A] mb-1">
            Passe & préparation
          </p>
          <h1 className="font-display font-medium text-3xl text-[#F4EFE6]">
            Écran cuisine
          </h1>
          <p className="text-sm text-[#ABA295] mt-1">
            Relié en direct au service en salle et à la caisse · Ordre d’arrivée strict (FIFO)
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => playKitchenChime()}
            className="min-h-[44px] px-4 border border-white/[0.14] bg-[#151412] hover:border-white/35 text-xs uppercase tracking-[0.14em] font-medium text-[#F4EFE6] inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Volume2 className="w-4 h-4 text-[#F59B0A]" />
            Tester le son
          </button>
          <button
            type="button"
            onClick={() => setSoundEnabled((v) => !v)}
            className={`min-h-[44px] px-4 text-xs uppercase tracking-[0.14em] font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap transition-colors ${
              soundEnabled
                ? 'btn-gold'
                : 'bg-[#151412] text-[#ABA295] border border-white/[0.12]'
            }`}
          >
            {soundEnabled ? <Bell className="w-4 h-4" /> : <BellOff className="w-4 h-4" />}
            {soundEnabled ? 'Alerte active' : 'Son coupé'}
          </button>
        </div>
      </div>

      {/* Résumé temps réel cuisine */}
      <div className="grid grid-cols-3 border border-white/[0.08] bg-[#151412] divide-x divide-white/[0.08]">
        <div className="p-5 space-y-1">
          <div className="text-[11px] uppercase tracking-[0.14em] text-[#ABA295]">En préparation</div>
          <div className="font-mono-tabular font-semibold text-3xl text-[#F59B0A]">{queue.length}</div>
        </div>
        <div className="p-5 space-y-1">
          <div className="text-[11px] uppercase tracking-[0.14em] text-[#ABA295]">Urgentes (+20 min)</div>
          <div
            className={`font-mono-tabular font-semibold text-3xl ${
              urgentCount > 0 ? 'text-[#FCA5A5]' : 'text-[#86EFAC]'
            }`}
          >
            {urgentCount}
          </div>
        </div>
        <div className="p-5 space-y-1">
          <div className="text-[11px] uppercase tracking-[0.14em] text-[#ABA295]">Prêtes au passe</div>
          <div className="font-mono-tabular font-semibold text-3xl text-[#86EFAC]">
            {readyPassOrders.length}
          </div>
        </div>
      </div>

      {error && (
        <div role="alert" className="bg-[#3D1618] border border-[#991B1B] text-[#FEE2E2] rounded-xl p-3.5 text-sm">
          {error}
        </div>
      )}

      {queue.length === 0 ? (
        <div className="bg-[#1A1917] border border-dashed border-[#F7B733]/20 rounded-2xl p-16 text-center space-y-2">
          <p className="font-display font-semibold text-xl text-[#F7B733]">
            Aucune commande en préparation
          </p>
          <p className="text-sm text-[#A89F92]">
            Les commandes validées par un serveur apparaîtront ici automatiquement avec une alerte sonore.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {queue.map((order, idx) => {
            const elapsed = formatElapsed(order.validatedAt || order.createdAt, nowMs);
            const urgent = elapsed.minutes >= 20;
            const warn = !urgent && elapsed.minutes >= 12;

            return (
              <article
                key={order.id}
                className={`border p-5 flex flex-col justify-between gap-5 ${
                  urgent
                    ? 'bg-[#281315] border-[#DC2626]'
                    : warn
                    ? 'bg-[#261E10] border-[#D97706]'
                    : 'bg-[#151412] border-white/[0.1]'
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3 pb-3 border-b border-white/[0.08]">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#ABA295]">
                        <span className="font-mono-tabular text-[#F59B0A] font-semibold">
                          #{idx + 1} · {order.orderCode}
                        </span>
                        <span className="text-[11px] uppercase tracking-[0.12em] text-[#ABA295]">
                          · {FULFILLMENT_BADGE[order.fulfillment]}
                        </span>
                      </div>
                      <h2 className="font-display font-medium text-xl text-[#F4EFE6]">
                        {order.fulfillment === 'sur_place'
                          ? order.tableLabel || order.tableCode
                          : order.customerName || formatOrderDestination(order)}
                      </h2>
                    </div>
                    <div className="text-right shrink-0">
                      <div
                        className={`font-mono-tabular text-xl font-bold inline-flex items-center gap-1.5 ${
                          urgent
                            ? 'text-[#FCA5A5]'
                            : warn
                            ? 'text-[#F7B733]'
                            : 'text-[#86EFAC]'
                        }`}
                      >
                        <Clock className="w-4 h-4" />
                        {elapsed.label}
                      </div>
                      <div className="text-[11px] font-medium text-[#C9C2B6]">
                        {urgent ? 'Urgent' : warn ? 'À accélérer' : 'Dans les temps'}
                      </div>
                    </div>
                  </div>

                  {/* Liste interactive des plats à pointer pendant la préparation */}
                  <ul className="space-y-2.5">
                    {order.items.map((item) => {
                      const done = Boolean(checkedItems[item.id]);
                      return (
                        <li key={item.id}>
                          <button
                            type="button"
                            onClick={() => toggleItemChecked(item.id)}
                            className={`w-full text-left rounded-xl p-2 -mx-2 transition-colors hover:bg-white/5 cursor-pointer ${
                              done ? 'opacity-50' : ''
                            }`}
                          >
                            <div className="text-lg font-medium text-[#EFEAE2] flex items-start gap-3">
                              <span className="font-mono-tabular font-bold text-[#F7B733] shrink-0">
                                {item.quantity}×
                              </span>
                              <span className={done ? 'line-through flex-1' : 'flex-1'}>
                                {item.name}
                              </span>
                              {done && <CheckCircle2 className="w-5 h-5 text-[#86EFAC] shrink-0 mt-0.5" />}
                            </div>
                            {item.note && (
                              <div className="pl-9 text-sm text-[#F7B733] mt-0.5">
                                Note : {item.note}
                              </div>
                            )}
                          </button>
                        </li>
                      );
                    })}
                  </ul>

                  {order.notes && (
                    <div className="rounded-xl bg-[#2A241A] border border-[#F59B0A]/30 p-3 text-sm text-[#F7B733]">
                      Consigne : {order.notes}
                    </div>
                  )}

                  {/* Traçabilité liaison serveur */}
                  <div className="text-[11px] text-[#A89F92] flex flex-wrap gap-x-3 gap-y-0.5 pt-2 border-t border-[#F7B733]/10">
                    <span>{order.source === 'client_qr' ? 'Site client' : 'Prise serveur'}</span>
                    {order.validatedByName && <span>Validée par {order.validatedByName}</span>}
                    {order.validatedAt && <span>à {formatTimeShort(order.validatedAt)}</span>}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={busyId === order.id}
                  onClick={() => handleMarkReady(order.id)}
                  className="w-full min-h-[52px] bg-[#16A34A] hover:bg-[#15803D] text-white text-xs uppercase tracking-[0.16em] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 transition-colors"
                >
                  <Check className="w-4 h-4" />
                  Marquer prête → Salle
                </button>
              </article>
            );
          })}
        </div>
      )}

      {/* Liaison cuisine → salle : tickets prêts au passe en attente d'enlèvement */}
      {readyPassOrders.length > 0 && (
        <section className="bg-[#1A1917] border border-[#2F7D57]/40 rounded-2xl p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display font-semibold text-base text-[#86EFAC]">
              Prêtes au passe · En attente serveur ({readyPassOrders.length})
            </h2>
            <span className="text-xs text-[#A89F92]">
              Affichées instantanément chez les serveurs et à la caisse
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {readyPassOrders.map((order) => (
              <div
                key={order.id}
                className="bg-[#121110] border border-[#2F7D57]/30 rounded-xl p-3 space-y-1 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-tabular font-semibold text-[#F7B733]">
                    {order.orderCode}
                  </span>
                  <span className="font-mono-tabular text-[#86EFAC]">
                    {formatTimeShort(order.readyAt)}
                  </span>
                </div>
                <div className="text-[#EFEAE2] font-medium">
                  {order.fulfillment === 'sur_place'
                    ? order.tableLabel || order.tableCode
                    : `${FULFILLMENT_BADGE[order.fulfillment]} · ${order.customerName || ''}`}
                </div>
                <div className="text-[#A89F92]">
                  {order.items.map((i) => `${i.quantity}× ${i.name}`).join(' · ')}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

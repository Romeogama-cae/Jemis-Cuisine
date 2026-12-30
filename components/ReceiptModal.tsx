'use client';

import React from 'react';
import { Printer, X } from 'lucide-react';
import type { Order, RestaurantConfig, SiteLanguage } from '@/lib/types';
import { formatDateTimeFr, formatMoney, formatOrderDestination, MOBILE_MONEY_LABELS } from '@/lib/types';

interface ReceiptModalProps {
  order: Order;
  restaurant: RestaurantConfig;
  onClose: () => void;
  title?: string;
  lang?: SiteLanguage;
}

export function ReceiptModal({ order, restaurant, onClose, title, lang = 'fr' }: ReceiptModalProps) {
  const isEn = lang === 'en';
  const heading = title || (isEn ? 'Invoice / Receipt' : 'Aperçu du reçu');
  return (
    <div className="fixed inset-0 z-[120] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white max-w-sm w-full border border-[#D8D2C8] shadow-2xl shadow-black/50 overflow-hidden flex flex-col max-h-[92vh]">
        <div className="no-print flex items-center justify-between px-5 py-4 border-b border-[#E6E2DC] bg-[#FAF8F4]">
          <h3 className="font-display font-medium text-lg text-[#171614]">
            {heading}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? 'Close' : 'Fermer'}
            className="h-9 w-9 border border-[#D8D2C8] flex items-center justify-center text-[#5C554C] hover:text-[#171614] hover:border-[#171614] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto p-5">
          <div className="receipt-print-area bg-white border border-dashed border-[#C7C1B8] rounded-xl p-4 text-[#171614] font-mono-tabular text-xs leading-relaxed">
            <div className="text-center border-b border-dashed border-[#C7C1B8] pb-3 mb-3">
              {restaurant.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={restaurant.logoUrl}
                  alt={restaurant.name}
                  referrerPolicy="no-referrer"
                  className="h-16 w-auto mx-auto mb-1.5 object-contain"
                />
              ) : (
                <div className="font-display font-bold text-base tracking-tight">
                  {restaurant.name}
                </div>
              )}
              {restaurant.address && <div className="mt-0.5 text-[11px]">{restaurant.address}</div>}
              {restaurant.phone && <div className="text-[11px]">Tél : {restaurant.phone}</div>}
              <div className="mt-2 py-1 px-2 border border-[#171614] font-bold text-[11px] tracking-wide">
                DOCUMENT NON NORMALISÉ
              </div>
            </div>

            <div className="space-y-1 border-b border-dashed border-[#C7C1B8] pb-3 mb-3">
              <div className="flex justify-between">
                <span>Reçu</span>
                <span className="font-semibold">{order.receiptNumber || 'Provisoire'}</span>
              </div>
              <div className="flex justify-between">
                <span>Commande</span>
                <span>{order.orderCode}</span>
              </div>
              <div className="flex justify-between">
                <span>Date</span>
                <span>{formatDateTimeFr(order.paidAt || order.createdAt)}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span>Type</span>
                <span className="text-right">{formatOrderDestination(order)}</span>
              </div>
              {order.fulfillment !== 'sur_place' && order.customerPhone && (
                <div className="flex justify-between">
                  <span>Téléphone</span>
                  <span>{order.customerPhone}</span>
                </div>
              )}
              {order.validatedByName && (
                <div className="flex justify-between gap-3">
                  <span>{isEn ? 'Waiter' : 'Serveur'}</span>
                  <span className="text-right">{order.validatedByName}</span>
                </div>
              )}
              {order.driverName && (
                <div className="flex justify-between gap-3">
                  <span>{isEn ? 'Driver' : 'Livreur'}</span>
                  <span className="text-right">
                    {order.driverName}
                    {order.driverPhone ? ` (${order.driverPhone})` : ''}
                  </span>
                </div>
              )}
              {order.notes && (
                <div className="flex justify-between gap-3">
                  <span>{isEn ? 'Note' : 'Note'}</span>
                  <span className="text-right break-words">{order.notes}</span>
                </div>
              )}
            </div>

            <div className="space-y-1.5 border-b border-dashed border-[#C7C1B8] pb-3 mb-3">
              {order.items.map((item) => (
                <div key={item.id}>
                  <div className="flex justify-between gap-2">
                    <span>
                      {item.quantity}x {item.name}
                    </span>
                    <span className="shrink-0">{formatMoney(item.lineTotalMinor, order.currency)}</span>
                  </div>
                  {item.note && (
                    <div className="text-[10px] text-[#645F57] pl-4">Note : {item.note}</div>
                  )}
                </div>
              ))}
            </div>

            <div className="space-y-1 border-b border-dashed border-[#C7C1B8] pb-3 mb-3">
              <div className="flex justify-between text-sm font-bold">
                <span>
                  {order.status === 'payee'
                    ? isEn
                      ? 'Total paid'
                      : 'Total payé'
                    : isEn
                      ? 'Total due'
                      : 'Total commande'}
                </span>
                <span>{formatMoney(order.totalMinor, order.currency)}</span>
              </div>
              {order.currency === 'USD' && restaurant.usdRateFc > 0 && (
                <div className="flex justify-between text-[11px] text-[#645F57]">
                  <span>Équivalent FC ({restaurant.usdRateFc.toLocaleString('fr-FR')} FC/$)</span>
                  <span>
                    {Math.round((order.totalMinor / 100) * restaurant.usdRateFc).toLocaleString('fr-FR')} FC
                  </span>
                </div>
              )}
              {order.payment && (
                <>
                  <div className="flex justify-between">
                    <span>Mode</span>
                    <span>
                      {order.payment.method === 'especes'
                        ? 'Espèces'
                        : `Mobile Money (${order.payment.mobileProvider ? MOBILE_MONEY_LABELS[order.payment.mobileProvider] : ''})`}
                    </span>
                  </div>
                  {order.payment.method === 'especes' && order.payment.amountTenderedMinor !== null && (
                    <>
                      <div className="flex justify-between">
                        <span>Reçu</span>
                        <span>{formatMoney(order.payment.amountTenderedMinor, order.currency)}</span>
                      </div>
                      <div className="flex justify-between font-semibold">
                        <span>Monnaie rendue</span>
                        <span>{formatMoney(order.payment.changeDueMinor || 0, order.currency)}</span>
                      </div>
                    </>
                  )}
                  {order.payment.method === 'mobile_money' && order.payment.mobileReference && (
                    <div className="flex justify-between gap-2">
                      <span>Réf.</span>
                      <span className="font-semibold break-all text-right">
                        {order.payment.mobileReference}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span>Caissier</span>
                    <span>{order.payment.cashierName}</span>
                  </div>
                </>
              )}
              {order.status === 'annulee' && order.cancellation && (
                <div className="mt-2 pt-2 border-t border-dashed border-[#DC2626] text-[#991B1B] font-semibold">
                  COMMANDE ANNULÉE · {order.cancellation.reason} ({order.cancellation.authorName})
                </div>
              )}
            </div>

            <div className="text-center text-[11px] text-[#645F57] space-y-1">
              <div>{restaurant.receiptFooter}</div>
              <div className="font-semibold text-[#171614]">Document non normalisé</div>
            </div>
          </div>
        </div>

        <div className="no-print p-4 border-t border-[#E6E2DC] bg-[#FAF8F4] flex items-center gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-[44px] px-4 border border-[#C7C1B8] text-[11px] uppercase tracking-[0.16em] font-medium text-[#171614] hover:bg-[#EFEAE2] transition-colors cursor-pointer"
          >
            {isEn ? 'Close' : 'Fermer'}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="flex-1 min-h-[44px] px-4 text-[11px] uppercase tracking-[0.16em] font-semibold text-[#121110] inline-flex items-center justify-center gap-2 transition-opacity hover:opacity-90 cursor-pointer"
            style={{ backgroundColor: restaurant.accentColor || '#F59B0A' }}
          >
            <Printer className="w-4 h-4" />
            {isEn ? 'Print' : 'Imprimer'}
          </button>
        </div>
      </div>
    </div>
  );
}

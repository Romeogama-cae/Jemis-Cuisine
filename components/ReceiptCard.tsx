'use client';

import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { QrCode } from 'lucide-react';
import type { Order, RestaurantConfig, SiteLanguage } from '@/lib/types';
import {
  CARD_BRAND_LABELS,
  formatDateTimeFr,
  formatMoney,
  formatOrderDestination,
  MOBILE_MONEY_LABELS,
} from '@/lib/types';
import { buildReceiptVerifyUrl } from '@/lib/public-url';

export interface ReceiptCardProps {
  order: Order;
  restaurant: RestaurantConfig;
  lang?: SiteLanguage;
  /** URL QR pré-générée côté serveur pour affichage immédiat sans clignotement. */
  initialQrDataUrl?: string | null;
  /** Origine explicite (ex. URL publique serveur) utilisée pour encoder le lien du QR code. */
  qrOrigin?: string | null;
}

export function ReceiptCard({
  order,
  restaurant,
  lang = 'fr',
  initialQrDataUrl = null,
  qrOrigin = null,
}: ReceiptCardProps) {
  const isEn = lang === 'en';
  const lookupCode = order.receiptNumber || order.orderCode;
  const [generatedQr, setGeneratedQr] = useState<string | null>(null);
  const [generatedError, setGeneratedError] = useState(false);

  useEffect(() => {
    if (initialQrDataUrl) return;
    let active = true;
    const url = buildReceiptVerifyUrl(lookupCode, qrOrigin);
    QRCode.toDataURL(url, {
      width: 220,
      margin: 1,
      color: {
        dark: '#171614',
        light: '#FFFFFF',
      },
    })
      .then((dataUrl) => {
        if (!active) return;
        setGeneratedQr(dataUrl);
        setGeneratedError(false);
      })
      .catch(() => {
        if (!active) return;
        setGeneratedError(true);
      });
    return () => {
      active = false;
    };
  }, [lookupCode, initialQrDataUrl, qrOrigin]);

  const qrDataUrl = initialQrDataUrl || generatedQr;
  const qrError = !initialQrDataUrl && generatedError;

  return (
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
        {restaurant.phone && (
          <div className="text-[11px]">
            {isEn ? 'Tel' : 'Tél'} : {restaurant.phone}
          </div>
        )}
        <div className="mt-2 py-1 px-2 border border-[#171614] font-bold text-[11px] tracking-wide">
          {isEn ? 'NON-STANDARDIZED DOCUMENT' : 'DOCUMENT NON NORMALISÉ'}
        </div>
      </div>

      <div className="space-y-1 border-b border-dashed border-[#C7C1B8] pb-3 mb-3">
        <div className="flex justify-between gap-2">
          <span>{isEn ? 'Receipt' : 'Reçu'}</span>
          <span className="font-semibold text-right">
            {order.receiptNumber || (isEn ? 'Provisional' : 'Provisoire')}
          </span>
        </div>
        <div className="flex justify-between gap-2">
          <span>{isEn ? 'Order' : 'Commande'}</span>
          <span className="text-right">{order.orderCode}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span>{isEn ? 'Date' : 'Date'}</span>
          <span className="text-right">{formatDateTimeFr(order.paidAt || order.createdAt)}</span>
        </div>
        <div className="flex justify-between gap-3">
          <span>{isEn ? 'Type' : 'Type'}</span>
          <span className="text-right">{formatOrderDestination(order)}</span>
        </div>
        {order.fulfillment !== 'sur_place' && order.customerPhone && (
          <div className="flex justify-between gap-2">
            <span>{isEn ? 'Phone' : 'Téléphone'}</span>
            <span className="text-right">{order.customerPhone}</span>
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
              <div className="text-[10px] text-[#645F57] pl-4">
                {isEn ? 'Note' : 'Note'} : {item.note}
              </div>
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
            <span>
              {isEn ? 'FC equivalent' : 'Équivalent FC'} ({restaurant.usdRateFc.toLocaleString('fr-FR')} FC/$)
            </span>
            <span>
              {Math.round((order.totalMinor / 100) * restaurant.usdRateFc).toLocaleString('fr-FR')} FC
            </span>
          </div>
        )}
        {order.payment && (
          <>
            <div className="flex justify-between gap-2">
              <span>{isEn ? 'Method' : 'Mode'}</span>
              <span className="text-right">
                {order.payment.method === 'carte'
                  ? `${isEn ? 'Bank card' : 'Carte bancaire'}${
                      order.payment.cardBrand
                        ? ` (${CARD_BRAND_LABELS[order.payment.cardBrand]})`
                        : ''
                    }`
                  : order.payment.method === 'especes'
                    ? isEn
                      ? 'Express (on-site / cash)'
                      : 'Express (sur place / espèces)'
                    : `Mobile Money${
                        order.payment.mobileProvider
                          ? ` (${MOBILE_MONEY_LABELS[order.payment.mobileProvider]})`
                          : ''
                      }`}
              </span>
            </div>
            {order.payment.method === 'carte' && order.payment.cardLast4 && (
              <div className="flex justify-between gap-2">
                <span>{isEn ? 'Card' : 'Carte'}</span>
                <span className="font-semibold">•••• {order.payment.cardLast4}</span>
              </div>
            )}
            {order.payment.method === 'carte' && order.payment.cardHolder && (
              <div className="flex justify-between gap-2">
                <span>{isEn ? 'Holder' : 'Titulaire'}</span>
                <span className="text-right">{order.payment.cardHolder}</span>
              </div>
            )}
            {order.payment.method === 'especes' && order.payment.amountTenderedMinor !== null && (
              <>
                <div className="flex justify-between">
                  <span>{isEn ? 'Tendered' : 'Reçu'}</span>
                  <span>{formatMoney(order.payment.amountTenderedMinor, order.currency)}</span>
                </div>
                <div className="flex justify-between font-semibold">
                  <span>{isEn ? 'Change due' : 'Monnaie rendue'}</span>
                  <span>{formatMoney(order.payment.changeDueMinor || 0, order.currency)}</span>
                </div>
              </>
            )}
            {order.payment.method === 'mobile_money' && order.payment.mobilePhone && (
              <div className="flex justify-between gap-2">
                <span>{isEn ? 'Phone' : 'Numéro'}</span>
                <span className="text-right">{order.payment.mobilePhone}</span>
              </div>
            )}
            {order.payment.method === 'mobile_money' && order.payment.mobileReference && (
              <div className="flex justify-between gap-2">
                <span>{isEn ? 'Ref.' : 'Réf.'}</span>
                <span className="font-semibold break-all text-right">
                  {order.payment.mobileReference}
                </span>
              </div>
            )}
            <div className="flex justify-between">
              <span>{isEn ? 'Cashier' : 'Caissier'}</span>
              <span>{order.payment.cashierName}</span>
            </div>
          </>
        )}
        {order.status === 'annulee' && order.cancellation && (
          <div className="mt-2 pt-2 border-t border-dashed border-[#DC2626] text-[#991B1B] font-semibold">
            {isEn ? 'ORDER CANCELLED' : 'COMMANDE ANNULÉE'} · {order.cancellation.reason} ({order.cancellation.authorName})
          </div>
        )}
      </div>

      {/* QR code officiel pointant vers la copie identique du reçu */}
      <div className="flex flex-col items-center border-b border-dashed border-[#C7C1B8] pb-3 mb-3">
        {qrDataUrl && !qrError ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={qrDataUrl}
            alt={lookupCode}
            className="h-28 w-28 rounded-lg border border-[#E5E0D8] bg-white p-1"
          />
        ) : (
          <div className="flex h-28 w-28 flex-col items-center justify-center rounded-lg border border-dashed border-[#C7C1B8] bg-[#FAF8F4] text-[#645F57]">
            <QrCode className="h-6 w-6 mb-1" />
            <span className="text-[9px] text-center px-1">
              {qrError ? lookupCode : isEn ? 'QR…' : 'QR…'}
            </span>
          </div>
        )}
        <div className="mt-1.5 text-[10px] font-semibold tracking-wider text-[#171614]">
          {lookupCode}
        </div>
        <div className="text-[9px] text-[#645F57] text-center">
          {isEn ? 'Scan to display this exact receipt' : 'Scannez pour afficher exactement ce reçu'}
        </div>
      </div>

      <div className="text-center text-[11px] text-[#645F57] space-y-1">
        <div>{restaurant.receiptFooter}</div>
        <div className="font-semibold text-[#171614]">
          {isEn ? 'Non-standardized document' : 'Document non normalisé'}
        </div>
      </div>
    </div>
  );
}

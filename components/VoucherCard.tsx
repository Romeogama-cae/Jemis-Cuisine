'use client';

import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  MapPin,
  QrCode,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  CARD_BRAND_LABELS,
  MOBILE_MONEY_LABELS,
  RESERVATION_PAYMENT_LABELS,
  type ReservationRequest,
  type RestaurantConfig,
  type SiteLanguage,
} from '@/lib/types';
import { buildVoucherVerifyUrl } from '@/lib/public-url';

export interface VoucherCardProps {
  reservation: ReservationRequest;
  restaurant?: RestaurantConfig | null;
  lang?: SiteLanguage;
  /** URL QR pré-générée côté serveur pour affichage immédiat sans clignotement. */
  initialQrDataUrl?: string | null;
  /** Origine explicite (ex. URL publique serveur) utilisée pour encoder le lien du QR code. */
  qrOrigin?: string | null;
}

export function VoucherCard({
  reservation,
  restaurant,
  lang = 'fr',
  initialQrDataUrl = null,
  qrOrigin = null,
}: VoucherCardProps) {
  const voucherCode = reservation.voucherCode || null;
  const lookupCode = voucherCode || reservation.reservationCode;
  const voucherType =
    reservation.voucherType ||
    (reservation.paymentChoice === 'express' ? 'bon_paiement' : 'bon_confirmation');

  const [generatedQr, setGeneratedQr] = useState<string | null>(null);
  const [generatedError, setGeneratedError] = useState(false);

  useEffect(() => {
    if (initialQrDataUrl || !lookupCode) return;
    let active = true;
    const verifyUrl = buildVoucherVerifyUrl(lookupCode, qrOrigin);

    QRCode.toDataURL(verifyUrl, {
      width: 240,
      margin: 1,
      color: {
        dark: '#141413',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (!active) return;
        setGeneratedQr(url);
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

  const isEn = lang === 'en';
  const isPaymentVoucher = voucherType === 'bon_paiement';
  const title = isPaymentVoucher
    ? isEn
      ? 'Payment Voucher'
      : 'Bon de paiement'
    : isEn
      ? 'Reservation Confirmation Voucher'
      : 'Bon de confirmation de réservation';

  const subtitle = isPaymentVoucher
    ? isEn
      ? 'Present this QR code on site to complete your express payment.'
      : 'Présentez ce QR code sur place pour effectuer votre paiement express.'
    : isEn
      ? 'Your booking is confirmed. Present this QR code upon arrival.'
      : 'Votre réservation est confirmée. Présentez ce QR code à votre arrivée.';

  const paymentChoice = reservation.paymentChoice || 'express';
  const paymentLabel =
    paymentChoice === 'carte'
      ? `${isEn ? 'Bank card' : 'Carte bancaire'}${
          reservation.paymentCardBrand ? ` (${CARD_BRAND_LABELS[reservation.paymentCardBrand]})` : ''
        }${reservation.paymentCardLast4 ? ` •••• ${reservation.paymentCardLast4}` : ''}`
      : paymentChoice === 'mobile_money'
        ? `Mobile Money${
            reservation.paymentMobileProvider
              ? ` (${MOBILE_MONEY_LABELS[reservation.paymentMobileProvider]})`
              : ''
          }`
        : paymentChoice === 'express'
          ? isEn
            ? 'Express payment (on-site)'
            : RESERVATION_PAYMENT_LABELS.express
          : isEn
            ? 'Online payment'
            : RESERVATION_PAYMENT_LABELS.en_ligne;

  return (
    <div className="receipt-print-area rounded-2xl border border-[#2E2C28] bg-[#FAF8F4] p-5 text-[#141413] shadow-inner">
      <div className="text-center">
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-amber-700">
          {restaurant?.name || "Jemi's Cuisine"}
        </p>
        <h3 className="mt-1 font-serif text-xl font-bold text-[#141413]">{title}</h3>
        <p className="mt-1 text-xs text-[#5E5850]">{subtitle}</p>
      </div>

      <div className="my-5 flex flex-col items-center justify-center rounded-xl border border-dashed border-amber-700/40 bg-white p-4">
        {qrDataUrl && !qrError ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={qrDataUrl}
            alt={lookupCode}
            className="h-44 w-44 rounded-lg border border-[#E5E0D8] p-1"
          />
        ) : (
          <div className="flex h-44 w-44 flex-col items-center justify-center rounded-lg border border-dashed border-[#D6CEC2] bg-[#FAF8F4] text-[#7A7165]">
            <QrCode className="h-8 w-8 text-amber-700" />
            <span className="mt-2 px-3 text-center text-[11px]">
              {qrError
                ? isEn
                  ? 'Show the code below to staff'
                  : 'Présentez le code ci-dessous au personnel'
                : isEn
                  ? 'Generating QR…'
                  : 'Génération du QR…'}
            </span>
          </div>
        )}
        <div className="mt-3 text-center">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-[#7A7165]">
            {isEn ? 'Unique voucher ID' : 'Identifiant unique du bon'}
          </p>
          <p className="mt-0.5 font-mono text-sm font-bold tracking-wider text-[#141413]">
            {lookupCode}
          </p>
          <p className="mt-1 text-[10px] text-[#7A7165]">
            {isEn ? 'Scan to display this exact voucher' : 'Scannez pour afficher exactement ce bon'}
          </p>
        </div>
      </div>

      <div className="space-y-2 rounded-xl bg-[#F2EEE8] p-3.5 text-xs text-[#2E2A24]">
        <div className="flex items-center justify-between gap-2">
          <span className="font-semibold text-[#6A6258]">{isEn ? 'Ref' : 'Réf.'}</span>
          <span className="font-mono font-bold">{reservation.reservationCode}</span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="font-semibold text-[#6A6258]">{isEn ? 'Guest' : 'Client'}</span>
          <span className="font-bold">{reservation.customerName}</span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1 font-semibold text-[#6A6258]">
            <Calendar className="h-3.5 w-3.5 text-amber-700" />
            {isEn ? 'Date' : 'Date'}
          </span>
          <span className="font-semibold">{reservation.date}</span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1 font-semibold text-[#6A6258]">
            <Clock className="h-3.5 w-3.5 text-amber-700" />
            {isEn ? 'Time' : 'Heure'}
          </span>
          <span className="font-semibold">{reservation.time}</span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1 font-semibold text-[#6A6258]">
            <Users className="h-3.5 w-3.5 text-amber-700" />
            {isEn ? 'Party' : 'Couverts'}
          </span>
          <span className="font-semibold">
            {reservation.partySize} {isEn ? 'guest(s)' : 'pers.'}
          </span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1 font-semibold text-[#6A6258]">
            <MapPin className="h-3.5 w-3.5 text-amber-700" />
            {isEn ? 'Area' : 'Espace'}
          </span>
          <span className="font-semibold">{reservation.zone}</span>
        </div>
        <div className="flex items-center justify-between gap-2 border-t border-[#DED7CC] pt-2">
          <span className="flex items-center gap-1 font-semibold text-[#6A6258]">
            <CreditCard className="h-3.5 w-3.5 text-amber-700" />
            {isEn ? 'Payment' : 'Paiement'}
          </span>
          <span className="text-right font-semibold">{paymentLabel}</span>
        </div>
        {paymentChoice === 'mobile_money' && reservation.paymentMobilePhone && (
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="text-[#6A6258]">{isEn ? 'Mobile no.' : 'N° Mobile Money'}</span>
            <span className="font-mono font-medium">{reservation.paymentMobilePhone}</span>
          </div>
        )}
        {paymentChoice === 'mobile_money' && reservation.paymentMobileReference && (
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="text-[#6A6258]">{isEn ? 'Ref.' : 'Réf. transaction'}</span>
            <span className="font-mono font-medium break-all text-right">
              {reservation.paymentMobileReference}
            </span>
          </div>
        )}
        {paymentChoice === 'carte' && reservation.paymentCardHolder && (
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="text-[#6A6258]">{isEn ? 'Cardholder' : 'Titulaire'}</span>
            <span className="font-medium text-right">{reservation.paymentCardHolder}</span>
          </div>
        )}
        {reservation.assignedWaiterName && (
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1 font-semibold text-[#6A6258]">
              <UserCheck className="h-3.5 w-3.5 text-emerald-700" />
              {isEn ? 'Waiter' : 'Serveur'}
            </span>
            <span className="font-bold text-emerald-800">
              {reservation.assignedWaiterName}
            </span>
          </div>
        )}
        <div className="flex items-center justify-between gap-2 border-t border-[#DED7CC] pt-2">
          <span className="flex items-center gap-1 font-semibold text-emerald-800">
            <CheckCircle2 className="h-3.5 w-3.5" />
            {isEn ? 'Status' : 'Statut'}
          </span>
          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-800">
            {isPaymentVoucher
              ? isEn
                ? 'Pending on-site payment'
                : 'À régler sur place'
              : isEn
                ? 'Confirmed'
                : 'Confirmée'}
          </span>
        </div>
      </div>

      {reservation.responseNote && (
        <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-2.5 text-[11px] text-amber-900">
          {reservation.responseNote}
        </p>
      )}

      <p className="mt-3 text-center text-[10px] text-[#7A7165]">
        {restaurant?.address || 'Galerie La Fontaine, Gombe, Kinshasa'}
        {restaurant?.phone ? ` · ${restaurant.phone}` : ''}
      </p>
    </div>
  );
}

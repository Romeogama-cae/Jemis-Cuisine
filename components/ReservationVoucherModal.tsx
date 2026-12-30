'use client';

import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  MapPin,
  Printer,
  QrCode,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import {
  RESERVATION_PAYMENT_LABELS,
  type ReservationRequest,
  type RestaurantConfig,
  type SiteLanguage,
} from '@/lib/types';

interface ReservationVoucherModalProps {
  reservation: ReservationRequest | null;
  restaurant?: RestaurantConfig | null;
  lang?: SiteLanguage;
  onClose: () => void;
}

export function ReservationVoucherModal({
  reservation,
  restaurant,
  lang = 'fr',
  onClose,
}: ReservationVoucherModalProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [qrError, setQrError] = useState(false);

  const voucherCode = reservation?.voucherCode || null;
  const reservationCode = reservation?.reservationCode || null;
  const voucherType =
    reservation?.voucherType ||
    (reservation?.paymentChoice === 'express' ? 'bon_paiement' : 'bon_confirmation');

  useEffect(() => {
    if (!reservation || !voucherCode) return;
    let active = true;
    const payload = JSON.stringify({
      app: 'jemis_cuisine',
      type: voucherType,
      voucherCode,
      reservationCode,
      customer: reservation.customerName,
      date: reservation.date,
      time: reservation.time,
      partySize: reservation.partySize,
      waiter: reservation.assignedWaiterName || null,
    });

    QRCode.toDataURL(payload, {
      width: 240,
      margin: 1,
      color: {
        dark: '#141413',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (!active) return;
        setQrDataUrl(url);
        setQrError(false);
      })
      .catch(() => {
        if (!active) return;
        setQrError(true);
      });

    return () => {
      active = false;
    };
  }, [reservation, voucherCode, reservationCode, voucherType]);

  if (!reservation) return null;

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
    paymentChoice === 'express'
      ? isEn
        ? 'Express payment (on-site)'
        : RESERVATION_PAYMENT_LABELS.express
      : paymentChoice === 'en_ligne'
        ? isEn
          ? 'Online payment'
          : RESERVATION_PAYMENT_LABELS.en_ligne
        : RESERVATION_PAYMENT_LABELS.mobile_money;

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="w-full max-w-md overflow-hidden rounded-3xl border border-[#2C2A27] bg-[#161513] text-[#F5F1EB] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#2C2A27] px-5 py-4 print:hidden">
          <div className="flex items-center gap-2 text-sm font-bold text-amber-400">
            <QrCode className="h-4 w-4" />
            <span>{title}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? 'Close' : 'Fermer'}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#322F2B] bg-[#1F1E1B] text-[#B8AFA4] hover:border-amber-500/40 hover:text-amber-300"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[75vh] overflow-y-auto p-5">
          <div className="rounded-2xl border border-[#2E2C28] bg-[#FAF8F4] p-5 text-[#141413] shadow-inner">
            <div className="text-center">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-amber-700">
                {restaurant?.name || "Jemi's Cuisine"}
              </p>
              <h3 className="mt-1 font-serif text-xl font-bold text-[#141413]">{title}</h3>
              <p className="mt-1 text-xs text-[#5C554C]">{subtitle}</p>
            </div>

            <div className="my-4 flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#D6CFC4] bg-white p-4">
              {qrDataUrl && !qrError ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={qrDataUrl}
                  alt={voucherCode || 'QR Code'}
                  className="h-44 w-44 rounded-lg"
                />
              ) : (
                <div className="flex h-44 w-44 flex-col items-center justify-center gap-2 rounded-lg bg-[#F4F1EC] text-xs text-[#6B645B]">
                  <QrCode className="h-8 w-8 text-amber-700" />
                  <span>
                    {qrError
                      ? isEn
                        ? 'QR unavailable'
                        : 'QR indisponible'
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
                  {voucherCode || reservation.reservationCode}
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
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-[#2C2A27] px-5 py-4 print:hidden">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#322F2B] bg-[#1F1E1B] px-4 py-2 text-xs font-semibold text-[#D6CEC2] hover:bg-[#2A2824]"
          >
            {isEn ? 'Close' : 'Fermer'}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-[#141413] hover:bg-amber-400"
          >
            <Printer className="h-3.5 w-3.5" />
            {isEn ? 'Print voucher' : 'Imprimer le bon'}
          </button>
        </div>
      </div>
    </div>
  );
}

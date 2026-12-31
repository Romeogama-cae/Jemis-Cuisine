'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Download, Printer, QrCode, X } from 'lucide-react';
import type { ReservationRequest, RestaurantConfig, SiteLanguage } from '@/lib/types';
import { downloadVoucherPdf } from '@/lib/pdf-export';
import { VoucherCard } from '@/components/VoucherCard';

interface ReservationVoucherModalProps {
  reservation: ReservationRequest | null;
  restaurant?: RestaurantConfig | null;
  lang?: SiteLanguage;
  autoPrint?: boolean;
  onClose: () => void;
}

export function ReservationVoucherModal({
  reservation,
  restaurant,
  lang = 'fr',
  autoPrint = false,
  onClose,
}: ReservationVoucherModalProps) {
  const [pdfBusy, setPdfBusy] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const printedRef = useRef(false);

  useEffect(() => {
    if (!reservation || !autoPrint || printedRef.current) return;
    printedRef.current = true;
    const timer = window.setTimeout(() => {
      window.print();
    }, 350);
    return () => window.clearTimeout(timer);
  }, [reservation, autoPrint]);

  if (!reservation) return null;

  const isEn = lang === 'en';
  const voucherType =
    reservation.voucherType ||
    (reservation.paymentChoice === 'express' ? 'bon_paiement' : 'bon_confirmation');
  const isPaymentVoucher = voucherType === 'bon_paiement';
  const title = isPaymentVoucher
    ? isEn
      ? 'Payment Voucher'
      : 'Bon de paiement'
    : isEn
      ? 'Reservation Confirmation Voucher'
      : 'Bon de confirmation de réservation';

  const handleDownloadPdf = async () => {
    setPdfBusy(true);
    setPdfError(null);
    try {
      await downloadVoucherPdf(reservation, restaurant, lang);
    } catch {
      setPdfError(
        isEn
          ? 'Unable to generate PDF. Please try again.'
          : 'Impossible de générer le PDF. Veuillez réessayer.'
      );
    } finally {
      setPdfBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="w-full max-w-md overflow-hidden border border-white/[0.14] bg-[#151412] text-[#F4EFE6] shadow-2xl shadow-black/70">
        <div className="no-print flex items-center justify-between border-b border-white/[0.08] px-6 py-4">
          <div className="flex items-center gap-2.5 text-[11px] uppercase tracking-[0.2em] font-semibold text-[#F59B0A]">
            <QrCode className="h-4 w-4" />
            <span>{title}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? 'Close' : 'Fermer'}
            className="flex h-9 w-9 items-center justify-center border border-white/[0.12] text-[#ABA295] hover:border-white/35 hover:text-[#F4EFE6] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[75vh] overflow-y-auto p-5">
          <VoucherCard reservation={reservation} restaurant={restaurant} lang={lang} />
        </div>

        {pdfError && (
          <div className="no-print px-6 py-2 bg-[#331819] border-t border-[#991B1B]/60 text-xs text-[#FECACA]">
            {pdfError}
          </div>
        )}

        <div className="no-print grid grid-cols-3 gap-2 border-t border-white/[0.08] bg-[#0E0D0C] px-5 py-4">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] border border-white/[0.16] px-3 text-[10px] uppercase tracking-[0.12em] font-medium text-[#F4EFE6] hover:border-white/40 transition-colors cursor-pointer"
          >
            {isEn ? 'Close' : 'Fermer'}
          </button>
          <button
            type="button"
            disabled={pdfBusy}
            onClick={handleDownloadPdf}
            className="min-h-[42px] border border-[#F59B0A]/50 px-3 text-[10px] uppercase tracking-[0.12em] font-semibold text-[#F7B733] hover:bg-[#F59B0A]/10 inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            {pdfBusy ? '…' : 'PDF'}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="btn-gold min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3 text-[10px] uppercase tracking-[0.12em] font-semibold cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5" />
            {isEn ? 'Print' : 'Imprimer'}
          </button>
        </div>
      </div>
    </div>
  );
}

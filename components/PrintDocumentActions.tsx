'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Download, Printer } from 'lucide-react';
import type { Order, ReservationRequest, RestaurantConfig, SiteLanguage } from '@/lib/types';
import { downloadReceiptPdf, downloadVoucherPdf } from '@/lib/pdf-export';

interface PrintDocumentActionsProps {
  accentColor?: string;
  printLabel?: string;
  pdfLabel?: string;
  homeLabel?: string;
  receipt?: { order: Order; restaurant: RestaurantConfig; qrOrigin?: string; lang?: SiteLanguage };
  voucher?: {
    reservation: ReservationRequest;
    restaurant?: RestaurantConfig | null;
    qrOrigin?: string;
    lang?: SiteLanguage;
  };
}

export function PrintDocumentActions({
  accentColor = '#F59B0A',
  printLabel = 'Imprimer',
  pdfLabel = 'PDF',
  homeLabel = 'Retour à l’accueil',
  receipt,
  voucher,
}: PrintDocumentActionsProps) {
  const [pdfBusy, setPdfBusy] = useState(false);

  const handlePdf = async () => {
    setPdfBusy(true);
    try {
      if (receipt) {
        await downloadReceiptPdf(
          receipt.order,
          receipt.restaurant,
          receipt.lang || 'fr',
          receipt.qrOrigin
        );
      } else if (voucher) {
        await downloadVoucherPdf(
          voucher.reservation,
          voucher.restaurant,
          voucher.lang || 'fr',
          voucher.qrOrigin
        );
      }
    } finally {
      setPdfBusy(false);
    }
  };

  return (
    <div className="no-print flex flex-wrap items-center justify-center gap-2.5 pt-4">
      <Link
        href="/"
        className="min-h-[42px] px-4 border border-white/20 text-[#F4EFE6] text-[11px] uppercase tracking-[0.14em] font-medium inline-flex items-center gap-2 hover:border-white/45 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        {homeLabel}
      </Link>
      {(receipt || voucher) && (
        <button
          type="button"
          disabled={pdfBusy}
          onClick={handlePdf}
          className="min-h-[42px] px-5 border border-[#F59B0A]/60 text-[#F7B733] hover:bg-[#F59B0A]/10 text-[11px] uppercase tracking-[0.14em] font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
        >
          <Download className="w-4 h-4" />
          {pdfBusy ? '…' : pdfLabel}
        </button>
      )}
      <button
        type="button"
        onClick={() => window.print()}
        className="min-h-[42px] px-5 text-[#121110] text-[11px] uppercase tracking-[0.14em] font-semibold inline-flex items-center gap-2 transition-opacity hover:opacity-90 cursor-pointer"
        style={{ backgroundColor: accentColor }}
      >
        <Printer className="w-4 h-4" />
        {printLabel}
      </button>
    </div>
  );
}

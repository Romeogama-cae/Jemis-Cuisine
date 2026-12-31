'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Download, Printer, X } from 'lucide-react';
import type { Order, RestaurantConfig, SiteLanguage } from '@/lib/types';
import { downloadReceiptPdf } from '@/lib/pdf-export';
import { ReceiptCard } from '@/components/ReceiptCard';

interface ReceiptModalProps {
  order: Order;
  restaurant: RestaurantConfig;
  onClose: () => void;
  title?: string;
  lang?: SiteLanguage;
  autoPrint?: boolean;
}

export function ReceiptModal({
  order,
  restaurant,
  onClose,
  title,
  lang = 'fr',
  autoPrint = false,
}: ReceiptModalProps) {
  const isEn = lang === 'en';
  const heading = title || (isEn ? 'Invoice / Receipt' : 'Aperçu du reçu');
  const [pdfBusy, setPdfBusy] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const printedRef = useRef(false);

  useEffect(() => {
    if (!autoPrint || printedRef.current) return;
    printedRef.current = true;
    const timer = window.setTimeout(() => {
      window.print();
    }, 350);
    return () => window.clearTimeout(timer);
  }, [autoPrint]);

  const handleDownloadPdf = async () => {
    setPdfBusy(true);
    setPdfError(null);
    try {
      await downloadReceiptPdf(order, restaurant, lang);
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
    <div className="fixed inset-0 z-[120] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white max-w-sm w-full border border-[#D8D2C8] shadow-2xl shadow-black/50 overflow-hidden flex flex-col max-h-[92vh]">
        <div className="no-print flex items-center justify-between px-5 py-4 border-b border-[#E6E2DC] bg-[#FAF8F4]">
          <h3 className="font-display font-medium text-lg text-[#171614]">{heading}</h3>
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
          <ReceiptCard order={order} restaurant={restaurant} lang={lang} />
        </div>

        {pdfError && (
          <div className="no-print px-5 py-2 bg-[#FEF2F2] border-t border-[#FECACA] text-xs text-[#991B1B]">
            {pdfError}
          </div>
        )}

        <div className="no-print p-4 border-t border-[#E6E2DC] bg-[#FAF8F4] grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] px-2 border border-[#C7C1B8] text-[10px] uppercase tracking-[0.12em] font-medium text-[#171614] hover:bg-[#EFEAE2] transition-colors cursor-pointer"
          >
            {isEn ? 'Close' : 'Fermer'}
          </button>
          <button
            type="button"
            disabled={pdfBusy}
            onClick={handleDownloadPdf}
            className="min-h-[42px] px-2 border border-[#171614] text-[10px] uppercase tracking-[0.12em] font-semibold text-[#171614] hover:bg-[#EFEAE2] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            {pdfBusy ? '…' : 'PDF'}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[42px] px-2 text-[10px] uppercase tracking-[0.12em] font-semibold text-[#121110] inline-flex items-center justify-center gap-1.5 transition-opacity hover:opacity-90 cursor-pointer"
            style={{ backgroundColor: restaurant.accentColor || '#F59B0A' }}
          >
            <Printer className="w-3.5 h-3.5" />
            {isEn ? 'Print' : 'Imprimer'}
          </button>
        </div>
      </div>
    </div>
  );
}

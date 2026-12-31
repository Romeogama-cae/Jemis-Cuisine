import React from 'react';
import Link from 'next/link';
import { headers } from 'next/headers';
import QRCode from 'qrcode';
import { FileQuestion, ArrowLeft } from 'lucide-react';
import { findReservationByVoucherCode, getPublicRestaurantPayload } from '@/lib/server/store';
import { buildVoucherVerifyUrl } from '@/lib/public-url';
import { VoucherCard } from '@/components/VoucherCard';
import { PrintDocumentActions } from '@/components/PrintDocumentActions';

export const dynamic = 'force-dynamic';

async function resolveServerOrigin(): Promise<string> {
  if (process.env.APP_URL && /^https?:\/\//i.test(process.env.APP_URL)) {
    return process.env.APP_URL.replace(/\/$/, '');
  }
  const h = await headers();
  const proto = h.get('x-forwarded-proto') || 'https';
  const host = h.get('x-forwarded-host') || h.get('host') || 'localhost:3000';
  return `${proto}://${host}`;
}

export default async function ScannedVoucherPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const decoded = decodeURIComponent(code || '').trim();
  const { restaurant } = getPublicRestaurantPayload();
  const reservation = findReservationByVoucherCode(decoded);

  if (!reservation) {
    return (
      <main className="min-h-screen bg-[#0E0D0C] text-[#F4EFE6] flex items-center justify-center p-6">
        <div className="max-w-sm w-full border border-white/[0.12] bg-[#151412] p-8 text-center space-y-4">
          <FileQuestion className="w-10 h-10 text-[#F59B0A] mx-auto" />
          <h1 className="font-display text-2xl font-medium">Bon introuvable</h1>
          <p className="text-sm text-[#ABA295] leading-relaxed">
            Aucun bon de réservation ou de paiement ne correspond au code{' '}
            <span className="font-mono-tabular text-[#F4EFE6]">{decoded || '—'}</span>.
          </p>
          <Link
            href="/"
            className="btn-gold inline-flex items-center justify-center gap-2 min-h-[44px] px-6 text-[11px] uppercase tracking-[0.16em] font-semibold"
          >
            <ArrowLeft className="w-4 h-4" />
            Retour à l’accueil
          </Link>
        </div>
      </main>
    );
  }

  const origin = await resolveServerOrigin();
  const lookupCode = reservation.voucherCode || reservation.reservationCode;
  const verifyUrl = buildVoucherVerifyUrl(lookupCode, origin);
  const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
    width: 240,
    margin: 1,
    color: {
      dark: '#141413',
      light: '#FFFFFF',
    },
  });

  const isPaymentVoucher =
    (reservation.voucherType ||
      (reservation.paymentChoice === 'express' ? 'bon_paiement' : 'bon_confirmation')) ===
    'bon_paiement';

  return (
    <main className="min-h-screen bg-[#0E0D0C] text-[#F4EFE6] py-8 px-4 flex flex-col items-center justify-center">
      <div className="w-full max-w-md space-y-3">
        <div className="no-print text-center space-y-1 pb-1">
          <p className="text-[10px] uppercase tracking-[0.26em] text-[#F59B0A]">
            {restaurant.name}
          </p>
          <h1 className="font-display text-xl text-[#F4EFE6]">
            {isPaymentVoucher ? 'Bon de paiement vérifié' : 'Bon de confirmation vérifié'}
          </h1>
        </div>

        <div className="border border-white/[0.14] bg-[#151412] p-5 shadow-2xl shadow-black/70">
          <VoucherCard
            reservation={reservation}
            restaurant={restaurant}
            initialQrDataUrl={qrDataUrl}
            qrOrigin={origin}
          />
        </div>

        <PrintDocumentActions
          accentColor={restaurant.accentColor || '#F59B0A'}
          printLabel="Imprimer"
          pdfLabel="PDF"
          homeLabel="Accueil"
          voucher={{ reservation, restaurant, qrOrigin: origin, lang: 'fr' }}
        />
      </div>
    </main>
  );
}

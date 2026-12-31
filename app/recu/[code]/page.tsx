import React from 'react';
import Link from 'next/link';
import { headers } from 'next/headers';
import QRCode from 'qrcode';
import { FileQuestion, ArrowLeft } from 'lucide-react';
import { findOrderByReceiptOrCode, getPublicRestaurantPayload } from '@/lib/server/store';
import { buildReceiptVerifyUrl } from '@/lib/public-url';
import { ReceiptCard } from '@/components/ReceiptCard';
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

export default async function ScannedReceiptPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const decoded = decodeURIComponent(code || '').trim();
  const { restaurant } = getPublicRestaurantPayload();
  const order = findOrderByReceiptOrCode(decoded);

  if (!order) {
    return (
      <main className="min-h-screen bg-[#0E0D0C] text-[#F4EFE6] flex items-center justify-center p-6">
        <div className="max-w-sm w-full border border-white/[0.12] bg-[#151412] p-8 text-center space-y-4">
          <FileQuestion className="w-10 h-10 text-[#F59B0A] mx-auto" />
          <h1 className="font-display text-2xl font-medium">Reçu introuvable</h1>
          <p className="text-sm text-[#ABA295] leading-relaxed">
            Aucun reçu ne correspond au code{' '}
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
  const lookupCode = order.receiptNumber || order.orderCode;
  const verifyUrl = buildReceiptVerifyUrl(lookupCode, origin);
  const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
    width: 220,
    margin: 1,
    color: {
      dark: '#171614',
      light: '#FFFFFF',
    },
  });

  return (
    <main className="min-h-screen bg-[#0E0D0C] text-[#F4EFE6] py-8 px-4 flex flex-col items-center justify-center">
      <div className="w-full max-w-sm space-y-3">
        <div className="no-print text-center space-y-1 pb-1">
          <p className="text-[10px] uppercase tracking-[0.26em] text-[#F59B0A]">
            {restaurant.name}
          </p>
          <h1 className="font-display text-xl text-[#F4EFE6]">
            Reçu officiel vérifié
          </h1>
        </div>

        <div className="bg-white border border-[#D8D2C8] p-5 shadow-2xl shadow-black/60">
          <ReceiptCard
            order={order}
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
          receipt={{ order, restaurant, qrOrigin: origin, lang: 'fr' }}
        />
      </div>
    </main>
  );
}

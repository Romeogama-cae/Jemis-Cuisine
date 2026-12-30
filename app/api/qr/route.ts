import { NextRequest, NextResponse } from 'next/server';
import QRCode from 'qrcode';
import { getStore } from '@/lib/server/store';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const code = (req.nextUrl.searchParams.get('code') || '').trim().toUpperCase();
  const table = getStore().tables.find((t) => t.code.toUpperCase() === code && t.isActive);
  if (!table) {
    return NextResponse.json({ error: 'Table introuvable.' }, { status: 404 });
  }

  const proto = req.headers.get('x-forwarded-proto') || 'https';
  const host = req.headers.get('x-forwarded-host') || req.headers.get('host') || 'localhost:3000';
  const baseUrl = (process.env.APP_URL && process.env.APP_URL.startsWith('http'))
    ? process.env.APP_URL.replace(/\/$/, '')
    : `${proto}://${host}`;
  const targetUrl = `${baseUrl}/t/${encodeURIComponent(table.code)}`;

  try {
    const svg = await QRCode.toString(targetUrl, {
      type: 'svg',
      width: 280,
      margin: 2,
      color: {
        dark: '#171614',
        light: '#FFFFFF',
      },
    });
    return new NextResponse(svg, {
      headers: {
        'Content-Type': 'image/svg+xml; charset=utf-8',
        'Cache-Control': 'public, max-age=300',
      },
    });
  } catch (err) {
    console.error('[api/qr]', err);
    return NextResponse.json({ error: 'Impossible de générer le QR code.' }, { status: 500 });
  }
}

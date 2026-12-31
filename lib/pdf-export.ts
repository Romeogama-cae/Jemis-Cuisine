import type { Order, ReservationRequest, RestaurantConfig, SiteLanguage } from '@/lib/types';
import {
  CARD_BRAND_LABELS,
  formatDateTimeFr,
  formatMoney,
  formatOrderDestination,
  MOBILE_MONEY_LABELS,
  RESERVATION_PAYMENT_LABELS,
} from '@/lib/types';
import { buildReceiptVerifyUrl, buildVoucherVerifyUrl } from '@/lib/public-url';

function sanitizeFilename(input: string): string {
  return (input || 'document')
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase();
}

/** Normalise les caractères spéciaux (espaces insécables fines, apostrophes typographiques) pour les polices Helvetica/Courier de jsPDF. */
function pdfText(value: string | null | undefined): string {
  if (!value) return '';
  return String(value)
    .replace(/[\u202f\u00a0]/g, ' ')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u2022/g, '*')
    .replace(/≈/g, '~');
}

function getPaymentMethodLabel(order: Order, isEn: boolean): string {
  if (!order.payment) return '';
  if (order.payment.method === 'carte') {
    return `${isEn ? 'Bank card' : 'Carte bancaire'}${
      order.payment.cardBrand ? ` (${CARD_BRAND_LABELS[order.payment.cardBrand]})` : ''
    }`;
  }
  if (order.payment.method === 'especes') {
    return isEn ? 'Express (on-site / cash)' : 'Express (sur place / espèces)';
  }
  return `Mobile Money${
    order.payment.mobileProvider ? ` (${MOBILE_MONEY_LABELS[order.payment.mobileProvider]})` : ''
  }`;
}

/**
 * Génère et télécharge un reçu thermal 80mm au format PDF vectoriel
 * avec QR code scannable pointant vers /recu/[code].
 */
export async function downloadReceiptPdf(
  order: Order,
  restaurant: RestaurantConfig,
  lang: SiteLanguage = 'fr',
  qrOrigin?: string | null
): Promise<void> {
  const [{ jsPDF }, QRCode] = await Promise.all([import('jspdf'), import('qrcode')]);
  const isEn = lang === 'en';
  const lookupCode = order.receiptNumber || order.orderCode;
  const verifyUrl = buildReceiptVerifyUrl(lookupCode, qrOrigin);

  const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
    width: 300,
    margin: 1,
    color: { dark: '#171614', light: '#FFFFFF' },
  });

  const width = 80;
  const margin = 5;
  const contentW = width - margin * 2;
  const lineH = 3.8;

  const scratch = new jsPDF({ orientation: 'portrait', unit: 'mm', format: [width, 200] });
  const wrapText = (text: string, maxW: number, fontSize = 8, bold = false): string[] => {
    scratch.setFont('courier', bold ? 'bold' : 'normal');
    scratch.setFontSize(fontSize);
    return scratch.splitTextToSize(pdfText(text), maxW) as string[];
  };

  let estH = 14;
  estH += 6;
  if (restaurant.address) estH += wrapText(restaurant.address, contentW, 7.2).length * 3.3;
  if (restaurant.phone) estH += 3.6;
  estH += 9;

  const metaRows: [string, string][] = [
    [isEn ? 'Receipt' : 'Reçu', order.receiptNumber || (isEn ? 'Provisional' : 'Provisoire')],
    [isEn ? 'Order' : 'Commande', order.orderCode],
    ['Date', formatDateTimeFr(order.paidAt || order.createdAt)],
    ['Type', formatOrderDestination(order)],
  ];
  if (order.fulfillment !== 'sur_place' && order.customerPhone) {
    metaRows.push([isEn ? 'Phone' : 'Téléphone', order.customerPhone]);
  }
  if (order.validatedByName) {
    metaRows.push([isEn ? 'Waiter' : 'Serveur', order.validatedByName]);
  }
  if (order.driverName) {
    metaRows.push([
      isEn ? 'Driver' : 'Livreur',
      `${order.driverName}${order.driverPhone ? ` (${order.driverPhone})` : ''}`,
    ]);
  }
  if (order.notes) {
    metaRows.push(['Note', order.notes]);
  }

  for (const [, val] of metaRows) {
    estH += Math.max(1, wrapText(val, contentW * 0.62, 7.5).length) * lineH;
  }
  estH += 5;

  for (const item of order.items) {
    estH += Math.max(1, wrapText(`${item.quantity}x ${item.name}`, contentW - 18, 7.5).length) * lineH;
    if (item.note) {
      estH += wrapText(`Note : ${item.note}`, contentW - 4, 6.8).length * 3.1;
    }
    estH += 0.8;
  }
  estH += 5;

  estH += 6;
  if (order.currency === 'USD' && restaurant.usdRateFc > 0) estH += 4;
  if (order.payment) {
    estH += wrapText(getPaymentMethodLabel(order, isEn), contentW * 0.62, 7.5).length * lineH;
    if (order.payment.method === 'carte' && order.payment.cardLast4) estH += lineH;
    if (order.payment.method === 'carte' && order.payment.cardHolder) estH += lineH;
    if (order.payment.method === 'especes' && order.payment.amountTenderedMinor !== null) {
      estH += lineH * 2;
    }
    if (order.payment.method === 'mobile_money' && order.payment.mobilePhone) estH += lineH;
    if (order.payment.method === 'mobile_money' && order.payment.mobileReference) {
      estH += wrapText(order.payment.mobileReference, contentW * 0.62, 7.5).length * lineH;
    }
    estH += lineH;
  }
  if (order.status === 'annulee' && order.cancellation) {
    estH +=
      wrapText(
        `${isEn ? 'ORDER CANCELLED' : 'COMMANDE ANNULÉE'} - ${order.cancellation.reason} (${order.cancellation.authorName})`,
        contentW,
        7.2,
        true
      ).length *
        3.6 +
      4;
  }

  estH += 44;
  if (restaurant.receiptFooter) {
    estH += wrapText(restaurant.receiptFooter, contentW, 7).length * 3.3;
  }
  estH += 14;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: [width, Math.max(150, Math.ceil(estH))],
  });

  const drawDashedLine = (yPos: number) => {
    doc.setDrawColor(199, 193, 184);
    doc.setLineWidth(0.25);
    doc.setLineDashPattern([1.2, 1.2], 0);
    doc.line(margin, yPos, width - margin, yPos);
    doc.setLineDashPattern([], 0);
  };

  const drawKv = (label: string, value: string, yPos: number, boldValue = false): number => {
    doc.setFont('courier', 'normal');
    doc.setFontSize(7.4);
    doc.setTextColor(92, 85, 76);
    doc.text(pdfText(label), margin, yPos);

    doc.setFont('courier', boldValue ? 'bold' : 'normal');
    doc.setTextColor(23, 22, 20);
    const lines = doc.splitTextToSize(pdfText(value), contentW * 0.64) as string[];
    doc.text(lines, width - margin, yPos, { align: 'right' });
    return yPos + Math.max(1, lines.length) * lineH;
  };

  let y = 9;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(23, 22, 20);
  doc.text(pdfText(restaurant.name), width / 2, y, { align: 'center' });
  y += 5;

  doc.setFont('courier', 'normal');
  doc.setFontSize(7.2);
  doc.setTextColor(80, 74, 66);
  if (restaurant.address) {
    const addrLines = doc.splitTextToSize(pdfText(restaurant.address), contentW) as string[];
    doc.text(addrLines, width / 2, y, { align: 'center' });
    y += addrLines.length * 3.3;
  }
  if (restaurant.phone) {
    doc.text(pdfText(`${isEn ? 'Tel' : 'Tél'} : ${restaurant.phone}`), width / 2, y, {
      align: 'center',
    });
    y += 3.8;
  }

  y += 1;
  doc.setDrawColor(23, 22, 20);
  doc.setLineWidth(0.35);
  doc.rect(margin, y, contentW, 5.8);
  doc.setFont('courier', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(23, 22, 20);
  doc.text(
    isEn ? 'NON-STANDARDIZED DOCUMENT' : 'DOCUMENT NON NORMALISÉ',
    width / 2,
    y + 3.9,
    { align: 'center' }
  );
  y += 8.5;
  drawDashedLine(y);
  y += 4;

  for (const [label, val] of metaRows) {
    y = drawKv(label, val, y, label === 'Reçu' || label === 'Receipt');
  }
  y += 1.5;
  drawDashedLine(y);
  y += 4;

  for (const item of order.items) {
    const priceStr = pdfText(formatMoney(item.lineTotalMinor, order.currency));
    doc.setFont('courier', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(23, 22, 20);
    const nameLines = doc.splitTextToSize(
      pdfText(`${item.quantity}x ${item.name}`),
      contentW - 19
    ) as string[];
    doc.text(nameLines, margin, y);
    doc.text(priceStr, width - margin, y, { align: 'right' });
    y += Math.max(1, nameLines.length) * lineH;

    if (item.note) {
      doc.setFontSize(6.6);
      doc.setTextColor(100, 95, 87);
      const noteLines = doc.splitTextToSize(pdfText(`Note : ${item.note}`), contentW - 4) as string[];
      doc.text(noteLines, margin + 3, y - 0.5);
      y += noteLines.length * 3.1;
    }
    y += 0.6;
  }

  y += 1;
  drawDashedLine(y);
  y += 4.5;

  doc.setFont('courier', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(23, 22, 20);
  doc.text(
    order.status === 'payee'
      ? isEn
        ? 'Total paid'
        : 'Total payé'
      : isEn
        ? 'Total due'
        : 'Total commande',
    margin,
    y
  );
  doc.text(pdfText(formatMoney(order.totalMinor, order.currency)), width - margin, y, {
    align: 'right',
  });
  y += 4.2;

  if (order.currency === 'USD' && restaurant.usdRateFc > 0) {
    doc.setFont('courier', 'normal');
    doc.setFontSize(6.8);
    doc.setTextColor(100, 95, 87);
    const rateLabel = `${isEn ? 'FC equiv.' : 'Équivalent FC'} (${Math.round(restaurant.usdRateFc)} FC/$)`;
    const fcTotal = `${Math.round((order.totalMinor / 100) * restaurant.usdRateFc)} FC`;
    doc.text(pdfText(rateLabel), margin, y);
    doc.text(pdfText(fcTotal), width - margin, y, { align: 'right' });
    y += 3.8;
  }

  if (order.payment) {
    y = drawKv(isEn ? 'Method' : 'Mode', getPaymentMethodLabel(order, isEn), y);
    if (order.payment.method === 'carte' && order.payment.cardLast4) {
      y = drawKv(isEn ? 'Card' : 'Carte', `**** ${order.payment.cardLast4}`, y, true);
    }
    if (order.payment.method === 'carte' && order.payment.cardHolder) {
      y = drawKv(isEn ? 'Holder' : 'Titulaire', order.payment.cardHolder, y);
    }
    if (order.payment.method === 'especes' && order.payment.amountTenderedMinor !== null) {
      y = drawKv(
        isEn ? 'Tendered' : 'Reçu',
        formatMoney(order.payment.amountTenderedMinor, order.currency),
        y
      );
      y = drawKv(
        isEn ? 'Change due' : 'Monnaie rendue',
        formatMoney(order.payment.changeDueMinor || 0, order.currency),
        y,
        true
      );
    }
    if (order.payment.method === 'mobile_money' && order.payment.mobilePhone) {
      y = drawKv(isEn ? 'Phone' : 'Numéro', order.payment.mobilePhone, y);
    }
    if (order.payment.method === 'mobile_money' && order.payment.mobileReference) {
      y = drawKv(isEn ? 'Ref.' : 'Réf.', order.payment.mobileReference, y, true);
    }
    y = drawKv(isEn ? 'Cashier' : 'Caissier', order.payment.cashierName, y);
  }

  if (order.status === 'annulee' && order.cancellation) {
    y += 1.5;
    drawDashedLine(y);
    y += 3.8;
    doc.setFont('courier', 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(153, 27, 27);
    const cancelLines = doc.splitTextToSize(
      pdfText(
        `${isEn ? 'ORDER CANCELLED' : 'COMMANDE ANNULÉE'} - ${order.cancellation.reason} (${order.cancellation.authorName})`
      ),
      contentW
    ) as string[];
    doc.text(cancelLines, margin, y);
    y += cancelLines.length * 3.5;
  }

  y += 2;
  drawDashedLine(y);
  y += 4;

  const qrSize = 28;
  doc.addImage(qrDataUrl, 'PNG', (width - qrSize) / 2, y, qrSize, qrSize);
  y += qrSize + 4;

  doc.setFont('courier', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(23, 22, 20);
  doc.text(pdfText(lookupCode), width / 2, y, { align: 'center' });
  y += 3.4;

  doc.setFont('courier', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(100, 95, 87);
  doc.text(
    isEn ? 'Scan to display this exact receipt' : 'Scannez pour afficher exactement ce reçu',
    width / 2,
    y,
    { align: 'center' }
  );
  y += 4;
  drawDashedLine(y);
  y += 4;

  if (restaurant.receiptFooter) {
    doc.setFont('courier', 'normal');
    doc.setFontSize(6.8);
    doc.setTextColor(100, 95, 87);
    const footLines = doc.splitTextToSize(pdfText(restaurant.receiptFooter), contentW) as string[];
    doc.text(footLines, width / 2, y, { align: 'center' });
    y += footLines.length * 3.2;
  }
  doc.setFont('courier', 'bold');
  doc.setFontSize(6.8);
  doc.setTextColor(23, 22, 20);
  doc.text(isEn ? 'Non-standardized document' : 'Document non normalisé', width / 2, y + 1, {
    align: 'center',
  });

  doc.save(`recu-${sanitizeFilename(lookupCode)}.pdf`);
}

/**
 * Génère et télécharge un bon de réservation ou bon de paiement (format A5)
 * avec QR code scannable pointant vers /bon/[code].
 */
export async function downloadVoucherPdf(
  reservation: ReservationRequest,
  restaurant?: RestaurantConfig | null,
  lang: SiteLanguage = 'fr',
  qrOrigin?: string | null
): Promise<void> {
  const [{ jsPDF }, QRCode] = await Promise.all([import('jspdf'), import('qrcode')]);
  const isEn = lang === 'en';
  const lookupCode = reservation.voucherCode || reservation.reservationCode;
  const voucherType =
    reservation.voucherType ||
    (reservation.paymentChoice === 'express' ? 'bon_paiement' : 'bon_confirmation');
  const isPaymentVoucher = voucherType === 'bon_paiement';

  const verifyUrl = buildVoucherVerifyUrl(lookupCode, qrOrigin);
  const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
    width: 320,
    margin: 1,
    color: { dark: '#141413', light: '#FFFFFF' },
  });

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a5',
  });

  const pageW = doc.internal.pageSize.getWidth();
  const margin = 12;
  const cardW = pageW - margin * 2;

  doc.setFillColor(250, 248, 244);
  doc.roundedRect(margin, 10, cardW, 190, 4, 4, 'F');
  doc.setDrawColor(46, 44, 40);
  doc.setLineWidth(0.4);
  doc.roundedRect(margin, 10, cardW, 190, 4, 4, 'S');

  let y = 22;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(180, 83, 9);
  doc.text(pdfText((restaurant?.name || "Jemi's Cuisine").toUpperCase()), pageW / 2, y, {
    align: 'center',
  });
  y += 7;

  const title = isPaymentVoucher
    ? isEn
      ? 'Payment Voucher'
      : 'Bon de paiement'
    : isEn
      ? 'Reservation Confirmation Voucher'
      : 'Bon de confirmation de réservation';
  doc.setFont('times', 'bold');
  doc.setFontSize(17);
  doc.setTextColor(20, 20, 19);
  const titleLines = doc.splitTextToSize(pdfText(title), cardW - 14) as string[];
  doc.text(titleLines, pageW / 2, y, { align: 'center' });
  y += titleLines.length * 6.5;

  const subtitle = isPaymentVoucher
    ? isEn
      ? 'Present this QR code on site to complete your express payment.'
      : 'Présentez ce QR code sur place pour effectuer votre paiement express.'
    : isEn
      ? 'Your booking is confirmed. Present this QR code upon arrival.'
      : 'Votre réservation est confirmée. Présentez ce QR code à votre arrivée.';
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(94, 88, 80);
  const subLines = doc.splitTextToSize(pdfText(subtitle), cardW - 20) as string[];
  doc.text(subLines, pageW / 2, y, { align: 'center' });
  y += subLines.length * 4 + 4;

  const qrBoxX = margin + 10;
  const qrBoxW = cardW - 20;
  const qrBoxH = 66;
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(qrBoxX, y, qrBoxW, qrBoxH, 3, 3, 'F');
  doc.setDrawColor(180, 83, 9);
  doc.setLineDashPattern([1.5, 1.5], 0);
  doc.setLineWidth(0.35);
  doc.roundedRect(qrBoxX, y, qrBoxW, qrBoxH, 3, 3, 'S');
  doc.setLineDashPattern([], 0);

  const qrSize = 44;
  doc.addImage(qrDataUrl, 'PNG', (pageW - qrSize) / 2, y + 4.5, qrSize, qrSize);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.8);
  doc.setTextColor(122, 113, 101);
  doc.text(
    isEn ? 'UNIQUE VOUCHER ID' : 'IDENTIFIANT UNIQUE DU BON',
    pageW / 2,
    y + 53,
    { align: 'center' }
  );
  doc.setFont('courier', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(20, 20, 19);
  doc.text(pdfText(lookupCode), pageW / 2, y + 58, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.8);
  doc.setTextColor(122, 113, 101);
  doc.text(
    isEn ? 'Scan to display this exact voucher' : 'Scannez pour afficher exactement ce bon',
    pageW / 2,
    y + 62.5,
    { align: 'center' }
  );

  y += qrBoxH + 6;

  const paymentChoice = reservation.paymentChoice || 'express';
  const paymentLabel =
    paymentChoice === 'carte'
      ? `${isEn ? 'Bank card' : 'Carte bancaire'}${
          reservation.paymentCardBrand ? ` (${CARD_BRAND_LABELS[reservation.paymentCardBrand]})` : ''
        }${reservation.paymentCardLast4 ? ` **** ${reservation.paymentCardLast4}` : ''}`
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

  const rows: { label: string; value: string; mono?: boolean; green?: boolean }[] = [
    { label: isEn ? 'Ref' : 'Réf.', value: reservation.reservationCode, mono: true },
    { label: isEn ? 'Guest' : 'Client', value: reservation.customerName },
    { label: 'Date', value: reservation.date },
    { label: isEn ? 'Time' : 'Heure', value: reservation.time },
    {
      label: isEn ? 'Party' : 'Couverts',
      value: `${reservation.partySize} ${isEn ? 'guest(s)' : 'pers.'}`,
    },
    { label: isEn ? 'Area' : 'Espace', value: reservation.zone },
    { label: isEn ? 'Payment' : 'Paiement', value: paymentLabel },
  ];
  if (paymentChoice === 'mobile_money' && reservation.paymentMobilePhone) {
    rows.push({
      label: isEn ? 'Mobile no.' : 'N° Mobile Money',
      value: reservation.paymentMobilePhone,
      mono: true,
    });
  }
  if (paymentChoice === 'mobile_money' && reservation.paymentMobileReference) {
    rows.push({
      label: isEn ? 'Ref.' : 'Réf. transaction',
      value: reservation.paymentMobileReference,
      mono: true,
    });
  }
  if (paymentChoice === 'carte' && reservation.paymentCardHolder) {
    rows.push({
      label: isEn ? 'Cardholder' : 'Titulaire',
      value: reservation.paymentCardHolder,
    });
  }
  if (reservation.assignedWaiterName) {
    rows.push({
      label: isEn ? 'Waiter' : 'Serveur',
      value: reservation.assignedWaiterName,
      green: true,
    });
  }
  rows.push({
    label: isEn ? 'Status' : 'Statut',
    value: isPaymentVoucher
      ? isEn
        ? 'PENDING ON-SITE PAYMENT'
        : 'À RÉGLER SUR PLACE'
      : isEn
        ? 'CONFIRMED'
        : 'CONFIRMÉE',
    green: true,
  });

  const detailX = margin + 8;
  const detailW = cardW - 16;
  const rowH = 5.4;
  const detailH = rows.length * rowH + 6;
  doc.setFillColor(242, 238, 232);
  doc.roundedRect(detailX, y, detailW, detailH, 3, 3, 'F');

  let ry = y + 6;
  for (const row of rows) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(row.green ? 6 : 106, row.green ? 95 : 98, row.green ? 70 : 88);
    doc.text(pdfText(row.label), detailX + 5, ry);

    doc.setFont(row.mono ? 'courier' : 'helvetica', 'bold');
    doc.setFontSize(row.mono ? 8 : 8.4);
    doc.setTextColor(row.green ? 6 : 46, row.green ? 95 : 42, row.green ? 70 : 36);
    const valLines = doc.splitTextToSize(pdfText(row.value), detailW * 0.62) as string[];
    doc.text(valLines[0] || '', detailX + detailW - 5, ry, { align: 'right' });
    ry += rowH;
  }

  y += detailH + 4;

  if (reservation.responseNote) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.6);
    const noteLines = doc.splitTextToSize(pdfText(reservation.responseNote), detailW - 8) as string[];
    const noteH = Math.max(9, noteLines.length * 3.8 + 4);
    if (y + noteH < 185) {
      doc.setFillColor(255, 251, 235);
      doc.setDrawColor(253, 230, 138);
      doc.roundedRect(detailX, y, detailW, noteH, 2.5, 2.5, 'FD');
      doc.setTextColor(120, 53, 15);
      doc.text(noteLines, detailX + 4, y + 4.8);
    }
  }

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.6);
  doc.setTextColor(122, 113, 101);
  const foot = `${restaurant?.address || 'Galerie La Fontaine, Gombe, Kinshasa'}${
    restaurant?.phone ? ` - ${restaurant.phone}` : ''
  }`;
  doc.text(pdfText(foot), pageW / 2, 194, { align: 'center' });

  doc.save(`bon-${sanitizeFilename(lookupCode)}.pdf`);
}

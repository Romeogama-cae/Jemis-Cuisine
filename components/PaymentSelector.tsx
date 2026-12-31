'use client';

import React from 'react';
import Image from 'next/image';
import { Check, CreditCard, Lock, Smartphone, Wallet } from 'lucide-react';
import type { CardBrand, MobileMoneyProvider, SiteLanguage } from '@/lib/types';
import { PhoneInput } from '@/components/PhoneInput';

export type ElectronicPaymentMethod = 'mobile_money' | 'carte';
export type SelectablePaymentMethod = 'express' | 'mobile_money' | 'carte';

export interface PaymentDetailsValue {
  method: SelectablePaymentMethod;
  mobileProvider: MobileMoneyProvider;
  mobilePhone: string;
  mobileReference: string;
  cardBrand: CardBrand;
  cardNumber: string;
  cardExpiry: string;
  cardCvv: string;
  cardHolder: string;
}

export function createInitialPaymentDetails(
  defaultPhone = '',
  defaultHolder = '',
  defaultMethod: SelectablePaymentMethod = 'express'
): PaymentDetailsValue {
  return {
    method: defaultMethod,
    mobileProvider: 'mpesa',
    mobilePhone: defaultPhone,
    mobileReference: '',
    cardBrand: 'visa',
    cardNumber: '',
    cardExpiry: '',
    cardCvv: '',
    cardHolder: defaultHolder,
  };
}

/** Formate un numéro de carte en groupes de 4 chiffres (ex. 0000 0000 0000 0000). */
export function formatCardNumberInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 19);
  const groups = digits.match(/.{1,4}/g);
  return groups ? groups.join(' ') : '';
}

/** Formate une date d'expiration en MM/AA. */
export function formatCardExpiryInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

/** Retourne uniquement les 4 derniers chiffres du numéro de carte (jamais le numéro complet). */
export function extractCardLast4(cardNumber: string): string {
  const digits = cardNumber.replace(/\D/g, '');
  return digits.slice(-4);
}

/** Détecte automatiquement le réseau probable à partir des premiers chiffres de la carte. */
function detectCardBrand(cardNumber: string): CardBrand | null {
  const digits = cardNumber.replace(/\D/g, '');
  if (!digits) return null;
  if (/^3[47]/.test(digits)) return 'amex';
  if (/^62/.test(digits)) return 'unionpay';
  if (/^(5[1-5]|2(22[1-9]|2[3-9]\d|[3-6]\d{2}|7[01]\d|720))/.test(digits)) return 'mastercard';
  if (/^4/.test(digits)) return 'visa';
  return null;
}

/** Valide les champs de paiement et retourne un message d'erreur localisé ou null si valide. */
export function validatePaymentDetails(
  value: PaymentDetailsValue,
  options: {
    lang?: SiteLanguage;
    requireReference?: boolean;
    requireCardFullFields?: boolean;
  } = {}
): string | null {
  const isEn = options.lang === 'en';
  if (value.method === 'express') {
    return null;
  }
  if (value.method === 'mobile_money') {
    const digits = value.mobilePhone.replace(/\D/g, '');
    if (options.requireReference) {
      if (value.mobileReference.trim().length < 4) {
        return isEn
          ? 'Transaction reference is required (at least 4 characters).'
          : 'La référence de transaction est obligatoire (minimum 4 caractères).';
      }
    } else if (digits.length < 7) {
      return isEn
        ? 'Please enter a valid Mobile Money phone number.'
        : 'Veuillez saisir un numéro Mobile Money valide.';
    }
    return null;
  }

  // Carte bancaire
  const cardDigits = value.cardNumber.replace(/\D/g, '');
  if (options.requireCardFullFields !== false) {
    if (cardDigits.length < 13 || cardDigits.length > 19) {
      return isEn
        ? 'Please enter a valid card number (13 to 19 digits).'
        : 'Veuillez saisir un numéro de carte valide (13 à 19 chiffres).';
    }
    const expMatch = value.cardExpiry.match(/^(\d{2})\/(\d{2})$/);
    if (!expMatch) {
      return isEn
        ? 'Please enter a valid expiration date (MM/YY).'
        : 'Veuillez saisir une date d’expiration valide (MM/AA).';
    }
    const month = Number(expMatch[1]);
    if (month < 1 || month > 12) {
      return isEn ? 'Invalid expiration month (01–12).' : 'Mois d’expiration invalide (01–12).';
    }
    const cvvDigits = value.cardCvv.replace(/\D/g, '');
    const minCvv = value.cardBrand === 'amex' ? 4 : 3;
    if (cvvDigits.length < minCvv || cvvDigits.length > 4) {
      return isEn
        ? `Please enter a valid security code (${minCvv} digits).`
        : `Veuillez saisir un code de sécurité CVV valide (${minCvv} chiffres).`;
    }
    if (value.cardHolder.trim().length < 2) {
      return isEn
        ? 'Please enter the cardholder name.'
        : 'Veuillez saisir le nom du titulaire de la carte.';
    }
  } else {
    // Mode encaissement caisse : les 4 derniers chiffres suffisent
    if (cardDigits.length < 4) {
      return isEn
        ? 'Please enter at least the last 4 digits of the card.'
        : 'Veuillez saisir au moins les 4 derniers chiffres de la carte.';
    }
  }
  return null;
}

const MOBILE_OPERATOR_LOGOS: Record<MobileMoneyProvider, { src: string; alt: string }> = {
  mpesa: {
    src: '/assets/aistudio/Votreanisa-95FF3E9BC13F530938C9207CF610112D9A9B6324_85b4a918.png',
    alt: 'M-Pesa',
  },
  airtel_money: {
    src: '/assets/aistudio/Airtel-Money-API-Integration-Guide-ClickPesa-EF1B72B54BD2A116AB8EA7DC035C5A7E5E99F897_90a86db9.png',
    alt: 'Airtel Money',
  },
  orange_money: {
    src: '/assets/aistudio/Accueil-Orange-Money-Orange-Money-Cameroun-34433A6801513AE6BA37B6CD4B6E2CF8880499D1_4dacd65d.png',
    alt: 'Orange Money',
  },
  afrimoney: {
    src: '/assets/aistudio/Sierra-Leone-Commercial-Bank--1916288843_1a04c4c2.jpg',
    alt: 'Afrimoney',
  },
};

/** Badges de marque Mobile Money (logos officiels fournis) & réseaux carte. */
function MobileOperatorBadge({
  provider,
  size = 'md',
}: {
  provider: MobileMoneyProvider;
  size?: 'sm' | 'md';
}) {
  const logo = MOBILE_OPERATOR_LOGOS[provider];
  const boxCls =
    size === 'sm'
      ? 'h-7 w-[54px] p-1 rounded-[5px]'
      : 'h-12 w-[82px] sm:w-24 p-1.5 rounded-lg';

  return (
    <span
      className={`${boxCls} bg-white inline-flex items-center justify-center shrink-0 select-none shadow-sm overflow-hidden`}
    >
      <span className="relative w-full h-full block">
        <Image
          src={logo.src}
          alt={logo.alt}
          fill
          sizes={size === 'sm' ? '54px' : '96px'}
          className="object-contain"
          referrerPolicy="no-referrer"
        />
      </span>
    </span>
  );
}

function CardNetworkBadge({
  brand,
  size = 'md',
}: {
  brand: CardBrand;
  size?: 'sm' | 'md';
}) {
  const boxCls =
    size === 'sm'
      ? 'h-6 min-w-[44px] px-1.5 rounded-[4px]'
      : 'h-11 w-[68px] sm:w-[74px] px-1.5 sm:px-2 rounded-lg';

  if (brand === 'visa') {
    return (
      <span
        className={`${boxCls} bg-[#1A1F71] inline-flex items-center justify-center shrink-0 select-none relative shadow-sm`}
      >
        <span
          className={`absolute top-1 left-1 rounded-[1px] bg-[#F7B600] ${
            size === 'sm' ? 'w-1 h-1' : 'w-1.5 h-1.5'
          }`}
        />
        <span
          className={`font-black italic tracking-wide text-white leading-none ${
            size === 'sm' ? 'text-[10px]' : 'text-[15px]'
          }`}
        >
          VISA
        </span>
      </span>
    );
  }
  if (brand === 'mastercard') {
    return (
      <span
        className={`${boxCls} bg-white inline-flex items-center justify-center shrink-0 select-none shadow-sm`}
      >
        <span className="inline-flex items-center">
          <span
            className={`rounded-full bg-[#EB001B] ${
              size === 'sm' ? 'w-3.5 h-3.5' : 'w-6 h-6'
            }`}
          />
          <span
            className={`rounded-full bg-[#F79E1B]/95 -ml-2 ${
              size === 'sm' ? 'w-3.5 h-3.5' : 'w-6 h-6'
            }`}
          />
        </span>
      </span>
    );
  }
  if (brand === 'amex') {
    return (
      <span
        className={`${boxCls} bg-[#006FCF] inline-flex flex-col items-center justify-center shrink-0 select-none shadow-sm leading-[0.9]`}
      >
        <span className={`font-extrabold text-white tracking-wider ${size === 'sm' ? 'text-[8px]' : 'text-[12px]'}`}>
          AM
        </span>
        <span className={`font-extrabold text-white tracking-wider ${size === 'sm' ? 'text-[8px]' : 'text-[12px]'}`}>
          EX
        </span>
      </span>
    );
  }
  // UnionPay
  return (
    <span
      className={`${boxCls} overflow-hidden inline-flex items-center justify-center shrink-0 select-none relative shadow-sm`}
      style={{
        background: 'linear-gradient(110deg, #E21836 0%, #E21836 33%, #00447C 33%, #00447C 66%, #007B84 66%, #007B84 100%)',
      }}
    >
      <span
        className={`font-bold italic text-white drop-shadow-sm tracking-tight leading-none ${
          size === 'sm' ? 'text-[8px]' : 'text-[11px]'
        }`}
      >
        UnionPay
      </span>
    </span>
  );
}

const MOBILE_OPERATORS: { id: MobileMoneyProvider; label: string }[] = [
  { id: 'mpesa', label: 'M-Pesa' },
  { id: 'airtel_money', label: 'Airtel Money' },
  { id: 'orange_money', label: 'Orange Money' },
  { id: 'afrimoney', label: 'Afrimoney' },
];

const CARD_NETWORKS: { id: CardBrand; label: string }[] = [
  { id: 'visa', label: 'Visa' },
  { id: 'mastercard', label: 'Mastercard' },
  { id: 'amex', label: 'American Express' },
  { id: 'unionpay', label: 'UnionPay' },
];

export interface PaymentSelectorProps {
  value: PaymentDetailsValue;
  onChange: (next: PaymentDetailsValue) => void;
  lang?: SiteLanguage;
  idPrefix?: string;
  referenceRequired?: boolean;
  /** En mode caisse, on saisit uniquement les 4 derniers chiffres et le nom (pas le CVV). */
  cashierMode?: boolean;
  /** Masque la mention optionnelle de référence sur certaines vues compactes. */
  hideReference?: boolean;
  /** Masque les champs de saisie téléphone/référence Mobile Money (utile pour prise de commande rapide serveur). */
  hideMobileFields?: boolean;
  /** Masque les champs de saisie carte bancaire (utile pour prise de commande rapide serveur). */
  hideCardFields?: boolean;
  /** Contenu personnalisé affiché lorsque "Express (sur place)" est sélectionné (ex. rendu monnaie caisse). */
  expressContent?: React.ReactNode;
  /** Description personnalisée sous le titre "Paiement express (sur place)". */
  expressSubtitle?: string;
}

export function PaymentSelector({
  value,
  onChange,
  lang = 'fr',
  idPrefix = 'pay',
  referenceRequired = false,
  cashierMode = false,
  hideReference = false,
  hideMobileFields = false,
  hideCardFields = false,
  expressContent,
  expressSubtitle,
}: PaymentSelectorProps) {
  const isEn = lang === 'en';
  const patch = (partial: Partial<PaymentDetailsValue>) => onChange({ ...value, ...partial });

  const resolvedExpressSubtitle =
    expressSubtitle ||
    (isEn
      ? 'Pay on site upon arrival, at the table or in cash'
      : 'Réglez sur place à votre arrivée, à la table ou en espèces');

  return (
    <div className="space-y-4">
      <div className="space-y-2.5">
        <p className="text-[11px] uppercase tracking-[0.16em] text-[#C9C2B6]">
          {isEn ? 'Payment method' : 'Mode de paiement'}
        </p>

        {/* Choix 1 : Paiement express (sur place) */}
        <button
          type="button"
          aria-pressed={value.method === 'express'}
          onClick={() => patch({ method: 'express' })}
          className={`w-full min-h-[44px] text-left p-4 border rounded-xl transition-all cursor-pointer space-y-1.5 ${
            value.method === 'express'
              ? 'border-[#F59B0A] bg-[#F59B0A]/[0.09] shadow-[0_0_0_1px_rgba(245,155,10,0.28)]'
              : 'border-white/[0.12] bg-[#121110] hover:border-white/30'
          }`}
        >
          <div className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2.5 min-w-0">
              <Wallet
                className={`w-4 h-4 shrink-0 ${
                  value.method === 'express' ? 'text-[#F59B0A]' : 'text-[#ABA295]'
                }`}
              />
              <span
                className={`text-sm font-semibold ${
                  value.method === 'express' ? 'text-[#F59B0A]' : 'text-[#F4EFE6]'
                }`}
              >
                {isEn ? 'Express payment (on-site)' : 'Paiement express (sur place)'}
              </span>
            </span>
            {value.method === 'express' && (
              <Check className="w-4 h-4 text-[#F59B0A] shrink-0" />
            )}
          </div>
          <p className="text-xs text-[#ABA295] pl-6 leading-relaxed">
            {resolvedExpressSubtitle}
          </p>
        </button>

        {/* Choix 2 : Mobile Money */}
        <button
          type="button"
          aria-pressed={value.method === 'mobile_money'}
          onClick={() => patch({ method: 'mobile_money' })}
          className={`w-full text-left p-4 border rounded-xl transition-all cursor-pointer space-y-3 ${
            value.method === 'mobile_money'
              ? 'border-[#F59B0A] bg-[#F59B0A]/[0.09] shadow-[0_0_0_1px_rgba(245,155,10,0.28)]'
              : 'border-white/[0.12] bg-[#121110] hover:border-white/30'
          }`}
        >
          <div className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2.5 min-w-0">
              <Smartphone
                className={`w-4 h-4 shrink-0 ${
                  value.method === 'mobile_money' ? 'text-[#F59B0A]' : 'text-[#ABA295]'
                }`}
              />
              <span
                className={`text-sm font-semibold ${
                  value.method === 'mobile_money' ? 'text-[#F59B0A]' : 'text-[#F4EFE6]'
                }`}
              >
                Mobile Money
              </span>
            </span>
            {value.method === 'mobile_money' && (
              <Check className="w-4 h-4 text-[#F59B0A] shrink-0" />
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {MOBILE_OPERATORS.map((op) => (
              <MobileOperatorBadge key={op.id} provider={op.id} size="sm" />
            ))}
          </div>
        </button>

        {/* Choix principal : Carte bancaire */}
        <button
          type="button"
          aria-pressed={value.method === 'carte'}
          onClick={() => patch({ method: 'carte' })}
          className={`w-full text-left p-4 border rounded-xl transition-all cursor-pointer space-y-3 ${
            value.method === 'carte'
              ? 'border-[#F59B0A] bg-[#F59B0A]/[0.09] shadow-[0_0_0_1px_rgba(245,155,10,0.28)]'
              : 'border-white/[0.12] bg-[#121110] hover:border-white/30'
          }`}
        >
          <div className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2.5 min-w-0">
              <CreditCard
                className={`w-4 h-4 shrink-0 ${
                  value.method === 'carte' ? 'text-[#F59B0A]' : 'text-[#ABA295]'
                }`}
              />
              <span
                className={`text-sm font-semibold ${
                  value.method === 'carte' ? 'text-[#F59B0A]' : 'text-[#F4EFE6]'
                }`}
              >
                {isEn ? 'Bank card' : 'Carte bancaire'}
              </span>
            </span>
            {value.method === 'carte' && (
              <Check className="w-4 h-4 text-[#F59B0A] shrink-0" />
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {CARD_NETWORKS.map((net) => (
              <CardNetworkBadge key={net.id} brand={net.id} size="sm" />
            ))}
          </div>
        </button>
      </div>

      {/* Détails Paiement express (sur place) */}
      {value.method === 'express' && (
        <div className="pt-1">
          {expressContent ? (
            expressContent
          ) : (
            <div className="border-l-2 border-[#F59B0A] bg-[#F59B0A]/[0.06] px-4 py-3 text-xs text-[#D8D1C5] leading-relaxed">
              {isEn
                ? 'No card or Mobile Money details needed right now. You will settle directly on site upon arrival, at the counter, or with our driver.'
                : 'Aucune coordonnée bancaire ou Mobile Money requise maintenant. Vous réglerez directement sur place à votre arrivée, à la caisse ou auprès de notre livreur.'}
            </div>
          )}
        </div>
      )}

      {/* Détails Mobile Money */}
      {value.method === 'mobile_money' && (
        <div className="space-y-4 pt-1">
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#ABA295]">
              {isEn ? 'Operator' : 'Opérateur'}
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              {MOBILE_OPERATORS.map((op) => {
                const selected = value.mobileProvider === op.id;
                return (
                  <button
                    key={op.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => patch({ mobileProvider: op.id })}
                    className={`relative p-3 border rounded-xl text-left flex flex-col justify-between gap-2.5 transition-all cursor-pointer ${
                      selected
                        ? 'border-[#F59B0A] bg-[#F59B0A]/[0.09]'
                        : 'border-white/[0.12] bg-[#121110] hover:border-white/30'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <MobileOperatorBadge provider={op.id} size="md" />
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 border transition-colors ${
                          selected
                            ? 'bg-[#F59B0A] border-[#F59B0A] text-[#110E0A]'
                            : 'border-white/25 bg-transparent'
                        }`}
                      >
                        {selected && <Check className="w-3 h-3 stroke-[3]" />}
                      </span>
                    </div>
                    <span
                      className={`text-xs font-semibold truncate ${
                        selected ? 'text-[#F59B0A]' : 'text-[#F4EFE6]'
                      }`}
                    >
                      {op.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {!hideMobileFields && (
            <>
              <div className="space-y-1.5">
                <label
                  htmlFor={`${idPrefix}-mm-phone`}
                  className="block text-xs font-medium text-[#C9C2B6]"
                >
                  {isEn ? 'Mobile Money number' : 'Numéro Mobile Money'}
                </label>
                <PhoneInput
                  id={`${idPrefix}-mm-phone`}
                  value={value.mobilePhone}
                  onChange={(mobilePhone) => patch({ mobilePhone })}
                  lang={lang}
                  placeholder="81 240 1180"
                />
              </div>

              {!hideReference && (
                <div className="space-y-1.5">
                  <label
                    htmlFor={`${idPrefix}-mm-ref`}
                    className="block text-xs font-medium text-[#C9C2B6]"
                  >
                    {referenceRequired
                      ? isEn
                        ? 'Transaction reference *'
                        : 'Référence de transaction *'
                      : isEn
                        ? 'Transaction reference (optional)'
                        : 'Référence de transaction (optionnel)'}
                  </label>
                  <input
                    id={`${idPrefix}-mm-ref`}
                    type="text"
                    value={value.mobileReference}
                    onChange={(e) => patch({ mobileReference: e.target.value })}
                    placeholder="Ex. MP261229.1432.A9182"
                    className="w-full min-h-[44px] px-3 border border-white/15 bg-[#121110] text-[#F5F2EC] font-mono-tabular text-sm placeholder:text-[#6E675C] focus:outline-none focus:border-[#F59B0A] transition-colors"
                  />
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Détails Carte bancaire */}
      {value.method === 'carte' && (
        <div className="space-y-4 pt-1">
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#ABA295]">
              {isEn ? 'Card network' : 'Réseau de carte'}
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              {CARD_NETWORKS.map((net) => {
                const selected = value.cardBrand === net.id;
                return (
                  <button
                    key={net.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => patch({ cardBrand: net.id })}
                    className={`relative p-3 border rounded-xl text-left flex flex-col justify-between gap-2.5 transition-all cursor-pointer ${
                      selected
                        ? 'border-[#F59B0A] bg-[#F59B0A]/[0.09]'
                        : 'border-white/[0.12] bg-[#121110] hover:border-white/30'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <CardNetworkBadge brand={net.id} size="md" />
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 border transition-colors ${
                          selected
                            ? 'bg-[#F59B0A] border-[#F59B0A] text-[#110E0A]'
                            : 'border-white/25 bg-transparent'
                        }`}
                      >
                        {selected && <Check className="w-3 h-3 stroke-[3]" />}
                      </span>
                    </div>
                    <span
                      className={`text-xs font-semibold truncate ${
                        selected ? 'text-[#F59B0A]' : 'text-[#F4EFE6]'
                      }`}
                    >
                      {net.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {!hideCardFields && (
          <div className="space-y-3 pt-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#F4EFE6]">
              {isEn ? 'Card information' : 'Informations de la carte'}
            </p>

            <div className="space-y-1.5">
              <label
                htmlFor={`${idPrefix}-card-num`}
                className="block text-xs font-medium text-[#C9C2B6]"
              >
                {cashierMode
                  ? isEn
                    ? 'Last 4 digits (or card number) *'
                    : '4 derniers chiffres de la carte *'
                  : isEn
                    ? 'Card number'
                    : 'Numéro de carte'}
              </label>
              <input
                id={`${idPrefix}-card-num`}
                type="text"
                inputMode="numeric"
                autoComplete={cashierMode ? 'off' : 'cc-number'}
                value={value.cardNumber}
                onChange={(e) => {
                  if (cashierMode) {
                    patch({ cardNumber: e.target.value.replace(/\D/g, '').slice(0, 4) });
                    return;
                  }
                  const formatted = formatCardNumberInput(e.target.value);
                  const detected = detectCardBrand(formatted);
                  patch({
                    cardNumber: formatted,
                    ...(detected ? { cardBrand: detected } : {}),
                  });
                }}
                placeholder={cashierMode ? '4242' : '0000 0000 0000 0000'}
                className="w-full min-h-[44px] px-3 border border-white/15 bg-[#121110] text-[#F5F2EC] font-mono-tabular text-sm tracking-wider placeholder:text-[#6E675C] focus:outline-none focus:border-[#F59B0A] transition-colors"
              />
            </div>

            {!cashierMode && (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label
                    htmlFor={`${idPrefix}-card-exp`}
                    className="block text-xs font-medium text-[#C9C2B6]"
                  >
                    {isEn ? 'Expiration date' : 'Date d’expiration'}
                  </label>
                  <input
                    id={`${idPrefix}-card-exp`}
                    type="text"
                    inputMode="numeric"
                    autoComplete="cc-exp"
                    value={value.cardExpiry}
                    onChange={(e) => patch({ cardExpiry: formatCardExpiryInput(e.target.value) })}
                    placeholder={isEn ? 'MM/YY' : 'MM/AA'}
                    className="w-full min-h-[44px] px-3 border border-white/15 bg-[#121110] text-[#F5F2EC] font-mono-tabular text-sm placeholder:text-[#6E675C] focus:outline-none focus:border-[#F59B0A] transition-colors"
                  />
                </div>
                <div className="space-y-1.5">
                  <label
                    htmlFor={`${idPrefix}-card-cvv`}
                    className="block text-xs font-medium text-[#C9C2B6]"
                  >
                    {isEn ? 'Security code (CVV)' : 'Code de sécurité (CVV)'}
                  </label>
                  <input
                    id={`${idPrefix}-card-cvv`}
                    type="text"
                    inputMode="numeric"
                    autoComplete="cc-csc"
                    value={value.cardCvv}
                    onChange={(e) =>
                      patch({
                        cardCvv: e.target.value
                          .replace(/\D/g, '')
                          .slice(0, value.cardBrand === 'amex' ? 4 : 3),
                      })
                    }
                    placeholder={value.cardBrand === 'amex' ? '1234' : '123'}
                    className="w-full min-h-[44px] px-3 border border-white/15 bg-[#121110] text-[#F5F2EC] font-mono-tabular text-sm placeholder:text-[#6E675C] focus:outline-none focus:border-[#F59B0A] transition-colors"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor={`${idPrefix}-card-holder`}
                className="block text-xs font-medium text-[#C9C2B6]"
              >
                {isEn ? 'Cardholder name' : 'Nom du titulaire'}
              </label>
              <input
                id={`${idPrefix}-card-holder`}
                type="text"
                autoComplete={cashierMode ? 'off' : 'cc-name'}
                value={value.cardHolder}
                onChange={(e) => patch({ cardHolder: e.target.value })}
                placeholder="Mireille Kabongo"
                className="w-full min-h-[44px] px-3 border border-white/15 bg-[#121110] text-[#F5F2EC] text-sm placeholder:text-[#6E675C] focus:outline-none focus:border-[#F59B0A] transition-colors"
              />
            </div>

            {!cashierMode && (
              <p className="flex items-start gap-2 text-[11px] text-[#8E877B] leading-relaxed">
                <Lock className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#F59B0A]/80" />
                <span>
                  {isEn
                    ? 'Full card numbers and CVV codes are never stored: only the network and last 4 digits are recorded.'
                    : 'Le numéro complet et le code CVV ne sont jamais enregistrés : seuls le réseau et les 4 derniers chiffres sont conservés.'}
                </span>
              </p>
            )}
          </div>
          )}
        </div>
      )}
    </div>
  );
}

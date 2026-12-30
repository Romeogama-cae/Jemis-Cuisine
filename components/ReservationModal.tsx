'use client';

import React, { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Calendar, CheckCircle2, Clock, CreditCard, Mail, Smartphone, Users, Wallet, X } from 'lucide-react';
import type { DiningTable, ReservationPaymentChoice, ReservationRequest } from '@/lib/types';
import { useCustomerAuth } from '@/components/CustomerAuthContext';
import { useLanguage } from '@/components/LanguageContext';
import { EDITORIAL_EASE } from '@/components/MotionPrimitives';

interface ReservationModalProps {
  open: boolean;
  onClose: () => void;
  restaurantName: string;
  restaurantPhone: string;
  accentColor: string;
  tables: DiningTable[];
  initialDate?: string;
  initialTime?: string;
  initialPartySize?: number;
}

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function ReservationFormFields({
  restaurantName,
  restaurantPhone,
  accentColor,
  tables,
  onDone,
  initialDate,
  initialTime,
  initialPartySize,
}: {
  restaurantName: string;
  restaurantPhone: string;
  accentColor: string;
  tables: DiningTable[];
  onDone?: () => void;
  initialDate?: string;
  initialTime?: string;
  initialPartySize?: number;
}) {
  const zones = useMemo(() => {
    const unique = Array.from(new Set(tables.map((t) => t.zone).filter(Boolean)));
    return unique.length > 0 ? unique : ['Salle principale', 'Espace lounge'];
  }, [tables]);

  const { customer, isAuthenticated, openAuthModal, customerAuthFetch, refreshCustomerData } =
    useCustomerAuth();
  const { t } = useLanguage();
  const [customerName, setCustomerName] = useState(customer?.fullName || '');
  const [customerPhone, setCustomerPhone] = useState(customer?.phone || '');
  const [customerEmail, setCustomerEmail] = useState(customer?.email || '');
  const [date, setDate] = useState<string>(() => initialDate || getTodayIso());
  const [time, setTime] = useState(() => initialTime || '19:30');
  const [partySize, setPartySize] = useState(() => initialPartySize || 2);
  const [zone, setZone] = useState(zones[0] || 'Salle principale');
  const [paymentChoice, setPaymentChoice] = useState<ReservationPaymentChoice>('express');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<ReservationRequest | null>(null);
  const idempotencyRef = useRef<string | null>(null);

  const [syncedCustomerId, setSyncedCustomerId] = useState(customer?.id || '');
  if (customer && customer.id !== syncedCustomerId) {
    setSyncedCustomerId(customer.id);
    if (!customerName.trim()) setCustomerName(customer.fullName);
    if (!customerPhone.trim()) setCustomerPhone(customer.phone);
    if (!customerEmail.trim()) setCustomerEmail(customer.email);
  }

  const resetForm = () => {
    setCustomerName('');
    setCustomerPhone('');
    setCustomerEmail('');
    setDate(getTodayIso());
    setTime('19:30');
    setPartySize(2);
    setZone(zones[0] || 'Salle principale');
    setPaymentChoice('express');
    setNotes('');
    setError(null);
    setConfirmed(null);
    idempotencyRef.current = null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    if (!isAuthenticated) {
      openAuthModal('login', t.reservation.loginRequiredReason);
      return;
    }

    if (customerName.trim().length < 2 || customerPhone.trim().length < 6) {
      setError(t.reservation.errNamePhone);
      return;
    }

    if (!idempotencyRef.current) {
      const rand =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
      idempotencyRef.current = `res-${rand}`;
    }

    const normalizedTime = time.trim().slice(0, 5);
    const normalizedZone = zones.includes(zone) ? zone : zones[0] || 'Salle principale';

    setSubmitting(true);
    setError(null);

    try {
      const res = await customerAuthFetch('/api/reservations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idempotencyKey: idempotencyRef.current,
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          customerEmail: customerEmail.trim() || null,
          date,
          time: normalizedTime,
          partySize,
          zone: normalizedZone,
          paymentChoice,
          notes: notes.trim(),
        }),
      });
      const json = await res.json();
      if (res.status === 401) {
        openAuthModal('login', t.reservation.loginRequiredReason);
        return;
      }
      if (!res.ok) {
        setError(json.error || 'Impossible d’enregistrer la demande.');
        return;
      }
      setConfirmed(json.reservation as ReservationRequest);
      idempotencyRef.current = null;
      void refreshCustomerData();
    } catch {
      setError(
        'Connexion interrompue. Réessayez dès le retour du réseau — votre demande ne sera pas enregistrée deux fois.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmed) {
    return (
      <div className="space-y-5">
        <div className="flex items-start gap-3">
          <CheckCircle2
            className="w-6 h-6 shrink-0 mt-0.5"
            style={{ color: accentColor }}
          />
          <div className="space-y-1.5">
            <h3 className="font-display text-2xl text-[#F5F2EC]">
              {t.reservation.successTitle}
            </h3>
            <p className="text-sm text-[#BEB7AA] leading-relaxed">
              {t.reservation.successPrefix}{' '}
              <span
                className="font-mono-tabular font-semibold"
                style={{ color: accentColor }}
              >
                {confirmed.reservationCode}
              </span>{' '}
              {t.reservation.successFor} {confirmed.partySize}{' '}
              {confirmed.partySize > 1 ? t.reservation.personMany : t.reservation.personOne}{' '}
              {t.reservation.successOn} {confirmed.date} {t.reservation.successAt} {confirmed.time}{' '}
              ({confirmed.zone}) {t.reservation.successSentTo} {restaurantName}.
            </p>
          </div>
        </div>

        <div className="border-l-2 border-white/20 bg-[#0E0D0C] px-4 py-3.5 text-xs text-[#ABA295] leading-relaxed">
          <strong className="text-[#F4EFE6]">{t.reservation.importantLabel}</strong>{' '}
          {t.reservation.importantBody1}{' '}
          <span className="font-mono-tabular text-[#F4EFE6]">
            {confirmed.customerPhone}
          </span>
          . {t.reservation.importantBody2}{' '}
          <span className="font-mono-tabular text-[#F4EFE6]">
            {restaurantPhone}
          </span>
          .
        </div>

        <div className="border-l-2 border-[#F59B0A] bg-[#F59B0A]/[0.07] px-4 py-3 text-xs text-[#F4EFE6]/90 leading-relaxed">
          {confirmed.paymentChoice === 'express'
            ? t.reservation.voucherNoticeExpress
            : t.reservation.voucherNoticeConfirmed}
        </div>

        <div className="flex flex-wrap gap-3 pt-1">
          <button
            type="button"
            onClick={() => {
              resetForm();
              onDone?.();
            }}
            className="btn-gold min-h-[44px] px-7 text-[11px] uppercase tracking-[0.18em] font-semibold cursor-pointer"
          >
            {t.reservation.newRequest}
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label
            htmlFor="res-name"
            className="block text-[11px] uppercase tracking-[0.16em] text-[#C9C2B6]"
          >
            {t.reservation.name}
          </label>
          <input
            id="res-name"
            type="text"
            required
            value={customerName}
            onChange={(e) => {
              idempotencyRef.current = null;
              setCustomerName(e.target.value);
            }}
            placeholder={t.reservation.namePlaceholder}
            className="w-full bg-transparent border-b border-white/25 py-2.5 text-sm text-[#F5F2EC] placeholder:text-[#6E675C] focus:outline-none focus:border-[#F59B0A]"
          />
        </div>
        <div className="space-y-1.5">
          <label
            htmlFor="res-phone"
            className="block text-[11px] uppercase tracking-[0.16em] text-[#C9C2B6]"
          >
            {t.reservation.phone}
          </label>
          <input
            id="res-phone"
            type="tel"
            required
            value={customerPhone}
            onChange={(e) => {
              idempotencyRef.current = null;
              setCustomerPhone(e.target.value);
            }}
            placeholder="+243 9XX XXX XXX"
            className="w-full bg-transparent border-b border-white/25 py-2.5 text-sm text-[#F5F2EC] font-mono-tabular placeholder:text-[#6E675C] focus:outline-none focus:border-[#F59B0A]"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="res-email"
          className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] text-[#C9C2B6]"
        >
          <Mail className="w-3.5 h-3.5" style={{ color: accentColor }} />
          {t.reservation.email}
        </label>
        <input
          id="res-email"
          type="email"
          value={customerEmail}
          onChange={(e) => {
            idempotencyRef.current = null;
            setCustomerEmail(e.target.value);
          }}
          placeholder="nom@exemple.com"
          className="w-full bg-transparent border-b border-white/25 py-2 text-sm text-[#F5F2EC] placeholder:text-[#6E675C] focus:outline-none focus:border-[#F59B0A]"
        />
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="space-y-1.5 col-span-3 sm:col-span-1">
          <label
            htmlFor="res-date"
            className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] text-[#C9C2B6]"
          >
            <Calendar className="w-3.5 h-3.5" style={{ color: accentColor }} />
            {t.reservation.date}
          </label>
          <input
            id="res-date"
            type="date"
            required
            min={getTodayIso()}
            value={date}
            onChange={(e) => {
              idempotencyRef.current = null;
              setDate(e.target.value);
            }}
            className="w-full bg-transparent border-b border-white/25 py-2 text-sm text-[#F5F2EC] focus:outline-none focus:border-[#F59B0A]"
          />
        </div>
        <div className="space-y-1.5 col-span-2 sm:col-span-1">
          <label
            htmlFor="res-time"
            className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] text-[#C9C2B6]"
          >
            <Clock className="w-3.5 h-3.5" style={{ color: accentColor }} />
            {t.reservation.time}
          </label>
          <input
            id="res-time"
            type="time"
            required
            value={time}
            onChange={(e) => {
              idempotencyRef.current = null;
              setTime(e.target.value);
            }}
            className="w-full bg-transparent border-b border-white/25 py-2 text-sm text-[#F5F2EC] font-mono-tabular focus:outline-none focus:border-[#F59B0A]"
          />
        </div>
        <div className="space-y-1.5 col-span-1">
          <label
            htmlFor="res-guests"
            className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] text-[#C9C2B6]"
          >
            <Users className="w-3.5 h-3.5" style={{ color: accentColor }} />
            {t.reservation.partySize}
          </label>
          <select
            id="res-guests"
            value={partySize}
            onChange={(e) => {
              idempotencyRef.current = null;
              setPartySize(Number(e.target.value));
            }}
            className="w-full bg-[#141413] border-b border-white/25 py-2 text-sm text-[#F5F2EC] font-mono-tabular focus:outline-none focus:border-[#F59B0A]"
          >
            {[1, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 30].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="res-zone"
          className="block text-[11px] uppercase tracking-[0.16em] text-[#C9C2B6]"
        >
          {t.reservation.zone}
        </label>
        <select
          id="res-zone"
          value={zone}
          onChange={(e) => {
            idempotencyRef.current = null;
            setZone(e.target.value);
          }}
          className="w-full bg-[#141413] border-b border-white/25 py-2.5 text-sm text-[#F5F2EC] focus:outline-none focus:border-[#F59B0A]"
        >
          {zones.map((z) => (
            <option key={z} value={z}>
              {z}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-2">
        <label className="block text-[11px] uppercase tracking-[0.16em] text-[#C9C2B6]">
          {t.reservation.paymentChoiceLabel}
        </label>
        <div className="grid grid-cols-1 gap-2">
          {(
            [
              {
                value: 'express' as const,
                title: t.reservation.payExpress,
                desc: t.reservation.payExpressDesc,
                icon: Wallet,
              },
              {
                value: 'en_ligne' as const,
                title: t.reservation.payOnline,
                desc: t.reservation.payOnlineDesc,
                icon: CreditCard,
              },
              {
                value: 'mobile_money' as const,
                title: t.reservation.payMobileMoney,
                desc: t.reservation.payMobileMoneyDesc,
                icon: Smartphone,
              },
            ] as const
          ).map((opt) => {
            const Icon = opt.icon;
            const active = paymentChoice === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  idempotencyRef.current = null;
                  setPaymentChoice(opt.value);
                }}
                className={`w-full text-left border p-3.5 transition-all cursor-pointer flex items-start gap-3 ${
                  active
                    ? 'border-[#F59B0A] bg-[#F59B0A]/[0.1] text-[#F4EFE6]'
                    : 'border-white/[0.1] bg-[#0E0D0C] text-[#ABA295] hover:border-white/30'
                }`}
              >
                <Icon
                  className="w-4 h-4 shrink-0 mt-0.5"
                  style={{ color: active ? accentColor : '#7E766B' }}
                />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#F4EFE6]">{opt.title}</div>
                  <div className="text-[11px] text-[#ABA295] mt-0.5 leading-snug">{opt.desc}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="res-notes"
          className="block text-[11px] uppercase tracking-[0.16em] text-[#C9C2B6]"
        >
          {t.reservation.notes}
        </label>
        <textarea
          id="res-notes"
          rows={2}
          value={notes}
          onChange={(e) => {
            idempotencyRef.current = null;
            setNotes(e.target.value);
          }}
          placeholder={t.reservation.notesPlaceholder}
          className="w-full bg-transparent border-b border-white/25 py-2 text-sm text-[#F5F2EC] placeholder:text-[#6E675C] focus:outline-none focus:border-[#F59B0A]"
        />
      </div>

      {error && (
        <div
          role="alert"
          className="bg-[#331819] border border-[#991B1B] text-[#FECACA] p-3 text-xs leading-relaxed"
        >
          {error}
        </div>
      )}

      <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <span className="text-[11px] text-[#7E766B]">
          {t.reservation.manualValidationNote}
        </span>
        <button
          type="submit"
          disabled={submitting}
          className="btn-gold min-h-[46px] px-7 text-[11px] uppercase tracking-[0.18em] font-semibold disabled:opacity-60 cursor-pointer shrink-0"
        >
          {submitting
            ? t.reservation.submitting
            : isAuthenticated
            ? t.reservation.submit
            : t.reservation.signInToReserve}
        </button>
      </div>
    </form>
  );
}

export function ReservationModal({
  open,
  onClose,
  restaurantName,
  restaurantPhone,
  accentColor,
  tables,
  initialDate,
  initialTime,
  initialPartySize,
}: ReservationModalProps) {
  const { t } = useLanguage();
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4"
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={t.reservation.title}
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.98 }}
            transition={{ duration: 0.3, ease: EDITORIAL_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-lg bg-[#151412] border border-white/[0.12] text-[#F4EFE6] max-h-[92vh] flex flex-col overflow-hidden shadow-2xl shadow-black/60"
          >
            <div className="px-6 py-5 border-b border-white/[0.08] flex items-center justify-between gap-4">
              <div>
                <p
                  className="text-[10px] uppercase tracking-[0.26em] font-medium"
                  style={{ color: accentColor }}
                >
                  {restaurantName}
                </p>
                <h2 className="font-display font-medium text-2xl text-[#F4EFE6] mt-1">
                  {t.reservation.title}
                </h2>
              </div>
              <button
                type="button"
                aria-label={t.reservation.close}
                onClick={onClose}
                className="h-10 w-10 border border-white/[0.12] flex items-center justify-center text-[#ABA295] hover:text-[#F4EFE6] hover:border-white/35 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto">
              <ReservationFormFields
                key={`${initialDate || 'today'}-${initialTime || '19:30'}-${initialPartySize || 2}`}
                restaurantName={restaurantName}
                restaurantPhone={restaurantPhone}
                accentColor={accentColor}
                tables={tables}
                initialDate={initialDate}
                initialTime={initialTime}
                initialPartySize={initialPartySize}
                onDone={onClose}
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

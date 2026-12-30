'use client';

import React, { useRef, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import type { CustomerInquiry, InquiryType } from '@/lib/types';
import { useLanguage } from '@/components/LanguageContext';

export function InquiryForm({
  type,
  accentColor,
}: {
  type: InquiryType;
  accentColor: string;
}) {
  const { t } = useLanguage();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [eventType, setEventType] = useState('Anniversaire');
  const [preferredDate, setPreferredDate] = useState('');
  const [guests, setGuests] = useState('12');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<CustomerInquiry | null>(null);
  const idempotencyRef = useRef<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (!idempotencyRef.current) {
      idempotencyRef.current = `inq-${crypto.randomUUID()}`;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idempotencyKey: idempotencyRef.current,
          type,
          name: name.trim(),
          phone: phone.trim(),
          email: email.trim(),
          eventType: type === 'evenement' ? eventType : null,
          preferredDate: type === 'evenement' && preferredDate ? preferredDate : null,
          guests: type === 'evenement' ? Math.max(1, Number(guests) || 1) : null,
          message: message.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Impossible d’envoyer votre message.');
        return;
      }
      setSent(json.inquiry as CustomerInquiry);
      idempotencyRef.current = null;
    } catch {
      setError('Connexion interrompue. Veuillez réessayer.');
    } finally {
      setSubmitting(false);
    }
  };

  if (sent) {
    return (
      <div className="bg-[#151412] border border-white/[0.12] p-7 sm:p-9 space-y-5">
        <div className="flex items-start gap-3.5">
          <CheckCircle2 className="w-6 h-6 shrink-0 mt-0.5" style={{ color: accentColor }} />
          <div className="space-y-1.5">
            <h3 className="font-display text-2xl text-[#F4EFE6]">
              {t.inquiry.sentTitle}
            </h3>
            <p className="text-sm text-[#BEB5A8] leading-relaxed">
              {t.inquiry.refLabel}{' '}
              <span className="font-mono-tabular font-semibold" style={{ color: accentColor }}>
                {sent.inquiryCode}
              </span>
              . {t.inquiry.sentBody}{' '}
              <span className="font-mono-tabular text-[#F4EFE6]">{sent.phone}</span>.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            setSent(null);
            setName('');
            setPhone('');
            setEmail('');
            setMessage('');
            setPreferredDate('');
          }}
          className="btn-editorial h-11 px-6 text-[11px] uppercase tracking-[0.18em] cursor-pointer"
        >
          <span>{t.inquiry.sendAnother}</span>
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="bg-[#151412] border border-white/[0.09] p-7 sm:p-9 space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div className="space-y-1">
          <label className="block text-[10px] uppercase tracking-[0.2em] text-[#C9C0B3]">
            {t.inquiry.fullName}
          </label>
          <input
            required
            type="text"
            value={name}
            onChange={(e) => {
              idempotencyRef.current = null;
              setName(e.target.value);
            }}
            className="w-full bg-transparent border-b border-white/20 py-2.5 text-sm text-[#F4EFE6] focus:outline-none focus:border-[#F59B0A] transition-colors"
          />
        </div>
        <div className="space-y-1">
          <label className="block text-[10px] uppercase tracking-[0.2em] text-[#C9C0B3]">
            {t.inquiry.phone}
          </label>
          <input
            required
            type="tel"
            value={phone}
            onChange={(e) => {
              idempotencyRef.current = null;
              setPhone(e.target.value);
            }}
            placeholder="+243 9XX XXX XXX"
            className="w-full bg-transparent border-b border-white/20 py-2.5 text-sm font-mono-tabular text-[#F4EFE6] placeholder:text-[#6B645A] focus:outline-none focus:border-[#F59B0A] transition-colors"
          />
        </div>
      </div>

      <div className="space-y-1">
        <label className="block text-[10px] uppercase tracking-[0.2em] text-[#C9C0B3]">
          {t.inquiry.email}
        </label>
        <input
          type="email"
          value={email}
          onChange={(e) => {
            idempotencyRef.current = null;
            setEmail(e.target.value);
          }}
          placeholder="nom@exemple.com"
          className="w-full bg-transparent border-b border-white/20 py-2.5 text-sm text-[#F4EFE6] placeholder:text-[#6B645A] focus:outline-none focus:border-[#F59B0A] transition-colors"
        />
      </div>

      {type === 'evenement' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <div className="space-y-1">
            <label className="block text-[10px] uppercase tracking-[0.2em] text-[#C9C0B3]">
              {t.inquiry.eventType}
            </label>
            <select
              value={eventType}
              onChange={(e) => setEventType(e.target.value)}
              className="w-full bg-[#151412] border-b border-white/20 py-2.5 text-sm text-[#F4EFE6] focus:outline-none focus:border-[#F59B0A]"
            >
              <option value="Anniversaire">Anniversaire / Birthday</option>
              <option value="Dîner en groupe">Dîner en groupe / Group dinner</option>
              <option value="Rencontre privée">Rencontre privée / Private</option>
              <option value="Soirée spéciale">Soirée spéciale / Special night</option>
              <option value="Événement particulier">Autre / Other</option>
            </select>
          </div>
          <div className="space-y-1">
            <label className="block text-[10px] uppercase tracking-[0.2em] text-[#C9C0B3]">
              {t.inquiry.preferredDate}
            </label>
            <input
              type="date"
              value={preferredDate}
              onChange={(e) => setPreferredDate(e.target.value)}
              className="w-full bg-transparent border-b border-white/20 py-2 text-sm text-[#F4EFE6] focus:outline-none focus:border-[#F59B0A]"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-[10px] uppercase tracking-[0.2em] text-[#C9C0B3]">
              {t.inquiry.guests}
            </label>
            <input
              type="number"
              min={1}
              max={200}
              value={guests}
              onChange={(e) => setGuests(e.target.value)}
              className="w-full bg-transparent border-b border-white/20 py-2 text-sm font-mono-tabular text-[#F4EFE6] focus:outline-none focus:border-[#F59B0A]"
            />
          </div>
        </div>
      )}

      <div className="space-y-1">
        <label className="block text-[10px] uppercase tracking-[0.2em] text-[#C9C0B3]">
          {t.inquiry.message}
        </label>
        <textarea
          required
          minLength={5}
          rows={4}
          value={message}
          onChange={(e) => {
            idempotencyRef.current = null;
            setMessage(e.target.value);
          }}
          placeholder={
            type === 'evenement' ? t.inquiry.placeholderEvent : t.inquiry.placeholderContact
          }
          className="w-full bg-transparent border-b border-white/20 py-2 text-sm text-[#F4EFE6] placeholder:text-[#6B645A] focus:outline-none focus:border-[#F59B0A] transition-colors"
        />
      </div>

      {error && (
        <div role="alert" className="bg-[#331819] border border-[#991B1B]/70 text-[#FECACA] p-3 text-xs">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="btn-gold h-12 px-8 text-[11px] uppercase tracking-[0.2em] font-semibold disabled:opacity-60 cursor-pointer"
      >
        <span>{submitting ? t.inquiry.sending : t.inquiry.submit}</span>
      </button>
    </form>
  );
}

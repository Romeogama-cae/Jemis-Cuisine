'use client';

import React from 'react';
import { Clock, Facebook, Instagram, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import type { RestaurantConfig } from '@/lib/types';
import { useLanguage } from '@/components/LanguageContext';
import { StrokeRevealHeading } from '@/components/MotionPrimitives';
import { InquiryForm } from '@/components/InquiryForm';

export function ContactView({ restaurant }: { restaurant: RestaurantConfig }) {
  const { t, lang } = useLanguage();
  const accent = restaurant.accentColor || '#F59B0A';
  const waHref = restaurant.whatsappNumber
    ? `https://wa.me/${restaurant.whatsappNumber.replace(/\D/g, '')}`
    : 'https://wa.me/243999909365';

  return (
    <section className="max-w-6xl mx-auto px-5 sm:px-8 py-16 sm:py-24 space-y-16">
      <div className="space-y-4 border-b border-white/[0.09] pb-9">
        <StrokeRevealHeading
          key={`contact-heading-${lang}`}
          as="h1"
          immediate
          eyebrow={t.contact.eyebrow}
          accentColor={accent}
          lines={[t.contact.title]}
          className="text-4xl sm:text-5xl lg:text-[3.5rem] leading-[1.06]"
        />
        <p className="text-sm sm:text-base text-[#ABA295] max-w-2xl leading-relaxed">
          {t.contact.subtitle}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-[#151412] border border-white/[0.09] p-7 sm:p-8 space-y-6 text-sm">
            <div className="flex items-start gap-3.5">
              <MapPin className="w-4 h-4 shrink-0 mt-1" style={{ color: accent }} />
              <div>
                <div className="text-[10px] uppercase tracking-[0.2em] text-[#8E877B] mb-1">
                  {t.contact.addressLabel}
                </div>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${restaurant.name}, ${restaurant.address}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#F4EFE6] hover:underline underline-offset-4 leading-relaxed inline-block"
                >
                  {restaurant.address}
                </a>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <Phone className="w-4 h-4 shrink-0 mt-1" style={{ color: accent }} />
              <div>
                <div className="text-[10px] uppercase tracking-[0.2em] text-[#8E877B] mb-1">
                  {t.contact.phonesLabel}
                </div>
                <div className="font-mono-tabular text-[#F4EFE6] space-y-0.5">
                  <div>{restaurant.phone}</div>
                  {restaurant.secondaryPhone && <div>{restaurant.secondaryPhone}</div>}
                </div>
              </div>
            </div>

            {restaurant.email && (
              <div className="flex items-start gap-3.5">
                <Mail className="w-4 h-4 shrink-0 mt-1" style={{ color: accent }} />
                <div>
                  <div className="text-[10px] uppercase tracking-[0.2em] text-[#8E877B] mb-1">
                    {t.contact.emailLabel}
                  </div>
                  <a href={`mailto:${restaurant.email}`} className="text-[#F4EFE6] hover:underline">
                    {restaurant.email}
                  </a>
                </div>
              </div>
            )}

            {restaurant.instagramUrl && (
              <div className="flex items-start gap-3.5">
                <Instagram className="w-4 h-4 shrink-0 mt-1" style={{ color: accent }} />
                <div>
                  <div className="text-[10px] uppercase tracking-[0.2em] text-[#8E877B] mb-1">
                    Instagram
                  </div>
                  <a
                    href={restaurant.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#F4EFE6] hover:underline"
                  >
                    {restaurant.instagramHandle || '@jemis_cuisine'}
                  </a>
                </div>
              </div>
            )}

            {restaurant.facebookUrl && (
              <div className="flex items-start gap-3.5">
                <Facebook className="w-4 h-4 shrink-0 mt-1" style={{ color: accent }} />
                <div>
                  <div className="text-[10px] uppercase tracking-[0.2em] text-[#8E877B] mb-1">
                    Facebook
                  </div>
                  <a
                    href={restaurant.facebookUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#F4EFE6] hover:underline"
                  >
                    Jemis Cuisine
                  </a>
                </div>
              </div>
            )}

            <div className="pt-2">
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-gold h-11 w-full px-5 inline-flex items-center justify-center gap-2 text-[11px] uppercase tracking-[0.18em] font-semibold"
              >
                <MessageCircle className="w-4 h-4" />
                <span>{t.contact.whatsappBtn}</span>
              </a>
            </div>
          </div>

          <div className="bg-[#151412] border border-white/[0.09] p-7 space-y-4">
            <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.2em] text-[#F4EFE6]">
              <Clock className="w-4 h-4" style={{ color: accent }} />
              {t.contact.hoursTitle}
            </div>
            <div className="divide-y divide-white/[0.07] text-xs">
              {(restaurant.hours || []).map((h) => (
                <div key={h.label} className="py-2.5 flex justify-between gap-4">
                  <span className="text-[#ABA295]">{h.label}</span>
                  <span className="font-mono-tabular text-[#F4EFE6]">{h.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-8">
          <div className="space-y-4">
            <h2 className="font-display text-3xl text-[#F4EFE6] headline-balance">
              {t.contact.sendMessageTitle}
            </h2>
            <InquiryForm type="contact" accentColor={accent} />
          </div>

          <div className="bg-[#151412] border border-white/[0.09] overflow-hidden">
            <div className="px-6 py-3.5 border-b border-white/[0.08] text-[10px] uppercase tracking-[0.2em] text-[#C9C0B3]">
              {t.contact.mapTitle}
            </div>
            <div className="aspect-[16/9] w-full bg-[#1A1816]">
              <iframe
                title={
                  lang === 'en'
                    ? "Google Maps — Jemi's Cuisine, Galerie La Fontaine, Kinshasa"
                    : "Carte Google Maps — Jemi's Cuisine, Galerie La Fontaine, Kinshasa"
                }
                src="https://www.google.com/maps?q=Galerie+La+Fontaine+avenue+des+Batetela+Gombe+Kinshasa&output=embed"
                className="w-full h-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

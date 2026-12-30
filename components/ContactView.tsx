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
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20 space-y-14">
      <div className="space-y-4 border-b border-white/10 pb-8">
        <StrokeRevealHeading
          key={`contact-heading-${lang}`}
          as="h1"
          immediate
          eyebrow={t.contact.eyebrow}
          accentColor={accent}
          lines={[t.contact.title]}
          className="text-4xl sm:text-5xl leading-[1.08]"
        />
        <p className="text-sm sm:text-base text-[#B5AEA2] max-w-2xl leading-relaxed">
          {t.contact.subtitle}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-[#151514] border border-white/12 p-6 space-y-5 text-sm">
            <div className="flex items-start gap-3">
              <MapPin className="w-5 h-5 shrink-0 mt-0.5" style={{ color: accent }} />
              <div>
                <div className="text-[11px] uppercase tracking-[0.16em] text-[#9E9689] mb-1">
                  {t.contact.addressLabel}
                </div>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${restaurant.name}, ${restaurant.address}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#F5F2EC] hover:underline underline-offset-4 leading-relaxed inline-block"
                >
                  {restaurant.address}
                </a>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Phone className="w-5 h-5 shrink-0 mt-0.5" style={{ color: accent }} />
              <div>
                <div className="text-[11px] uppercase tracking-[0.16em] text-[#9E9689] mb-1">
                  {t.contact.phonesLabel}
                </div>
                <div className="font-mono-tabular text-[#F5F2EC] space-y-0.5">
                  <div>{restaurant.phone}</div>
                  {restaurant.secondaryPhone && <div>{restaurant.secondaryPhone}</div>}
                </div>
              </div>
            </div>

            {restaurant.email && (
              <div className="flex items-start gap-3">
                <Mail className="w-5 h-5 shrink-0 mt-0.5" style={{ color: accent }} />
                <div>
                  <div className="text-[11px] uppercase tracking-[0.16em] text-[#9E9689] mb-1">
                    {t.contact.emailLabel}
                  </div>
                  <a href={`mailto:${restaurant.email}`} className="text-[#F5F2EC] hover:underline">
                    {restaurant.email}
                  </a>
                </div>
              </div>
            )}

            {restaurant.instagramUrl && (
              <div className="flex items-start gap-3">
                <Instagram className="w-5 h-5 shrink-0 mt-0.5" style={{ color: accent }} />
                <div>
                  <div className="text-[11px] uppercase tracking-[0.16em] text-[#9E9689] mb-1">
                    Instagram
                  </div>
                  <a
                    href={restaurant.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#F5F2EC] hover:underline"
                  >
                    {restaurant.instagramHandle || '@jemis_cuisine'}
                  </a>
                </div>
              </div>
            )}

            {restaurant.facebookUrl && (
              <div className="flex items-start gap-3">
                <Facebook className="w-5 h-5 shrink-0 mt-0.5" style={{ color: accent }} />
                <div>
                  <div className="text-[11px] uppercase tracking-[0.16em] text-[#9E9689] mb-1">
                    Facebook
                  </div>
                  <a
                    href={restaurant.facebookUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#F5F2EC] hover:underline"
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
                className="btn-editorial min-h-[44px] w-full px-5 inline-flex items-center justify-center gap-2 text-xs uppercase tracking-[0.16em] font-medium"
              >
                <MessageCircle className="w-4 h-4 relative z-10" />
                <span>{t.contact.whatsappBtn}</span>
              </a>
            </div>
          </div>

          <div className="bg-[#151514] border border-white/12 p-6 space-y-3">
            <div className="flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-[#F5F2EC]">
              <Clock className="w-4 h-4" style={{ color: accent }} />
              {t.contact.hoursTitle}
            </div>
            <div className="divide-y divide-white/8 text-xs">
              {(restaurant.hours || []).map((h) => (
                <div key={h.label} className="py-2 flex justify-between gap-4">
                  <span className="text-[#A8A095]">{h.label}</span>
                  <span className="font-mono-tabular text-[#F5F2EC]">{h.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-8">
          <div className="space-y-3">
            <h2 className="font-display text-2xl text-[#F5F2EC]">{t.contact.sendMessageTitle}</h2>
            <InquiryForm type="contact" accentColor={accent} />
          </div>

          <div className="bg-[#151514] border border-white/12 overflow-hidden">
            <div className="px-5 py-3 border-b border-white/10 text-xs uppercase tracking-[0.16em] text-[#C9C2B6]">
              {t.contact.mapTitle}
            </div>
            <div className="aspect-[16/9] w-full bg-[#1C1B19]">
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

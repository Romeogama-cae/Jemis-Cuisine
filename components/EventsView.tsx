'use client';

import React from 'react';
import { Cake, Music, Users, Wine } from 'lucide-react';
import type { RestaurantConfig } from '@/lib/types';
import { useLanguage } from '@/components/LanguageContext';
import { EditorialReveal, StrokeRevealHeading } from '@/components/MotionPrimitives';
import { InquiryForm } from '@/components/InquiryForm';

const EVENT_ICONS = [Cake, Users, Wine, Music];

export function EventsView({ restaurant }: { restaurant: RestaurantConfig }) {
  const { t, lang } = useLanguage();
  const accent = restaurant.accentColor || '#F59B0A';

  return (
    <section className="max-w-6xl mx-auto px-5 sm:px-8 py-16 sm:py-24 space-y-16">
      <div className="space-y-4 border-b border-white/[0.09] pb-9">
        <StrokeRevealHeading
          key={`events-heading-${lang}`}
          as="h1"
          immediate
          eyebrow={t.events.eyebrow}
          accentColor={accent}
          lines={[t.events.title]}
          className="text-4xl sm:text-5xl lg:text-[3.5rem] leading-[1.06]"
        />
        <p className="text-sm sm:text-base text-[#ABA295] max-w-2xl leading-relaxed">
          {t.events.subtitle}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-white/[0.09] border border-white/[0.09]">
        {t.events.types.map((ev, idx) => {
          const Icon = EVENT_ICONS[idx % EVENT_ICONS.length];
          return (
            <EditorialReveal
              key={ev.title}
              delay={idx * 0.05}
              className="bg-[#151412] p-7 space-y-3.5"
            >
              <Icon className="w-5 h-5" style={{ color: accent }} />
              <h2 className="font-display text-2xl text-[#F4EFE6]">{ev.title}</h2>
              <p className="text-xs sm:text-sm text-[#A99F92] leading-relaxed">{ev.text}</p>
            </EditorialReveal>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        <div className="lg:col-span-5 space-y-5">
          <h2 className="font-display text-3xl text-[#F4EFE6] headline-balance">
            {t.events.formTitle}
          </h2>
          <p className="text-sm text-[#ABA295] leading-relaxed">{t.events.formText}</p>
          <div className="aspect-[4/3] overflow-hidden border border-white/[0.1] bg-[#151412]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/assets/aistudio/1798454194602_a19b5f07.jpg"
              alt={
                lang === 'en'
                  ? `Signature cocktail and lounge evening ambiance at ${restaurant.name}`
                  : `Cocktail signature et ambiance soirée lounge chez ${restaurant.name}`
              }
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        <div className="lg:col-span-7">
          <InquiryForm type="evenement" accentColor={accent} />
        </div>
      </div>
    </section>
  );
}

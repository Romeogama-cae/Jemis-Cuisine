'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, Sparkles, Users, UtensilsCrossed } from 'lucide-react';
import type { RestaurantConfig } from '@/lib/types';
import { useLanguage } from '@/components/LanguageContext';
import { EditorialReveal, StrokeRevealHeading } from '@/components/MotionPrimitives';

export function HistoireView({ restaurant }: { restaurant: RestaurantConfig }) {
  const { t, lang } = useLanguage();
  const accent = restaurant.accentColor || '#F59B0A';

  return (
    <section className="max-w-6xl mx-auto px-5 sm:px-8 py-16 sm:py-24 space-y-20">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center border-b border-white/[0.09] pb-16">
        <div className="lg:col-span-6 space-y-6">
          <StrokeRevealHeading
            key={`histoire-heading-${lang}`}
            as="h1"
            immediate
            eyebrow={t.history.eyebrow}
            accentColor={accent}
            lines={[t.history.title]}
            className="text-4xl sm:text-5xl lg:text-[3.5rem] leading-[1.06]"
          />
          <p className="text-sm sm:text-base text-[#D3CABE] leading-relaxed">
            {restaurant.name} {t.history.intro1} {restaurant.address}. {t.history.intro2}
          </p>
          <p
            className="border-l pl-4 py-1 text-xs sm:text-sm text-[#ABA295] leading-relaxed italic"
            style={{ borderColor: accent }}
          >
            {t.history.officialNote}
          </p>
          <div className="flex flex-wrap gap-3.5 pt-2">
            <Link
              href="/reservation"
              className="btn-gold h-11 px-7 inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] font-semibold"
            >
              <span>{t.history.bookTable}</span>
            </Link>
            <Link
              href="/menu"
              className="btn-editorial h-11 px-7 inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] font-medium"
            >
              <span>{t.history.exploreMenu}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="aspect-[4/3] overflow-hidden border border-white/[0.1] bg-[#151412]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/assets/aistudio/Screenshot_20261228-113725_3503adf6.jpg"
              alt={
                lang === 'en'
                  ? `Dining room and atmosphere at ${restaurant.name}`
                  : `Salle intérieure et ambiance de ${restaurant.name}`
              }
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </div>

      <div className="space-y-9">
        <h2 className="font-display text-3xl sm:text-4xl text-[#F4EFE6] headline-balance">
          {t.history.pillarsTitle}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 border border-white/[0.09] divide-y md:divide-y-0 md:divide-x divide-white/[0.09] bg-[#151412]">
          <EditorialReveal className="p-8 sm:p-9 space-y-4">
            <UtensilsCrossed className="w-5 h-5" style={{ color: accent }} />
            <h3 className="font-display text-2xl text-[#F4EFE6]">{t.history.pillar1Title}</h3>
            <p className="text-sm text-[#A99F92] leading-relaxed">{t.history.pillar1Text}</p>
          </EditorialReveal>
          <EditorialReveal delay={0.08} className="p-8 sm:p-9 space-y-4">
            <Sparkles className="w-5 h-5" style={{ color: accent }} />
            <h3 className="font-display text-2xl text-[#F4EFE6]">{t.history.pillar2Title}</h3>
            <p className="text-sm text-[#A99F92] leading-relaxed">{t.history.pillar2Text}</p>
          </EditorialReveal>
          <EditorialReveal delay={0.16} className="p-8 sm:p-9 space-y-4">
            <Users className="w-5 h-5" style={{ color: accent }} />
            <h3 className="font-display text-2xl text-[#F4EFE6]">{t.history.pillar3Title}</h3>
            <p className="text-sm text-[#A99F92] leading-relaxed">{t.history.pillar3Text}</p>
          </EditorialReveal>
        </div>
      </div>
    </section>
  );
}

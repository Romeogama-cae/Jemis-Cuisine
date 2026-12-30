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
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20 space-y-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center border-b border-white/10 pb-14">
        <div className="lg:col-span-6 space-y-6">
          <StrokeRevealHeading
            key={`histoire-heading-${lang}`}
            as="h1"
            immediate
            eyebrow={t.history.eyebrow}
            accentColor={accent}
            lines={[t.history.title]}
            className="text-4xl sm:text-5xl leading-[1.08]"
          />
          <p className="text-sm sm:text-base text-[#D8D1C5] leading-relaxed">
            {restaurant.name} {t.history.intro1} {restaurant.address}. {t.history.intro2}
          </p>
          <div
            className="border-l-2 pl-4 py-1 text-xs sm:text-sm text-[#A8A095] leading-relaxed"
            style={{ borderColor: accent }}
          >
            {t.history.officialNote}
          </div>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/menu"
              className="btn-editorial min-h-[46px] px-6 inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] font-medium"
            >
              <span>{t.history.exploreMenu}</span>
              <ArrowRight className="w-3.5 h-3.5 relative z-10" />
            </Link>
            <Link
              href="/reservation"
              className="min-h-[46px] px-5 border border-white/25 text-xs uppercase tracking-[0.16em] text-[#F5F2EC] hover:border-white/55 inline-flex items-center"
            >
              {t.history.bookTable}
            </Link>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="aspect-[4/3] overflow-hidden border border-white/12 bg-[#1A1917]">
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

      <div className="space-y-8">
        <h2 className="font-display text-3xl text-[#F5F2EC]">{t.history.pillarsTitle}</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 border border-white/12 divide-y md:divide-y-0 md:divide-x divide-white/12 bg-[#151514]">
          <EditorialReveal className="p-7 space-y-3">
            <UtensilsCrossed className="w-5 h-5" style={{ color: accent }} />
            <h3 className="font-display text-xl text-[#F5F2EC]">{t.history.pillar1Title}</h3>
            <p className="text-sm text-[#B5AEA2] leading-relaxed">{t.history.pillar1Text}</p>
          </EditorialReveal>
          <EditorialReveal delay={0.08} className="p-7 space-y-3">
            <Sparkles className="w-5 h-5" style={{ color: accent }} />
            <h3 className="font-display text-xl text-[#F5F2EC]">{t.history.pillar2Title}</h3>
            <p className="text-sm text-[#B5AEA2] leading-relaxed">{t.history.pillar2Text}</p>
          </EditorialReveal>
          <EditorialReveal delay={0.16} className="p-7 space-y-3">
            <Users className="w-5 h-5" style={{ color: accent }} />
            <h3 className="font-display text-xl text-[#F5F2EC]">{t.history.pillar3Title}</h3>
            <p className="text-sm text-[#B5AEA2] leading-relaxed">{t.history.pillar3Text}</p>
          </EditorialReveal>
        </div>
      </div>
    </section>
  );
}

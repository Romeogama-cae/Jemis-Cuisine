'use client';

import React from 'react';
import { Clock, MapPin, Phone } from 'lucide-react';
import type { DiningTable, RestaurantConfig } from '@/lib/types';
import { useLanguage } from '@/components/LanguageContext';
import { StrokeRevealHeading } from '@/components/MotionPrimitives';
import { ReservationFormFields } from '@/components/ReservationModal';

export function ReservationPageView({
  restaurant,
  tables,
}: {
  restaurant: RestaurantConfig;
  tables: DiningTable[];
}) {
  const { t, lang } = useLanguage();
  const accent = restaurant.accentColor || '#F59B0A';

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20 space-y-12">
      <div className="space-y-3 border-b border-white/10 pb-8">
        <StrokeRevealHeading
          key={`reservation-heading-${lang}`}
          as="h1"
          immediate
          eyebrow={`${restaurant.name} · ${t.reservation.eyebrow}`}
          accentColor={accent}
          lines={[t.reservation.title]}
          className="text-4xl sm:text-5xl leading-[1.08]"
        />
        <p className="text-sm sm:text-base text-[#B5AEA2] max-w-2xl leading-relaxed">
          {t.reservation.pageSubtitle}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-7 bg-[#151514] border border-white/12 p-6 sm:p-8">
          <ReservationFormFields
            restaurantName={restaurant.name}
            restaurantPhone={restaurant.phone}
            accentColor={accent}
            tables={tables}
          />
        </div>

        <aside className="lg:col-span-5 space-y-6">
          <div className="bg-[#151514] border border-white/12 p-6 space-y-5">
            <h2 className="font-display text-2xl text-[#F5F2EC]">
              {t.reservation.practicalInfo}
            </h2>
            <div className="space-y-4 text-sm text-[#B5AEA2]">
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 shrink-0 mt-1" style={{ color: accent }} />
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${restaurant.name}, ${restaurant.address}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#F5F2EC] hover:underline underline-offset-4 transition-colors"
                >
                  {restaurant.address}
                </a>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="w-4 h-4 shrink-0 mt-1" style={{ color: accent }} />
                <div className="font-mono-tabular space-y-0.5 text-[#F5F2EC]">
                  <div>{restaurant.phone}</div>
                  {restaurant.secondaryPhone && <div>{restaurant.secondaryPhone}</div>}
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="w-4 h-4 shrink-0 mt-1" style={{ color: accent }} />
                <div className="space-y-1 w-full">
                  {(restaurant.hours || []).map((h) => (
                    <div key={h.label} className="flex justify-between gap-4 text-xs">
                      <span>{h.label}</span>
                      <span className="font-mono-tabular text-[#F5F2EC]">{h.value}</span>
                    </div>
                  ))}
                  <p className="text-[11px] text-[#7D766B] pt-2">
                    {t.reservation.hoursCheckNote}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-[#151514] border border-white/12 p-6 space-y-4">
            <h2 className="font-display text-2xl text-[#F5F2EC]">
              {t.reservation.teppanyakiServices}
            </h2>
            <div className="space-y-2.5 text-sm">
              <div className="flex items-center justify-between gap-3 border-b border-white/8 pb-2">
                <span className="text-[#C9C2B6]">{t.reservation.service1}</span>
                <span className="font-mono-tabular text-[#F5F2EC]">
                  {lang === 'en' ? '1:00 PM – 2:30 PM' : '13h00 – 14h30'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 border-b border-white/8 pb-2">
                <span className="text-[#C9C2B6]">{t.reservation.service2}</span>
                <span className="font-mono-tabular text-[#F5F2EC]">
                  {lang === 'en' ? '7:00 PM – 8:30 PM' : '19h00 – 20h30'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-[#C9C2B6]">{t.reservation.service3}</span>
                <span className="font-mono-tabular text-[#F5F2EC]">
                  {lang === 'en' ? '9:30 PM – 11:00 PM' : '21h30 – 23h00'}
                </span>
              </div>
            </div>
            <p className="text-xs text-[#A8A095] leading-relaxed">
              {t.reservation.teppanyakiNote}
            </p>
          </div>
        </aside>
      </div>
    </section>
  );
}

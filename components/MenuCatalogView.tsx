'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import { ArrowRight, Search, UtensilsCrossed } from 'lucide-react';
import type { MenuCategory, MenuItem, RestaurantConfig } from '@/lib/types';
import { formatMoneyOrPending } from '@/lib/types';
import { PublicShell } from '@/components/PublicShell';
import { useLanguage } from '@/components/LanguageContext';
import { EDITORIAL_EASE, StrokeRevealHeading } from '@/components/MotionPrimitives';

export function MenuCatalogView({
  restaurant,
  categories,
  menuItems,
}: {
  restaurant: RestaurantConfig;
  categories: MenuCategory[];
  menuItems: MenuItem[];
}) {
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const { t } = useLanguage();

  const accent = restaurant.accentColor || '#F59B0A';

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return menuItems.filter((item) => {
      if (selectedCategory !== 'all' && item.categoryId !== selectedCategory) return false;
      if (onlyAvailable && !item.isAvailable) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
      );
    });
  }, [menuItems, selectedCategory, search, onlyAvailable]);

  const hasPendingPrices = menuItems.some((m) => m.priceMinor <= 0);

  return (
    <PublicShell restaurant={restaurant}>
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20 space-y-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-white/10 pb-8">
          <StrokeRevealHeading
            as="h1"
            immediate
            eyebrow={`${restaurant.name} · ${t.menu.eyebrow}`}
            accentColor={accent}
            lines={[t.menu.title]}
            className="text-4xl sm:text-5xl leading-[1.08]"
          />
          <Link
            href="/client?mode=a_emporter"
            className="btn-editorial min-h-[46px] px-6 inline-flex items-center justify-center gap-2 text-xs uppercase tracking-[0.16em] font-medium self-start md:self-auto whitespace-nowrap"
          >
            <span>{t.menu.orderCta}</span>
            <ArrowRight className="w-3.5 h-3.5 relative z-10" />
          </Link>
        </div>

        {hasPendingPrices && (
          <div className="bg-[#151514] border border-white/12 p-4 text-xs sm:text-sm text-[#C9C2B6] leading-relaxed">
            {t.menu.pendingPricesNoticeBefore}{' '}
            <strong className="text-[#F5F2EC]">{t.menu.pendingPricesTag}</strong>{' '}
            {t.menu.pendingPricesNoticeAfter}
          </div>
        )}

        {/* Recherche & filtres */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#8E877B] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.menu.searchPlaceholder}
                className="w-full min-h-[46px] pl-10 pr-4 bg-[#151514] border border-white/15 text-sm text-[#F5F2EC] placeholder:text-[#7D766B] focus:outline-none focus:border-[#F59B0A]"
              />
            </div>
            <label className="min-h-[46px] px-4 bg-[#151514] border border-white/15 inline-flex items-center gap-2.5 text-xs uppercase tracking-[0.14em] text-[#D8D1C5] cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={onlyAvailable}
                onChange={(e) => setOnlyAvailable(e.target.checked)}
                className="accent-[#F59B0A]"
              />
              {t.menu.availableOnly}
            </label>
          </div>

          <div
            role="tablist"
            aria-label="Catégories du menu"
            className="flex items-center gap-2 overflow-x-auto pb-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedCategory === 'all'}
              onClick={() => setSelectedCategory('all')}
              className={`min-h-[40px] px-4 text-xs uppercase tracking-[0.14em] border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedCategory === 'all'
                  ? 'text-[#121110] font-semibold border-transparent'
                  : 'bg-[#151514] border-white/15 text-[#C9C2B6] hover:border-white/40'
              }`}
              style={selectedCategory === 'all' ? { backgroundColor: accent } : undefined}
            >
              {t.menu.all} ({menuItems.length})
            </button>
            {categories.map((cat) => {
              const active = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`min-h-[40px] px-4 text-xs uppercase tracking-[0.14em] border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'text-[#121110] font-semibold border-transparent'
                      : 'bg-[#151514] border-white/15 text-[#C9C2B6] hover:border-white/40'
                  }`}
                  style={active ? { backgroundColor: accent } : undefined}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Grille du menu */}
        {filtered.length === 0 ? (
          <div className="bg-[#151514] border border-white/12 p-12 text-center space-y-2">
            <UtensilsCrossed className="w-6 h-6 mx-auto text-[#8E877B]" />
            <p className="text-sm text-[#A89F92]">{t.menu.emptyState}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((item, idx) => {
              const catName =
                categories.find((c) => c.id === item.categoryId)?.name || '';
              return (
                <motion.article
                  key={item.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.35,
                    delay: Math.min(idx * 0.03, 0.24),
                    ease: EDITORIAL_EASE,
                  }}
                  className={`bg-[#151514] border border-white/12 flex flex-col justify-between overflow-hidden ${
                    !item.isAvailable ? 'opacity-65' : ''
                  }`}
                >
                  <div>
                    {item.imageUrl ? (
                      <div className="aspect-[4/3] bg-[#1C1B19] overflow-hidden">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : (
                      <div className="aspect-[4/3] bg-[#1A1917] flex items-center justify-center border-b border-white/8">
                        <UtensilsCrossed className="w-8 h-8 text-white/20" />
                      </div>
                    )}
                    <div className="p-5 space-y-2">
                      <div className="flex items-center justify-between gap-2 text-[11px] uppercase tracking-[0.14em] text-[#8E877B]">
                        <span>{catName}</span>
                        <span>
                          {item.isAvailable ? t.menu.available : t.menu.unavailable}
                        </span>
                      </div>
                      <h2 className="font-display text-xl text-[#F5F2EC] leading-snug">
                        {item.name}
                      </h2>
                      <p className="text-sm text-[#B5AEA2] leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  </div>
                  <div className="px-5 py-4 border-t border-white/10 flex items-center justify-between gap-3">
                    <span
                      className="font-mono-tabular text-sm font-semibold"
                      style={{ color: accent }}
                    >
                      {formatMoneyOrPending(item.priceMinor, restaurant.currency)}
                    </span>
                    <Link
                      href="/client?mode=a_emporter"
                      className="text-[11px] uppercase tracking-[0.14em] text-[#F5F2EC] hover:underline whitespace-nowrap"
                    >
                      {t.nav.order} →
                    </Link>
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}
      </section>
    </PublicShell>
  );
}

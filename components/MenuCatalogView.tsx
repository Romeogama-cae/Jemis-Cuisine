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
      <section className="max-w-6xl mx-auto px-5 sm:px-8 py-16 sm:py-24 space-y-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-white/[0.09] pb-9">
          <StrokeRevealHeading
            as="h1"
            immediate
            eyebrow={`${restaurant.name} · ${t.menu.eyebrow}`}
            accentColor={accent}
            lines={[t.menu.title]}
            className="text-4xl sm:text-5xl lg:text-[3.5rem] leading-[1.06]"
          />
          <Link
            href="/client?mode=a_emporter"
            className="btn-gold h-11 px-7 inline-flex items-center justify-center gap-2 text-[11px] uppercase tracking-[0.18em] font-semibold self-start md:self-auto whitespace-nowrap"
          >
            <span>{t.menu.orderCta}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {hasPendingPrices && (
          <p className="border-l border-white/20 pl-4 text-xs sm:text-sm text-[#ABA295] leading-relaxed max-w-3xl italic">
            {t.menu.pendingPricesNoticeBefore}{' '}
            <strong className="text-[#E5DDD0] not-italic">{t.menu.pendingPricesTag}</strong>{' '}
            {t.menu.pendingPricesNoticeAfter}
          </p>
        )}

        {/* Recherche & filtres */}
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#7E766B] absolute left-0 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.menu.searchPlaceholder}
                className="w-full h-11 pl-7 pr-2 bg-transparent border-b border-white/20 text-sm text-[#F4EFE6] placeholder:text-[#6B645A] focus:outline-none focus:border-[#F59B0A] transition-colors"
              />
            </div>
            <label className="inline-flex items-center gap-2.5 text-[11px] uppercase tracking-[0.16em] text-[#C9C0B3] cursor-pointer shrink-0 select-none">
              <input
                type="checkbox"
                checked={onlyAvailable}
                onChange={(e) => setOnlyAvailable(e.target.checked)}
                className="h-3.5 w-3.5 accent-[#F59B0A]"
              />
              {t.menu.availableOnly}
            </label>
          </div>

          <div
            role="tablist"
            aria-label="Catégories du menu"
            className="flex items-center gap-6 overflow-x-auto border-b border-white/[0.09]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedCategory === 'all'}
              onClick={() => setSelectedCategory('all')}
              className={`relative pb-3.5 text-[11px] uppercase tracking-[0.18em] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedCategory === 'all'
                  ? 'text-[#F4EFE6] font-medium'
                  : 'text-[#8E877B] hover:text-[#D8CFC2]'
              }`}
            >
              {t.menu.all} ({menuItems.length})
              {selectedCategory === 'all' && (
                <motion.span
                  layoutId="menu-cat-underline"
                  transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
                  className="absolute bottom-0 left-0 right-0 h-[1.5px]"
                  style={{ backgroundColor: accent }}
                />
              )}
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
                  className={`relative pb-3.5 text-[11px] uppercase tracking-[0.18em] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'text-[#F4EFE6] font-medium'
                      : 'text-[#8E877B] hover:text-[#D8CFC2]'
                  }`}
                >
                  {cat.name}
                  {active && (
                    <motion.span
                      layoutId="menu-cat-underline"
                      transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
                      className="absolute bottom-0 left-0 right-0 h-[1.5px]"
                      style={{ backgroundColor: accent }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Grille de la carte */}
        {filtered.length === 0 ? (
          <div className="border-t border-b border-white/[0.09] py-20 text-center space-y-3">
            <UtensilsCrossed className="w-6 h-6 mx-auto text-[#7E766B]" />
            <p className="text-sm text-[#ABA295]">{t.menu.emptyState}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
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
                    delay: Math.min(idx * 0.025, 0.22),
                    ease: EDITORIAL_EASE,
                  }}
                  className={`group bg-[#151412] border border-white/[0.09] hover:border-white/[0.22] flex flex-col justify-between overflow-hidden transition-colors ${
                    !item.isAvailable ? 'opacity-60' : ''
                  }`}
                >
                  <div>
                    {item.imageUrl ? (
                      <div className="aspect-[4/3] bg-[#1A1816] overflow-hidden">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-[1.05] transition-transform duration-700 ease-out"
                        />
                      </div>
                    ) : (
                      <div className="aspect-[4/3] bg-[#181715] flex items-center justify-center border-b border-white/[0.06]">
                        <UtensilsCrossed className="w-7 h-7 text-white/15" />
                      </div>
                    )}
                    <div className="p-6 space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-[10px] uppercase tracking-[0.2em] text-[#8E877B]">
                        <span>{catName}</span>
                        {!item.isAvailable && (
                          <span className="text-[#C8A49B]">{t.menu.unavailable}</span>
                        )}
                      </div>
                      <h2 className="font-display text-2xl text-[#F4EFE6] leading-snug headline-balance">
                        {item.name}
                      </h2>
                      <p className="text-sm text-[#A99F92] leading-relaxed line-clamp-3">
                        {item.description}
                      </p>
                    </div>
                  </div>
                  <div className="px-6 py-4 border-t border-white/[0.07] flex items-center justify-between gap-3">
                    <span
                      className={`font-mono-tabular text-sm ${
                        item.priceMinor > 0 ? 'font-semibold' : 'italic text-[#9F9689]'
                      }`}
                      style={item.priceMinor > 0 ? { color: accent } : undefined}
                    >
                      {formatMoneyOrPending(item.priceMinor, restaurant.currency)}
                    </span>
                    <Link
                      href="/client?mode=a_emporter"
                      className="text-[11px] uppercase tracking-[0.16em] text-[#E5DDD0] hover:text-white inline-flex items-center gap-1.5 group-hover:gap-2.5 transition-all whitespace-nowrap"
                    >
                      {t.nav.order} <ArrowRight className="w-3 h-3" style={{ color: accent }} />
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

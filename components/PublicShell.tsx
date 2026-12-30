'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { Facebook, Globe, Instagram, Menu, MessageCircle, X } from 'lucide-react';
import type { RestaurantConfig } from '@/lib/types';
import { BrandMark } from '@/components/BrandMark';
import { BrandThemeSync } from '@/components/BrandThemeSync';
import { CustomerAuthOverlays, CustomerProfileMenu } from '@/components/CustomerProfileMenu';
import { useLanguage } from '@/components/LanguageContext';
import { EDITORIAL_EASE } from '@/components/MotionPrimitives';

export function PublicShell({
  restaurant,
  children,
}: {
  restaurant: RestaurantConfig;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { lang, setLang, t } = useLanguage();
  const accent = restaurant.accentColor || '#F59B0A';
  const waHref = restaurant.whatsappNumber
    ? `https://wa.me/${restaurant.whatsappNumber.replace(/\D/g, '')}`
    : 'https://wa.me/243999909365';

  const navLinks = [
    { href: '/', label: t.nav.home },
    { href: '/histoire', label: t.nav.story },
    { href: '/menu', label: t.nav.menu },
    { href: '/reservation', label: t.nav.reservation },
    { href: '/evenements', label: t.nav.events },
    { href: '/galerie', label: t.nav.gallery },
    { href: '/contact', label: t.nav.contact },
  ];

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#111111] text-[#F5F2EC] flex flex-col overflow-x-clip">
        <BrandThemeSync accentColor={accent} />

        <header className="sticky top-0 z-40 bg-[#111111]/92 backdrop-blur-md border-b border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 h-20 flex items-center justify-between gap-3">
            <Link href="/" className="shrink-0">
              <BrandMark restaurant={restaurant} size="sm" />
            </Link>

            <nav
              aria-label="Navigation principale"
              className="hidden xl:flex items-center gap-5 text-[11px] tracking-[0.16em] uppercase text-[#C9C2B6]"
            >
              {navLinks.map((item) => {
                const active =
                  item.href === '/'
                    ? pathname === '/'
                    : pathname?.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b ${
                      active
                        ? 'text-[#F5F2EC]'
                        : 'border-transparent hover:text-[#F5F2EC]'
                    }`}
                    style={active ? { borderColor: accent } : undefined}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setLang(lang === 'fr' ? 'en' : 'fr')}
                aria-label="Change language"
                className="hidden md:inline-flex min-h-[40px] px-2.5 border border-white/15 hover:border-[#F7B733]/50 text-[10px] uppercase tracking-[0.14em] text-[#C9C2B6] hover:text-[#F5F2EC] items-center gap-1.5 transition-colors cursor-pointer shrink-0"
              >
                <Globe className="w-3.5 h-3.5 text-[#F7B733]" />
                <span>{lang.toUpperCase()}</span>
              </button>

              <Link
                href="/client"
                className="hidden sm:inline-flex min-h-[40px] px-3.5 border border-white/20 text-[11px] uppercase tracking-[0.14em] text-[#F5F2EC] hover:border-white/50 items-center justify-center whitespace-nowrap transition-colors"
              >
                {t.nav.order}
              </Link>

              <div className="flex">
                <CustomerProfileMenu restaurant={restaurant} />
              </div>

              <Link
                href="/staff"
                className="hidden lg:inline-flex min-h-[40px] px-3.5 border border-[#F5F2EC]/40 text-[11px] uppercase tracking-[0.14em] font-medium text-[#F5F2EC] hover:bg-[#F5F2EC] hover:text-[#111111] items-center justify-center whitespace-nowrap transition-colors duration-300"
              >
                {t.nav.admin}
              </Link>

              <button
                type="button"
                aria-label={t.nav.openMenuAria}
                onClick={() => setMobileOpen((v) => !v)}
                className="xl:hidden h-10 w-10 border border-white/20 flex items-center justify-center text-[#F5F2EC] cursor-pointer"
              >
                {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <AnimatePresence>
            {mobileOpen && (
              <motion.nav
                aria-label="Navigation mobile"
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
                className="xl:hidden bg-[#141413] border-t border-white/10 px-4 py-5 space-y-1"
              >
                {navLinks.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="block py-2.5 text-xs uppercase tracking-[0.16em] text-[#D8D1C5] hover:text-[#F5F2EC] border-b border-white/5"
                  >
                    {item.label}
                  </Link>
                ))}
                <div className="pt-4 flex flex-wrap items-center gap-3">
                  <CustomerProfileMenu
                    restaurant={restaurant}
                    compact
                    onAfterTrigger={() => setMobileOpen(false)}
                  />
                  <Link
                    href="/client"
                    onClick={() => setMobileOpen(false)}
                    className="min-h-[42px] px-5 border border-white/25 text-xs uppercase tracking-[0.16em] text-[#F5F2EC] inline-flex items-center"
                  >
                    {t.nav.order}
                  </Link>
                  <Link
                    href="/staff"
                    onClick={() => setMobileOpen(false)}
                    className="min-h-[42px] px-5 border border-[#F5F2EC]/50 text-xs uppercase tracking-[0.16em] text-[#F5F2EC] inline-flex items-center"
                  >
                    {t.nav.admin}
                  </Link>
                  <button
                    type="button"
                    onClick={() => setLang(lang === 'fr' ? 'en' : 'fr')}
                    className="min-h-[42px] px-4 border border-white/20 text-xs uppercase tracking-[0.14em] text-[#C9C2B6] inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Globe className="w-3.5 h-3.5 text-[#F7B733]" />
                    <span>{lang === 'fr' ? 'FR → EN' : 'EN → FR'}</span>
                  </button>
                </div>
              </motion.nav>
            )}
          </AnimatePresence>
        </header>

        <main className="flex-1">{children}</main>

        <footer className="bg-[#0C0C0B] border-t border-white/10 py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-12">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 items-start">
              <div className="lg:col-span-7 space-y-4">
                <BrandMark restaurant={restaurant} size="md" />
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${restaurant.name}, ${restaurant.address}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block text-sm text-[#A8A095] hover:text-[#F5F2EC] hover:underline underline-offset-4 leading-relaxed max-w-md transition-colors"
                >
                  {restaurant.address}
                </a>
                <div className="space-y-1 text-sm font-mono-tabular text-[#D8D1C5]">
                  <div>{restaurant.phone}</div>
                  {restaurant.secondaryPhone && <div>{restaurant.secondaryPhone}</div>}
                </div>
                {restaurant.email && (
                  <a
                    href={`mailto:${restaurant.email}`}
                    className="inline-block text-sm text-[#B5AEA2] hover:text-[#F5F2EC] transition-colors"
                  >
                    {restaurant.email}
                  </a>
                )}
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[40px] px-4 border border-white/20 text-xs uppercase tracking-[0.14em] text-[#F5F2EC] hover:border-white/50 inline-flex items-center gap-2 transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5" style={{ color: accent }} />
                    WhatsApp
                  </a>
                  {restaurant.instagramUrl && (
                    <a
                      href={restaurant.instagramUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[40px] px-4 border border-white/20 text-xs uppercase tracking-[0.14em] text-[#F5F2EC] hover:border-white/50 inline-flex items-center gap-2 transition-colors"
                    >
                      <Instagram className="w-3.5 h-3.5" style={{ color: accent }} />
                      {restaurant.instagramHandle || 'Instagram'}
                    </a>
                  )}
                  {restaurant.facebookUrl && (
                    <a
                      href={restaurant.facebookUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[40px] px-4 border border-white/20 text-xs uppercase tracking-[0.14em] text-[#F5F2EC] hover:border-white/50 inline-flex items-center gap-2 transition-colors"
                    >
                      <Facebook className="w-3.5 h-3.5" style={{ color: accent }} />
                      Jemis Cuisine
                    </a>
                  )}
                </div>
              </div>

              <div className="lg:col-span-4 lg:col-start-9 space-y-3.5">
                <h3 className="text-[11px] uppercase tracking-[0.2em] text-[#F5F2EC] font-medium">
                  {t.nav.discover}
                </h3>
                <ul className="space-y-2 text-sm text-[#A8A095]">
                  {navLinks.map((link) => (
                    <li key={link.href}>
                      <Link href={link.href} className="hover:text-[#F5F2EC] transition-colors">
                        {link.label}
                      </Link>
                    </li>
                  ))}
                  <li>
                    <Link href="/client" className="hover:text-[#F5F2EC] transition-colors">
                      {t.nav.ordersDelivery}
                    </Link>
                  </li>
                </ul>
              </div>
            </div>

            <div className="pt-8 border-t border-white/10 flex flex-col items-center justify-center text-center gap-2 text-sm text-[#A8A095]">
              <span>
                © {new Date().getFullYear()} {restaurant.name} · Gombe, Kinshasa
              </span>
              <span className="text-xs sm:text-sm text-[#7D766B]">
                {t.nav.designedBy}
              </span>
            </div>
          </div>
        </footer>

        <CustomerAuthOverlays restaurant={restaurant} />
      </div>
    </MotionConfig>
  );
}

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

  // Barre supérieure épurée (5 liens clés pour une lecture calme et immédiate)
  const primaryNavLinks = [
    { href: '/menu', label: t.nav.menu },
    { href: '/reservation', label: t.nav.reservation },
    { href: '/histoire', label: t.nav.story },
    { href: '/galerie', label: t.nav.gallery },
    { href: '/contact', label: t.nav.contact },
  ];

  // Tous les liens accessibles depuis le menu mobile et le pied de page
  const allNavLinks = [
    { href: '/', label: t.nav.home },
    { href: '/menu', label: t.nav.menu },
    { href: '/reservation', label: t.nav.reservation },
    { href: '/histoire', label: t.nav.story },
    { href: '/evenements', label: t.nav.events },
    { href: '/galerie', label: t.nav.gallery },
    { href: '/contact', label: t.nav.contact },
  ];

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#0E0D0C] text-[#F4EFE6] flex flex-col overflow-x-clip">
        <BrandThemeSync accentColor={accent} />

        <header className="sticky top-0 z-40 bg-[#0E0D0C]/88 backdrop-blur-md border-b border-white/[0.08]">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 h-[72px] flex items-center justify-between gap-6">
            <Link
              href="/"
              aria-label={restaurant.name}
              className="shrink-0 flex items-center transition-opacity hover:opacity-90"
            >
              <BrandMark restaurant={restaurant} size="sm" />
            </Link>

            <nav
              aria-label="Navigation principale"
              className="hidden lg:flex items-center gap-8 text-[11px] tracking-[0.18em] uppercase text-[#B9B0A2]"
            >
              {primaryNavLinks.map((item) => {
                const active = pathname?.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`relative py-2 whitespace-nowrap shrink-0 transition-colors ${
                      active ? 'text-[#F4EFE6]' : 'hover:text-[#F4EFE6]'
                    }`}
                  >
                    {item.label}
                    {active && (
                      <motion.span
                        layoutId="public-nav-underline"
                        transition={{ duration: 0.25, ease: EDITORIAL_EASE }}
                        className="absolute bottom-0 left-0 right-0 h-[1.5px]"
                        style={{ backgroundColor: accent }}
                      />
                    )}
                  </Link>
                );
              })}
            </nav>

            <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setLang(lang === 'fr' ? 'en' : 'fr')}
                aria-label={lang === 'fr' ? 'Switch to English' : 'Passer en français'}
                title={lang === 'fr' ? 'English' : 'Français'}
                className="hidden md:inline-flex h-9 px-2.5 text-[10px] uppercase tracking-[0.16em] text-[#ABA295] hover:text-[#F4EFE6] items-center gap-1.5 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
              >
                <Globe className="w-3.5 h-3.5 opacity-80" style={{ color: accent }} />
                <span>{lang.toUpperCase()}</span>
              </button>

              <Link
                href="/client"
                className="hidden sm:inline-flex btn-gold h-9 px-4 text-[10px] uppercase tracking-[0.18em] font-semibold items-center justify-center whitespace-nowrap shrink-0"
              >
                {t.nav.order}
              </Link>

              <div className="flex shrink-0">
                <CustomerProfileMenu restaurant={restaurant} />
              </div>

              <button
                type="button"
                aria-label={t.nav.openMenuAria}
                onClick={() => setMobileOpen((v) => !v)}
                className="lg:hidden h-9 w-9 border border-white/15 hover:border-white/40 flex items-center justify-center text-[#F4EFE6] cursor-pointer transition-colors"
              >
                {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <AnimatePresence>
            {mobileOpen && (
              <motion.nav
                aria-label="Navigation mobile"
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2, ease: EDITORIAL_EASE }}
                className="lg:hidden bg-[#121110] border-t border-white/[0.08] px-5 py-6 space-y-5"
              >
                <div className="space-y-0.5">
                  {allNavLinks.map((item) => {
                    const active =
                      item.href === '/'
                        ? pathname === '/'
                        : pathname?.startsWith(item.href);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        className={`flex items-center justify-between py-3 text-xs uppercase tracking-[0.18em] border-b border-white/[0.06] transition-colors ${
                          active ? 'text-[#F4EFE6]' : 'text-[#C9C0B3] hover:text-[#F4EFE6]'
                        }`}
                      >
                        <span>{item.label}</span>
                        {active && (
                          <span
                            className="h-1.5 w-1.5 rounded-full"
                            style={{ backgroundColor: accent }}
                          />
                        )}
                      </Link>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <Link
                    href="/client"
                    onClick={() => setMobileOpen(false)}
                    className="btn-gold h-11 px-6 text-[11px] uppercase tracking-[0.18em] font-semibold inline-flex items-center"
                  >
                    {t.nav.order}
                  </Link>
                  <CustomerProfileMenu
                    restaurant={restaurant}
                    compact
                    onAfterTrigger={() => setMobileOpen(false)}
                  />
                  <button
                    type="button"
                    onClick={() => setLang(lang === 'fr' ? 'en' : 'fr')}
                    className="h-11 px-4 border border-white/15 text-[11px] uppercase tracking-[0.16em] text-[#C9C0B3] hover:text-[#F4EFE6] inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Globe className="w-3.5 h-3.5" style={{ color: accent }} />
                    <span>{lang === 'fr' ? 'FR / EN' : 'EN / FR'}</span>
                  </button>
                  <Link
                    href="/staff"
                    onClick={() => setMobileOpen(false)}
                    className="h-11 px-4 border border-white/15 text-[11px] uppercase tracking-[0.16em] text-[#ABA295] hover:text-[#F4EFE6] inline-flex items-center"
                  >
                    {t.nav.admin}
                  </Link>
                </div>
              </motion.nav>
            )}
          </AnimatePresence>
        </header>

        <main className="flex-1">{children}</main>

        <footer className="bg-[#090807] border-t border-white/[0.08] py-16 sm:py-20">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-14">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8 items-start">
              {/* Colonne 1 : Maison & Adresse */}
              <div className="lg:col-span-4 space-y-5">
                <BrandMark restaurant={restaurant} size="md" />
                <p className="text-sm text-[#9F9689] leading-relaxed max-w-xs">
                  {lang === 'en'
                    ? 'Japanese gastronomy, Teppanyaki theatre and refined lounge dining in the heart of Gombe.'
                    : 'Gastronomie japonaise, spectacle Teppanyaki et salon lounge raffiné au cœur de la Gombe.'}
                </p>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${restaurant.name}, ${restaurant.address}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block text-sm text-[#C9C0B3] hover:text-[#F4EFE6] underline-offset-4 hover:underline leading-relaxed max-w-xs transition-colors"
                >
                  {restaurant.address}
                </a>
              </div>

              {/* Colonne 2 : Horaires */}
              <div className="lg:col-span-3 space-y-4">
                <h3 className="text-[10px] uppercase tracking-[0.22em] text-[#F4EFE6]/90 font-medium">
                  {t.contact.hoursTitle}
                </h3>
                <div className="space-y-2.5 text-sm text-[#ABA295]">
                  {(restaurant.hours || []).length > 0 ? (
                    (restaurant.hours || []).map((h) => (
                      <div key={h.label} className="flex flex-col gap-0.5">
                        <span className="text-xs text-[#7E766B]">{h.label}</span>
                        <span className="font-mono-tabular text-[#E5DDD0]">{h.value}</span>
                      </div>
                    ))
                  ) : (
                    <div className="space-y-1">
                      <div className="text-xs text-[#7E766B]">Teppanyaki</div>
                      <div className="font-mono-tabular text-[#E5DDD0]">13h00 · 19h00 · 21h30</div>
                    </div>
                  )}
                </div>
              </div>

              {/* Colonne 3 : Explorer */}
              <div className="lg:col-span-2 space-y-4">
                <h3 className="text-[10px] uppercase tracking-[0.22em] text-[#F4EFE6]/90 font-medium">
                  {t.nav.discover}
                </h3>
                <ul className="space-y-2.5 text-sm text-[#ABA295]">
                  {allNavLinks.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        className="hover:text-[#F4EFE6] transition-colors"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                  <li>
                    <Link
                      href="/client"
                      className="hover:text-[#F4EFE6] transition-colors"
                    >
                      {t.nav.ordersDelivery}
                    </Link>
                  </li>
                </ul>
              </div>

              {/* Colonne 4 : Contact & Réseaux */}
              <div className="lg:col-span-3 space-y-4">
                <h3 className="text-[10px] uppercase tracking-[0.22em] text-[#F4EFE6]/90 font-medium">
                  {t.nav.contact}
                </h3>
                <div className="space-y-1.5 text-sm font-mono-tabular text-[#E5DDD0]">
                  <a
                    href={`tel:${restaurant.phone.replace(/\s+/g, '')}`}
                    className="block hover:text-white transition-colors"
                  >
                    {restaurant.phone}
                  </a>
                  {restaurant.secondaryPhone && (
                    <a
                      href={`tel:${restaurant.secondaryPhone.replace(/\s+/g, '')}`}
                      className="block hover:text-white transition-colors"
                    >
                      {restaurant.secondaryPhone}
                    </a>
                  )}
                </div>
                {restaurant.email && (
                  <a
                    href={`mailto:${restaurant.email}`}
                    className="block text-sm text-[#ABA295] hover:text-[#F4EFE6] transition-colors"
                  >
                    {restaurant.email}
                  </a>
                )}
                <div className="flex flex-wrap items-center gap-2 pt-2">
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="WhatsApp"
                    className="h-9 px-3 border border-white/15 hover:border-white/40 text-[10px] uppercase tracking-[0.14em] text-[#E5DDD0] inline-flex items-center gap-1.5 transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5" style={{ color: accent }} />
                    WhatsApp
                  </a>
                  {restaurant.instagramUrl && (
                    <a
                      href={restaurant.instagramUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Instagram"
                      className="h-9 px-3 border border-white/15 hover:border-white/40 text-[10px] uppercase tracking-[0.14em] text-[#E5DDD0] inline-flex items-center gap-1.5 transition-colors"
                    >
                      <Instagram className="w-3.5 h-3.5" style={{ color: accent }} />
                      Instagram
                    </a>
                  )}
                  {restaurant.facebookUrl && (
                    <a
                      href={restaurant.facebookUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Facebook"
                      className="h-9 px-3 border border-white/15 hover:border-white/40 text-[10px] uppercase tracking-[0.14em] text-[#E5DDD0] inline-flex items-center gap-1.5 transition-colors"
                    >
                      <Facebook className="w-3.5 h-3.5" style={{ color: accent }} />
                      Facebook
                    </a>
                  )}
                </div>
                <div className="pt-3 flex items-center gap-5 text-[11px] uppercase tracking-[0.16em]">
                  <button
                    type="button"
                    onClick={() => setLang(lang === 'fr' ? 'en' : 'fr')}
                    className="inline-flex items-center gap-1.5 text-[#9F9689] hover:text-[#F4EFE6] transition-colors cursor-pointer"
                  >
                    <Globe className="w-3.5 h-3.5" style={{ color: accent }} />
                    <span>{lang === 'fr' ? 'Français · EN' : 'English · FR'}</span>
                  </button>
                  <Link
                    href="/staff"
                    className="text-[#7E766B] hover:text-[#E5DDD0] transition-colors"
                  >
                    {t.nav.admin}
                  </Link>
                </div>
              </div>
            </div>

            <div className="pt-8 border-t border-white/[0.08] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#7E766B]">
              <span>
                © {new Date().getFullYear()} {restaurant.name} · Gombe, Kinshasa
              </span>
              <span>{t.nav.designedBy}</span>
            </div>
          </div>
        </footer>

        <CustomerAuthOverlays restaurant={restaurant} />
      </div>
    </MotionConfig>
  );
}

'use client';

import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import type { RestaurantConfig } from '@/lib/types';
import { PublicShell } from '@/components/PublicShell';
import { useLanguage } from '@/components/LanguageContext';
import { EDITORIAL_EASE, StrokeRevealHeading } from '@/components/MotionPrimitives';

const GALLERY_ITEMS = [
  { id: 'g1', category: 'Ambiance & Lounge', src: '/assets/aistudio/Screenshot_20261228-113725_3503adf6.jpg', title: 'Salle intérieure & arches illuminées' },
  { id: 'g2', category: 'Ambiance & Lounge', src: '/assets/aistudio/1798454160802_9d925d86.jpg', title: 'Chef Teppanyaki en démonstration' },
  { id: 'g3', category: 'Cuisine & Sushis', src: '/assets/aistudio/1798454151831_b8d84703.jpg', title: 'Grand plateau Sushi & Sashimi sur glace' },
  { id: 'g4', category: 'Cuisine & Sushis', src: '/assets/aistudio/1798454136438_2c70bd83.jpg', title: 'Assortiment makis & sashimi en baquet' },
  { id: 'g5', category: 'Cuisine & Sushis', src: '/assets/aistudio/1798454175128_4b26a2e8.jpg', title: 'Bento japonais au saumon' },
  { id: 'g6', category: 'Cuisine & Sushis', src: '/assets/aistudio/1798454235424_96fe88be.jpg', title: 'Dim sums vapeur en panier bambou' },
  { id: 'g7', category: 'Cuisine & Sushis', src: '/assets/aistudio/1798454186557_a1c6edf6.jpg', title: 'Bao artisanal sur assiette émeraude' },
  { id: 'g8', category: 'Cuisine & Sushis', src: '/assets/aistudio/1798454170696_1c386217.jpg', title: 'Tentacule de poulpe grillé & salade' },
  { id: 'g9', category: 'Cuisine & Sushis', src: '/assets/aistudio/1798454147155_9341ae28.jpg', title: 'Poulet grillé mariné sur bambou' },
  { id: 'g10', category: 'Cuisine & Sushis', src: '/assets/aistudio/1798454215074_f2d1d243.jpg', title: 'Duo dim sums & plat sauté épicé' },
  { id: 'g11', category: 'Cuisine & Sushis', src: '/assets/aistudio/1798454183695_c312f099.jpg', title: 'Vue zénithale dim sums & sauté' },
  { id: 'g12', category: 'Cocktails & Desserts', src: '/assets/aistudio/1798454194602_a19b5f07.jpg', title: 'Cocktail signature gravé Jemi’s Cuisine' },
  { id: 'g13', category: 'Cocktails & Desserts', src: '/assets/aistudio/1798454179403_6db9428e.jpg', title: 'Cocktail versé à la noix de coco' },
  { id: 'g14', category: 'Cocktails & Desserts', src: '/assets/aistudio/1798454222603_ea9e6644.jpg', title: 'Cocktail floral rouge & vert' },
  { id: 'g15', category: 'Cocktails & Desserts', src: '/assets/aistudio/1798454166074_5a26e8d8.jpg', title: 'Tartelette dessert dressée sur bois' },
  { id: 'g20', category: 'Cartes & Menus', src: '/assets/aistudio/1798454093937_a9a82546.jpg', title: 'Collection Cocktails Signature de Noël (25 $)' },
];

const CATEGORIES = ['Tout', 'Ambiance & Lounge', 'Cuisine & Sushis', 'Cocktails & Desserts', 'Cartes & Menus'];

export function GalleryView({ restaurant }: { restaurant: RestaurantConfig }) {
  const { lang, t } = useLanguage();
  const [filter, setFilter] = useState('Tout');
  const [lightbox, setLightbox] = useState<(typeof GALLERY_ITEMS)[number] | null>(null);
  const accent = restaurant.accentColor || '#F59B0A';

  const catLabel = (cat: string) => {
    if (lang !== 'en') return cat;
    if (cat === 'Tout') return 'All';
    if (cat === 'Ambiance & Lounge') return 'Ambiance & Lounge';
    if (cat === 'Cuisine & Sushis') return 'Cuisine & Sushi';
    if (cat === 'Cocktails & Desserts') return 'Cocktails & Desserts';
    if (cat === 'Cartes & Menus') return 'Cards & Menus';
    return cat;
  };

  const visible = useMemo(
    () => (filter === 'Tout' ? GALLERY_ITEMS : GALLERY_ITEMS.filter((i) => i.category === filter)),
    [filter]
  );

  return (
    <PublicShell restaurant={restaurant}>
      <section className="max-w-6xl mx-auto px-5 sm:px-8 py-16 sm:py-24 space-y-12">
        <div className="space-y-4 border-b border-white/[0.09] pb-9">
          <StrokeRevealHeading
            as="h1"
            immediate
            eyebrow={t.gallery.eyebrow}
            accentColor={accent}
            lines={[t.gallery.title]}
            className="text-4xl sm:text-5xl lg:text-[3.5rem] leading-[1.06]"
          />
          <p className="text-sm sm:text-base text-[#ABA295] max-w-2xl leading-relaxed">
            {t.gallery.subtitle} {restaurant.name}.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Catégories de la galerie"
          className="flex items-center gap-6 overflow-x-auto border-b border-white/[0.09]"
        >
          {CATEGORIES.map((cat) => {
            const active = filter === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(cat)}
                className={`relative pb-3.5 text-[11px] uppercase tracking-[0.18em] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'text-[#F4EFE6] font-medium'
                    : 'text-[#8E877B] hover:text-[#D8CFC2]'
                }`}
              >
                {catLabel(cat)}
                {active && (
                  <motion.span
                    layoutId="gallery-cat-underline"
                    transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
                    className="absolute bottom-0 left-0 right-0 h-[1.5px]"
                    style={{ backgroundColor: accent }}
                  />
                )}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {visible.map((img, idx) => (
            <motion.button
              key={img.id}
              type="button"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: Math.min(idx * 0.03, 0.22), ease: EDITORIAL_EASE }}
              onClick={() => setLightbox(img)}
              className="group text-left bg-[#151412] border border-white/[0.09] hover:border-white/[0.24] overflow-hidden cursor-pointer transition-colors"
            >
              <div className="aspect-[4/3] overflow-hidden bg-[#1A1816]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={img.src}
                  alt={img.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-[1.06] transition-transform duration-700 ease-out"
                />
              </div>
              <div className="p-4.5 space-y-1.5">
                <div className="text-[10px] uppercase tracking-[0.18em]" style={{ color: accent }}>
                  {catLabel(img.category)}
                </div>
                <div className="font-display text-base text-[#F4EFE6] leading-snug">{img.title}</div>
              </div>
            </motion.button>
          ))}
        </div>
      </section>

      <AnimatePresence>
        {lightbox && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightbox(null)}
            className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-4xl w-full bg-[#141311] border border-white/[0.12] overflow-hidden"
            >
              <button
                type="button"
                aria-label={t.gallery.closeImage}
                onClick={() => setLightbox(null)}
                className="absolute top-3.5 right-3.5 z-10 h-10 w-10 bg-[#0E0D0C]/85 border border-white/25 hover:border-white/60 flex items-center justify-center text-[#F4EFE6] cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={lightbox.src}
                alt={lightbox.title}
                referrerPolicy="no-referrer"
                className="w-full max-h-[75vh] object-contain bg-black"
              />
              <div className="px-6 py-4 flex items-center justify-between gap-4 border-t border-white/[0.09]">
                <span className="font-display text-lg text-[#F4EFE6]">{lightbox.title}</span>
                <span className="text-[11px] uppercase tracking-[0.18em]" style={{ color: accent }}>
                  {catLabel(lightbox.category)}
                </span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </PublicShell>
  );
}

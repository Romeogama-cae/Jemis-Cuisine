'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Info,
  MapPin,
  MessageSquare,
  Phone,
  QrCode,
  Search,
  Send,
  ShoppingBag,
  Star,
  Truck,
  Users,
  X,
} from 'lucide-react';
import type {
  DiningTable,
  ExperiencePost,
  MenuItem,
  PublicCustomerReview,
  RestaurantConfig,
} from '@/lib/types';
import { formatMoneyOrPending } from '@/lib/types';
import { PublicShell } from '@/components/PublicShell';
import { useLanguage } from '@/components/LanguageContext';
import {
  EDITORIAL_EASE,
  EditorialReveal,
  MistRevealBand,
  ParallaxPlate,
  StrokeRevealHeading,
} from '@/components/MotionPrimitives';
import { ReservationModal } from '@/components/ReservationModal';

interface LandingShowcaseProps {
  restaurant: RestaurantConfig;
  featuredItems: MenuItem[];
  firstTable: DiningTable | null;
  tables: DiningTable[];
  experiences: ExperiencePost[];
  approvedReviews: PublicCustomerReview[];
}

const HERO_SLIDES = [
  {
    src: '/assets/aistudio/1798454160802_9d925d86.jpg',
    alt: 'Chef Teppanyaki en démonstration enflammée chez Jemi’s Cuisine',
    caption: 'Spectacle Teppanyaki · 3 services par jour',
    captionEn: 'Teppanyaki Show · 3 daily seatings',
  },
  {
    src: '/assets/aistudio/Screenshot_20261228-113725_3503adf6.jpg',
    alt: 'Salle intérieure et arches illuminées de Jemi’s Cuisine à Gombe',
    caption: 'Salle lounge · Galerie La Fontaine, Gombe',
    captionEn: 'Lounge Dining · Galerie La Fontaine, Gombe',
  },
  {
    src: '/assets/aistudio/1798454151831_b8d84703.jpg',
    alt: 'Grand plateau de sushis et sashimi sur glace de Jemi’s Cuisine',
    caption: 'Sushis, sashimi & cuisine japonaise',
    captionEn: 'Sushi, sashimi & Japanese cuisine',
  },
  {
    src: '/assets/aistudio/1798454179403_6db9428e.jpg',
    alt: 'Cocktail signature versé depuis une noix de coco au bar de Jemi’s Cuisine',
    caption: 'Cocktails signature & bar lounge',
    captionEn: 'Signature cocktails & lounge bar',
  },
  {
    src: '/assets/aistudio/1798454136438_2c70bd83.jpg',
    alt: 'Assortiment de makis et sushis en baquet japonais sur glace',
    caption: 'Assortiments & présentations de la maison',
    captionEn: 'House platters & chef presentations',
  },
];

const TIME_SLOTS = [
  { value: '', label: 'Tous les horaires' },
  { value: '13:00', label: '1er service · 13h00–14h30' },
  { value: '19:00', label: '2e service · 19h00–20h30' },
  { value: '21:30', label: '3e service · 21h30–23h00' },
  { value: '15:30', label: 'Après-midi · 15h30' },
  { value: '17:30', label: 'Apéritif · 17h30' },
];

const GALLERY_PREVIEW = [
  { src: '/assets/aistudio/1798454235424_96fe88be.jpg', alt: 'Dim sums vapeur en panier bambou' },
  { src: '/assets/aistudio/1798454194602_a19b5f07.jpg', alt: 'Cocktail signature au zeste d’orange gravé Jemi’s Cuisine' },
  { src: '/assets/aistudio/1798454170696_1c386217.jpg', alt: 'Tentacule de poulpe grillé sur salade fraîche' },
  { src: '/assets/aistudio/1798454166074_5a26e8d8.jpg', alt: 'Tartelette dessert dressée sur bois et pierre' },
];

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function LandingShowcase({
  restaurant,
  featuredItems,
  tables,
  experiences,
  approvedReviews,
}: LandingShowcaseProps) {
  const { lang, t } = useLanguage();
  const [activeTab, setActiveTab] = useState<'reservations' | 'experiences'>('reservations');
  const [slideIndex, setSlideIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  // État de la barre rapide de réservation
  const [quickGuests, setQuickGuests] = useState(2);
  const [quickDate, setQuickDate] = useState<string>(() => getTodayIso());
  const [quickTime, setQuickTime] = useState('');
  const [infoOpen, setInfoOpen] = useState(false);

  const [reservationOpen, setReservationOpen] = useState(false);
  const [activeExperience, setActiveExperience] = useState<ExperiencePost | null>(null);

  // État des commentaires clients (soumis pour validation par la direction)
  const [reviewRating, setReviewRating] = useState(5);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [reviewAnonymous, setReviewAnonymous] = useState(false);
  const [reviewAuthor, setReviewAuthor] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewSuccess, setReviewSuccess] = useState<string | null>(null);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [liveReviews, setLiveReviews] = useState<PublicCustomerReview[]>(approvedReviews);

  useEffect(() => {
    let active = true;
    const refreshReviews = () => {
      fetch('/api/reviews', { cache: 'no-store' })
        .then((res) => (res.ok ? res.json() : null))
        .then((json: { reviews?: PublicCustomerReview[] } | null) => {
          if (active && json && Array.isArray(json.reviews)) {
            setLiveReviews(json.reviews);
          }
        })
        .catch(() => {});
    };

    const es = new EventSource('/api/events');
    es.onmessage = (evt) => {
      try {
        const payload = JSON.parse(evt.data) as { type?: string };
        if (payload.type === 'reviews_updated') {
          refreshReviews();
        }
      } catch {
        // Ping ignoré
      }
    };

    const onVisible = () => {
      if (document.visibilityState === 'visible') refreshReviews();
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      active = false;
      es.close();
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  const accent = restaurant.accentColor || '#F59B0A';

  const nextSlide = useCallback(() => {
    setSlideIndex((prev) => (prev + 1) % HERO_SLIDES.length);
  }, []);

  const prevSlide = useCallback(() => {
    setSlideIndex((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
  }, []);

  useEffect(() => {
    const syncHash = () => {
      if (window.location.hash === '#experiences') {
        setActiveTab('experiences');
      }
    };
    const raf = window.requestAnimationFrame(syncHash);
    window.addEventListener('hashchange', syncHash);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('hashchange', syncHash);
    };
  }, []);

  useEffect(() => {
    if (isPaused) return;
    const timer = window.setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [isPaused]);

  const alternatingDishes = useMemo(() => {
    const withImage = featuredItems.filter((item) => item.imageUrl);
    return withImage.slice(0, 3);
  }, [featuredItems]);

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewError(null);
    setReviewSuccess(null);

    if (!reviewAnonymous && reviewAuthor.trim().length < 2) {
      setReviewError(
        lang === 'en'
          ? 'Please enter your name or check "Post anonymously".'
          : 'Veuillez indiquer votre nom ou cocher « Rester anonyme ».'
      );
      return;
    }
    if (reviewComment.trim().length < 5) {
      setReviewError(
        lang === 'en'
          ? 'Please write a review of at least 5 characters.'
          : 'Veuillez rédiger un commentaire d’au moins 5 caractères.'
      );
      return;
    }

    setReviewSubmitting(true);
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rating: reviewRating,
          comment: reviewComment.trim(),
          isAnonymous: reviewAnonymous,
          authorName: reviewAnonymous ? null : reviewAuthor.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setReviewError(json.error || t.landing.reviewErrorMsg);
        return;
      }
      setReviewComment('');
      setReviewAuthor('');
      setReviewRating(5);
      setReviewAnonymous(false);
      setReviewSuccess(t.landing.reviewSuccessMsg);
    } catch {
      setReviewError(t.landing.reviewErrorMsg);
    } finally {
      setReviewSubmitting(false);
    }
  };

  const formattedQuickDate = useMemo(() => {
    if (!quickDate) return t.landing.date;
    const [y, m, d] = quickDate.split('-').map(Number);
    if (!y || !m || !d) return quickDate;
    return new Date(y, m - 1, d).toLocaleDateString(lang === 'en' ? 'en-US' : 'fr-FR', {
      day: 'numeric',
      month: 'short',
    });
  }, [quickDate, lang, t.landing.date]);

  return (
    <PublicShell restaurant={restaurant}>
      {/* HERO DIAPORAMA (images en diapositive) */}
      <section
        aria-label={`Diaporama ${restaurant.name}`}
        className="relative w-full h-[76vh] min-h-[520px] max-h-[820px] sm:h-[82vh] overflow-hidden bg-[#111111]"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
      >
        <AnimatePresence mode="sync">
          <motion.div
            key={HERO_SLIDES[slideIndex].src}
            initial={{ opacity: 0, scale: 1.05 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.9, ease: EDITORIAL_EASE }}
            className="absolute inset-0"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={HERO_SLIDES[slideIndex].src}
              alt={HERO_SLIDES[slideIndex].alt}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </motion.div>
        </AnimatePresence>

        {/* Dégradé contrasté discret pour lisibilité */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(180deg, rgba(17,17,17,0.38) 0%, rgba(17,17,17,0.12) 45%, rgba(17,17,17,0.78) 100%)',
          }}
        />

        {/* Boutons précédent / suivant */}
        <button
          type="button"
          aria-label={t.landing.prevSlide}
          onClick={prevSlide}
          className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 z-10 h-11 w-11 rounded-full bg-[#111111]/60 border border-white/25 backdrop-blur-sm text-[#F5F2EC] hover:border-white/60 flex items-center justify-center transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <button
          type="button"
          aria-label={t.landing.nextSlide}
          onClick={nextSlide}
          className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 z-10 h-11 w-11 rounded-full bg-[#111111]/60 border border-white/25 backdrop-blur-sm text-[#F5F2EC] hover:border-white/60 flex items-center justify-center transition-colors cursor-pointer"
        >
          <ChevronRight className="w-5 h-5" />
        </button>

        {/* Légende discrète + indicateurs de diapositive */}
        <div className="absolute inset-x-0 bottom-0 z-10 max-w-6xl mx-auto px-4 sm:px-6 pb-5 sm:pb-7 flex items-end justify-between gap-4">
          <p className="text-xs sm:text-sm tracking-[0.06em] text-[#EFEAE2] drop-shadow-sm">
            {lang === 'en' ? HERO_SLIDES[slideIndex].captionEn : HERO_SLIDES[slideIndex].caption}
          </p>
          <div
            className="flex items-center gap-2 shrink-0"
            role="tablist"
            aria-label={lang === 'en' ? 'Choose a slide' : 'Choisir une diapositive'}
          >
            {HERO_SLIDES.map((slide, idx) => (
              <button
                key={slide.src}
                type="button"
                role="tab"
                aria-selected={idx === slideIndex}
                aria-label={`${lang === 'en' ? 'Slide' : 'Diapositive'} ${idx + 1} : ${lang === 'en' ? slide.captionEn : slide.caption}`}
                onClick={() => setSlideIndex(idx)}
                className="h-6 flex items-center cursor-pointer group"
              >
                <span
                  className="block h-[2px] transition-all duration-300"
                  style={{
                    width: idx === slideIndex ? 28 : 14,
                    backgroundColor: idx === slideIndex ? accent : 'rgba(245,242,236,0.45)',
                  }}
                />
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* IDENTITÉ + ONGLETS ALIGNÉS : RÉSERVATIONS | EXPÉRIENCES */}
      <section id="experiences" className="bg-[#111111] border-b border-white/10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-8 sm:pt-10">
          {/* En-tête identité du restaurant (logo centré) */}
          <div className="flex flex-col items-center text-center space-y-4 pb-8 sm:pb-10">
            {restaurant.logoUrl ? (
              <div className="flex justify-center">
                <h1 className="sr-only">{restaurant.name}</h1>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={restaurant.logoUrl}
                  alt={`Logo officiel ${restaurant.name}`}
                  referrerPolicy="no-referrer"
                  className="h-28 sm:h-36 w-auto object-contain"
                />
              </div>
            ) : (
              <h1 className="font-display font-medium text-3xl sm:text-5xl text-[#F5F2EC] tracking-tight">
                {restaurant.name}
              </h1>
            )}
            <div className="flex flex-col items-center gap-2">
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${restaurant.name}, ${restaurant.address}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-start justify-center gap-2 text-sm sm:text-base text-[#C9C2B6] hover:text-[#F5F2EC] hover:underline underline-offset-4 max-w-2xl leading-relaxed transition-colors"
              >
                <MapPin className="w-4 h-4 shrink-0 mt-1" style={{ color: accent }} />
                <span>{restaurant.address}</span>
              </a>
              <a
                href={`tel:${restaurant.phone.replace(/\s+/g, '')}`}
                className="inline-flex items-center gap-2 text-sm text-[#EFEAE2] hover:text-[#F5F2EC] font-mono-tabular whitespace-nowrap shrink-0"
              >
                <Phone className="w-3.5 h-3.5" style={{ color: accent }} />
                {restaurant.phone}
              </a>
            </div>
          </div>

          {/* Barre d'onglets horizontaux alignés : RÉSERVATIONS | EXPÉRIENCES */}
          <div
            role="tablist"
            aria-label="Réservations et Expériences"
            className="grid grid-cols-2 border-b border-white/15"
          >
            <button
              type="button"
              role="tab"
              id="tab-reservations"
              aria-selected={activeTab === 'reservations'}
              aria-controls="panel-reservations"
              onClick={() => setActiveTab('reservations')}
              className={`relative min-h-[52px] px-3 text-xs sm:text-sm font-medium uppercase tracking-[0.2em] transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'reservations'
                  ? 'text-[#F5F2EC]'
                  : 'text-[#8E877B] hover:text-[#C9C2B6]'
              }`}
            >
              {t.landing.tabReservations}
              {activeTab === 'reservations' && (
                <motion.span
                  layoutId="main-section-tab"
                  transition={{ duration: 0.25, ease: EDITORIAL_EASE }}
                  className="absolute bottom-[-1px] left-0 right-0 h-[2px]"
                  style={{ backgroundColor: accent }}
                />
              )}
            </button>

            <button
              type="button"
              role="tab"
              id="tab-experiences"
              aria-selected={activeTab === 'experiences'}
              aria-controls="panel-experiences"
              onClick={() => setActiveTab('experiences')}
              className={`relative min-h-[52px] px-3 text-xs sm:text-sm font-medium uppercase tracking-[0.2em] transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'experiences'
                  ? 'text-[#F5F2EC]'
                  : 'text-[#8E877B] hover:text-[#C9C2B6]'
              }`}
            >
              {t.landing.tabExperiences}
              {activeTab === 'experiences' && (
                <motion.span
                  layoutId="main-section-tab"
                  transition={{ duration: 0.25, ease: EDITORIAL_EASE }}
                  className="absolute bottom-[-1px] left-0 right-0 h-[2px]"
                  style={{ backgroundColor: accent }}
                />
              )}
            </button>
          </div>

          {/* Contenu dynamique de l'onglet actif */}
          <div className="py-8 sm:py-12">
            <AnimatePresence mode="wait">
              {activeTab === 'reservations' ? (
                <motion.div
                  key="panel-reservations"
                  id="panel-reservations"
                  role="tabpanel"
                  aria-labelledby="tab-reservations"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
                  className="space-y-8"
                >
                  {/* Barre de recherche / sélection rapide façon modèle de référence */}
                  <div className="max-w-2xl mx-auto">
                    <div className="flex flex-col sm:flex-row sm:items-center bg-[#1A1917] border border-white/15 rounded-2xl sm:rounded-full shadow-lg overflow-hidden divide-y sm:divide-y-0 sm:divide-x divide-white/12">
                      {/* Bouton recherche / ouvrir réservation */}
                      <div className="flex items-center px-4 sm:px-5 py-2.5 sm:py-0 gap-2.5 sm:flex-none">
                        <Search className="w-4 h-4 shrink-0" style={{ color: accent }} />
                        <label htmlFor="quick-guests" className="sr-only">
                          Nombre de personnes
                        </label>
                        <Users className="w-4 h-4 text-[#A8A095] shrink-0" />
                        <select
                          id="quick-guests"
                          value={quickGuests}
                          onChange={(e) => setQuickGuests(Number(e.target.value))}
                          className="min-h-[44px] bg-transparent text-sm text-[#F5F2EC] font-mono-tabular focus:outline-none cursor-pointer pr-1"
                        >
                          {[1, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 30].map((n) => (
                            <option key={n} value={n} className="bg-[#1A1917] text-[#F5F2EC]">
                              {n} {lang === 'en' ? 'guests' : 'pers.'}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Sélecteur de date */}
                      <div className="relative flex-1 flex items-center justify-center px-4 py-1.5 sm:py-0">
                        <label htmlFor="quick-date" className="sr-only">
                          Date de réservation
                        </label>
                        <Calendar className="w-4 h-4 text-[#A8A095] shrink-0 mr-2" />
                        <span className="text-sm text-[#F5F2EC] font-medium whitespace-nowrap pointer-events-none">
                          {formattedQuickDate}
                        </span>
                        <input
                          id="quick-date"
                          type="date"
                          min={getTodayIso()}
                          value={quickDate}
                          onChange={(e) => setQuickDate(e.target.value)}
                          aria-label="Choisir une date"
                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        />
                      </div>

                      {/* Sélecteur horaire */}
                      <div className="flex-1 flex items-center justify-center px-4 py-1.5 sm:py-0">
                        <label htmlFor="quick-time" className="sr-only">
                          Horaire souhaité
                        </label>
                        <select
                          id="quick-time"
                          value={quickTime}
                          onChange={(e) => setQuickTime(e.target.value)}
                          className="min-h-[44px] bg-transparent text-sm text-[#F5F2EC] font-medium text-center focus:outline-none cursor-pointer"
                        >
                          {TIME_SLOTS.map((slot) => (
                            <option key={slot.value || 'all'} value={slot.value} className="bg-[#1A1917] text-[#F5F2EC]">
                              {slot.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Action principale */}
                      <button
                        type="button"
                        onClick={() => setReservationOpen(true)}
                        className="min-h-[50px] px-6 text-xs uppercase tracking-[0.18em] font-semibold text-[#111111] whitespace-nowrap shrink-0 cursor-pointer transition-opacity hover:opacity-90"
                        style={{ backgroundColor: accent }}
                      >
                        {t.landing.reserveBtn}
                      </button>
                    </div>
                  </div>

                  {/* Message d'accueil + bouton informations horaires */}
                  <div className="text-center space-y-4">
                    <p className="text-base sm:text-lg text-[#EFEAE2]">
                      {t.landing.welcome}
                    </p>
                    <button
                      type="button"
                      onClick={() => setInfoOpen((v) => !v)}
                      className="inline-flex items-center gap-2 min-h-[42px] px-5 bg-[#1A1917] border border-white/14 hover:border-white/35 text-xs sm:text-sm text-[#EFEAE2] transition-colors cursor-pointer"
                    >
                      <span>{t.landing.hoursInfoBtn}</span>
                      <Info className="w-4 h-4 shrink-0" style={{ color: accent }} />
                    </button>

                    <AnimatePresence>
                      {infoOpen && (
                        <motion.div
                          initial={{ opacity: 0, y: -6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6 }}
                          transition={{ duration: 0.2, ease: EDITORIAL_EASE }}
                          className="max-w-xl mx-auto text-left bg-[#151514] border border-white/12 p-5 text-xs sm:text-sm text-[#C9C2B6] space-y-2.5 leading-relaxed"
                        >
                          <div className="flex items-start gap-2.5">
                            <Clock className="w-4 h-4 shrink-0 mt-0.5" style={{ color: accent }} />
                            <div className="space-y-1">
                              <div>
                                <strong className="text-[#F5F2EC]">{t.landing.teppanyakiLabel}</strong>{' '}
                                {t.landing.teppanyakiHours}
                              </div>
                              <div>
                                <strong className="text-[#F5F2EC]">{t.landing.publishedHoursLabel}</strong>{' '}
                                {t.landing.publishedHoursValue}
                              </div>
                            </div>
                          </div>
                          <p>{t.landing.bookingNote}</p>
                          <div className="pt-1 flex flex-wrap gap-4 text-xs uppercase tracking-[0.14em]">
                            <Link href="/reservation" style={{ color: accent }} className="hover:underline">
                              {t.landing.fullBookingPage}
                            </Link>
                            <Link href="/contact" className="text-[#EFEAE2] hover:underline">
                              {t.landing.contactUs}
                            </Link>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Quatre accès rapides épurés : Réserver / Sur place / À emporter / Livraison */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-white/12 border border-white/12">
                    <div className="bg-[#141413] p-6 sm:p-7 flex flex-col justify-between gap-6">
                      <div className="space-y-3">
                        <Calendar className="w-5 h-5" style={{ color: accent }} />
                        <h2 className="font-display text-2xl text-[#F5F2EC]">{t.landing.bookTable}</h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => setReservationOpen(true)}
                        className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] font-medium cursor-pointer self-start hover:text-[#F5F2EC]"
                        style={{ color: accent }}
                      >
                        {t.landing.reserveNow} <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="bg-[#141413] p-6 sm:p-7 flex flex-col justify-between gap-6">
                      <div className="space-y-3">
                        <QrCode className="w-5 h-5" style={{ color: accent }} />
                        <h2 className="font-display text-2xl text-[#F5F2EC]">{t.order.dineIn}</h2>
                      </div>
                      <Link
                        href="/client?mode=sur_place"
                        className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] font-medium self-start hover:text-[#F5F2EC]"
                        style={{ color: accent }}
                      >
                        {t.landing.orderOnline} <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>

                    <div className="bg-[#141413] p-6 sm:p-7 flex flex-col justify-between gap-6">
                      <div className="space-y-3">
                        <ShoppingBag className="w-5 h-5" style={{ color: accent }} />
                        <h2 className="font-display text-2xl text-[#F5F2EC]">{t.order.takeaway}</h2>
                      </div>
                      <Link
                        href="/client?mode=a_emporter"
                        className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] font-medium self-start hover:text-[#F5F2EC]"
                        style={{ color: accent }}
                      >
                        {t.landing.orderOnline} <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>

                    <div className="bg-[#141413] p-6 sm:p-7 flex flex-col justify-between gap-6">
                      <div className="space-y-3">
                        <Truck className="w-5 h-5" style={{ color: accent }} />
                        <h2 className="font-display text-2xl text-[#F5F2EC]">{t.order.delivery}</h2>
                      </div>
                      <Link
                        href="/client?mode=livraison"
                        className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] font-medium self-start hover:text-[#F5F2EC]"
                        style={{ color: accent }}
                      >
                        {t.landing.orderOnline} <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="panel-experiences"
                  id="panel-experiences"
                  role="tabpanel"
                  aria-labelledby="tab-experiences"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
                  className="space-y-8"
                >
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                    <div className="space-y-1.5">
                      <h2 className="font-display text-2xl sm:text-3xl text-[#F5F2EC]">
                        {t.landing.newsTitle}
                      </h2>
                      <p className="text-sm text-[#A8A095]">
                        {t.landing.newsSubtitle} {restaurant.name}.
                      </p>
                    </div>
                    <Link
                      href="/evenements"
                      className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-[#EFEAE2] hover:text-white whitespace-nowrap shrink-0"
                    >
                      {t.landing.requestEvent} <ArrowRight className="w-3.5 h-3.5" style={{ color: accent }} />
                    </Link>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {experiences.map((post) => (
                      <article
                        key={post.id}
                        className="group h-full flex flex-col bg-[#151514] border border-white/12 hover:border-white/35 transition-colors overflow-hidden"
                      >
                        <div className="aspect-[16/10] w-full bg-[#1C1B19] overflow-hidden">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={post.imageUrl}
                            alt={post.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover group-hover:scale-[1.05] transition-transform duration-500 ease-out"
                          />
                        </div>
                        <div className="p-6 flex-1 flex flex-col justify-between gap-5">
                          <div className="space-y-2.5">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] uppercase tracking-[0.16em]">
                              <span style={{ color: accent }}>{post.category}</span>
                              <span className="text-white/25">·</span>
                              <span className="text-[#8E877B]">{post.scheduleLabel}</span>
                            </div>
                            <h3 className="font-display font-medium text-2xl text-[#F5F2EC] leading-snug">
                              {post.title}
                            </h3>
                            <p className="text-sm text-[#B5AEA2] leading-relaxed line-clamp-3">
                              {post.summary}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setActiveExperience(post)}
                            className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] font-medium pt-3 border-t border-white/10 group-hover:gap-3 transition-all cursor-pointer self-start"
                            style={{ color: accent }}
                          >
                            {t.landing.readNews} <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </section>

      {/* Sélection des spécialités */}
      <section className="bg-[#111111] py-20 sm:py-28">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-20">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <StrokeRevealHeading
              as="h2"
              eyebrow={t.landing.signatureEyebrow}
              accentColor={accent}
              lines={[t.landing.signatureTitle]}
              className="text-3xl sm:text-5xl leading-[1.1]"
            />
            <EditorialReveal delay={0.1}>
              <p className="text-sm text-[#A8A095] leading-relaxed">
                {t.landing.signatureSubtitle}
              </p>
            </EditorialReveal>
          </div>

          <div className="space-y-20 sm:space-y-24">
            {alternatingDishes.map((dish, idx) => {
              const isReversed = idx % 2 === 1;
              return (
                <div
                  key={dish.id}
                  className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center"
                >
                  <div
                    className={`lg:col-span-6 ${
                      isReversed ? 'lg:order-2' : 'lg:order-1'
                    }`}
                  >
                    <ParallaxPlate
                      src={dish.imageUrl || '/assets/aistudio/1798454151831_b8d84703.jpg'}
                      alt={dish.name}
                      direction={isReversed ? 'right' : 'left'}
                    />
                  </div>
                  <EditorialReveal
                    delay={0.08}
                    className={`lg:col-span-6 space-y-5 ${
                      isReversed
                        ? 'lg:order-1 lg:text-right lg:flex lg:flex-col lg:items-end'
                        : 'lg:order-2'
                    }`}
                  >
                    <p
                      className="text-xs uppercase tracking-[0.2em] font-mono-tabular"
                      style={{ color: accent }}
                    >
                      {formatMoneyOrPending(dish.priceMinor, restaurant.currency)}
                    </p>
                    <h3 className="font-display font-medium text-3xl sm:text-4xl text-[#F5F2EC] leading-tight">
                      {dish.name}
                    </h3>
                    <p className="text-sm sm:text-base text-[#B5AEA2] leading-relaxed max-w-md">
                      {dish.description}
                    </p>
                    <div className="pt-2">
                      <Link
                        href="/menu"
                        className="btn-editorial min-h-[44px] px-7 inline-flex items-center justify-center text-xs uppercase tracking-[0.18em] font-medium whitespace-nowrap"
                      >
                        <span>{t.landing.exploreMenu}</span>
                      </Link>
                    </div>
                  </EditorialReveal>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Ambiance restaurant-lounge avec ouverture brumeuse parallaxe */}
      <MistRevealBand
        imageSrc="/assets/aistudio/Screenshot_20261228-113725_3503adf6.jpg"
        imageAlt={`Salle intérieure et arches illuminées chez ${restaurant.name}`}
        title={restaurant.name}
        subtitle={t.landing.mistSubtitle}
      />

      {/* Aperçu galerie + Réputation factuelle (zéro faux témoignage) */}
      <section className="bg-[#111111] border-b border-white/10 py-20 sm:py-24">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-14">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <StrokeRevealHeading
              as="h2"
              eyebrow={t.landing.galleryEyebrow}
              accentColor={accent}
              lines={[t.landing.galleryTitle]}
              className="text-3xl sm:text-4xl leading-[1.1]"
            />
            <Link
              href="/galerie"
              className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-[#C9C2B6] hover:text-[#F5F2EC] whitespace-nowrap"
            >
              {t.landing.openGallery} <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {GALLERY_PREVIEW.map((img, i) => (
              <EditorialReveal key={img.src} delay={i * 0.05}>
                <Link
                  href="/galerie"
                  className="group block aspect-[4/3] overflow-hidden border border-white/10"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={img.src}
                    alt={img.alt}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-[1.06] transition-transform duration-500"
                  />
                </Link>
              </EditorialReveal>
            ))}
          </div>

          {/* Note Google factuelle mentionnée au cahier des charges (aucun faux avis inventé) */}
          <EditorialReveal>
            <div className="bg-[#151514] border border-white/12 p-7 sm:p-10 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
              <div className="md:col-span-5 space-y-2">
                <div className="flex items-center gap-1.5" style={{ color: accent }}>
                  <Star className="w-4 h-4 fill-current" />
                  <Star className="w-4 h-4 fill-current" />
                  <Star className="w-4 h-4 fill-current" />
                  <Star className="w-4 h-4 fill-current" />
                  <Star className="w-4 h-4 fill-current opacity-60" />
                </div>
                <div className="font-display text-3xl sm:text-4xl text-[#F5F2EC]">
                  4,6 / 5
                </div>
                <p className="text-xs text-[#A8A095]">
                  {t.landing.googleRatingNote}
                </p>
              </div>
              <div className="md:col-span-7 space-y-3 border-t md:border-t-0 md:border-l border-white/10 pt-5 md:pt-0 md:pl-8">
                <p className="text-xs uppercase tracking-[0.18em] text-[#C9C2B6]">
                  {t.landing.appreciatedPoints}
                </p>
                <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-[#F5F2EC]">
                  <span>{t.landing.pointFood}</span>
                  <span>{t.landing.pointWelcome}</span>
                  <span>{t.landing.pointService}</span>
                  <span>{t.landing.pointDecor}</span>
                </div>
              </div>
            </div>
          </EditorialReveal>
        </div>
      </section>

      {/* Commentaires & avis clients (modérés par le patron) */}
      <section id="commentaires" className="bg-[#151514] border-b border-white/10 py-20 sm:py-24">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-12">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <StrokeRevealHeading
              as="h2"
              eyebrow={t.landing.reviewsEyebrow}
              accentColor={accent}
              lines={[t.landing.reviewsTitle]}
              className="text-3xl sm:text-4xl leading-[1.1]"
            />
            <p className="text-xs sm:text-sm text-[#A8A095] max-w-sm sm:text-right">
              {t.landing.reviewsIntro}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            {/* Liste des commentaires validés */}
            <div className="lg:col-span-7 space-y-4">
              {liveReviews.length === 0 ? (
                <div className="bg-[#111111] border border-white/12 p-8 sm:p-10 text-center space-y-3">
                  <MessageSquare className="w-6 h-6 mx-auto opacity-80" style={{ color: accent }} />
                  <h3 className="font-display text-2xl text-[#F5F2EC]">
                    {t.landing.noReviewsTitle}
                  </h3>
                  <p className="text-sm text-[#A8A095] max-w-md mx-auto">
                    {t.landing.noReviews}
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {liveReviews.map((review) => (
                    <EditorialReveal key={review.id}>
                      <article className="bg-[#111111] border border-white/12 p-6 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-1" aria-label={`Note ${review.rating} sur 5`}>
                            {[1, 2, 3, 4, 5].map((starValue) => (
                              <Star
                                key={starValue}
                                className="w-4 h-4"
                                style={{
                                  color: starValue <= review.rating ? accent : '#46423C',
                                  fill: starValue <= review.rating ? accent : 'transparent',
                                }}
                              />
                            ))}
                          </div>
                          <time className="text-xs font-mono-tabular text-[#8E877B]">
                            {new Date(review.createdAt).toLocaleDateString(
                              lang === 'en' ? 'en-US' : 'fr-FR',
                              {
                                day: '2-digit',
                                month: 'long',
                                year: 'numeric',
                              }
                            )}
                          </time>
                        </div>
                        <p className="text-sm sm:text-base text-[#EFEAE2] leading-relaxed whitespace-pre-line break-words">
                          {review.comment}
                        </p>
                        <div className="pt-2 border-t border-white/10 text-xs uppercase tracking-[0.14em] text-[#A8A095]">
                          {review.isAnonymous ? t.landing.anonymousGuest : review.authorName}
                        </div>
                      </article>
                    </EditorialReveal>
                  ))}
                </div>
              )}
            </div>

            {/* Formulaire d'envoi d'un commentaire */}
            <div className="lg:col-span-5 bg-[#111111] border border-white/15 p-6 sm:p-8 space-y-6">
              <div className="space-y-1.5">
                <h3 className="font-display text-2xl text-[#F5F2EC]">
                  {t.landing.leaveReview}
                </h3>
                <p className="text-xs text-[#A8A095]">
                  {t.landing.leaveReviewSub}
                </p>
              </div>

              <form onSubmit={handleSubmitReview} className="space-y-5">
                <div className="space-y-2">
                  <span className="block text-xs uppercase tracking-[0.16em] text-[#C9C2B6]">
                    {t.landing.yourRating}
                  </span>
                  <div className="flex items-center gap-1.5" role="group" aria-label={t.landing.yourRating}>
                    {[1, 2, 3, 4, 5].map((value) => {
                      const active = value <= (hoverRating ?? reviewRating);
                      return (
                        <button
                          key={value}
                          type="button"
                          onClick={() => setReviewRating(value)}
                          onMouseEnter={() => setHoverRating(value)}
                          onMouseLeave={() => setHoverRating(null)}
                          aria-label={`${value} / 5`}
                          aria-pressed={value === reviewRating}
                          className="h-10 w-10 border border-white/15 bg-[#151514] flex items-center justify-center transition-colors hover:border-white/40 cursor-pointer"
                        >
                          <Star
                            className="w-5 h-5"
                            style={{
                              color: active ? accent : '#59534B',
                              fill: active ? accent : 'transparent',
                            }}
                          />
                        </button>
                      );
                    })}
                    <span className="ml-2 text-xs font-mono-tabular text-[#A8A095]">
                      {reviewRating} / 5
                    </span>
                  </div>
                </div>

                <label className="flex items-center gap-3 cursor-pointer select-none border border-white/12 bg-[#151514] px-4 py-3">
                  <input
                    type="checkbox"
                    checked={reviewAnonymous}
                    onChange={(e) => setReviewAnonymous(e.target.checked)}
                    className="h-4 w-4 accent-[#F59B0A] cursor-pointer"
                  />
                  <span className="text-sm text-[#EFEAE2]">{t.landing.stayAnonymous}</span>
                </label>

                {!reviewAnonymous && (
                  <div className="space-y-1.5">
                    <label
                      htmlFor="review-author"
                      className="block text-xs uppercase tracking-[0.16em] text-[#C9C2B6]"
                    >
                      {t.landing.yourName}
                    </label>
                    <input
                      id="review-author"
                      type="text"
                      required={!reviewAnonymous}
                      maxLength={80}
                      value={reviewAuthor}
                      onChange={(e) => setReviewAuthor(e.target.value)}
                      placeholder={t.landing.yourNamePlaceholder}
                      className="w-full min-h-[44px] px-3.5 bg-[#151514] border border-white/15 text-sm text-[#F5F2EC] placeholder:text-[#6E685F] focus:outline-none focus:border-white/45"
                    />
                  </div>
                )}

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="review-comment"
                      className="block text-xs uppercase tracking-[0.16em] text-[#C9C2B6]"
                    >
                      {t.landing.yourComment}
                    </label>
                    <span className="text-[11px] font-mono-tabular text-[#8E877B]">
                      {reviewComment.length}/600
                    </span>
                  </div>
                  <textarea
                    id="review-comment"
                    required
                    minLength={5}
                    maxLength={600}
                    rows={4}
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder={t.landing.yourCommentPlaceholder}
                    className="w-full p-3.5 bg-[#151514] border border-white/15 text-sm text-[#F5F2EC] placeholder:text-[#6E685F] focus:outline-none focus:border-white/45 resize-y"
                  />
                </div>

                {reviewError && (
                  <div
                    role="alert"
                    className="bg-[#331819] border border-[#991B1B] px-3.5 py-2.5 text-xs text-[#FECACA]"
                  >
                    {reviewError}
                  </div>
                )}

                {reviewSuccess && (
                  <div
                    role="status"
                    className="bg-[#182920] border border-[#2F7D57] px-3.5 py-3 text-xs text-[#BBF7D0] flex items-start gap-2.5"
                  >
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{reviewSuccess}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={reviewSubmitting}
                  className="w-full min-h-[46px] px-6 text-xs uppercase tracking-[0.18em] font-semibold text-[#111111] inline-flex items-center justify-center gap-2 transition-opacity hover:opacity-90 disabled:opacity-60 cursor-pointer"
                  style={{ backgroundColor: accent }}
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{reviewSubmitting ? t.landing.sendingReview : t.landing.sendReview}</span>
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>

      <ReservationModal
        open={reservationOpen}
        onClose={() => setReservationOpen(false)}
        restaurantName={restaurant.name}
        restaurantPhone={restaurant.phone}
        accentColor={accent}
        tables={tables}
        initialDate={quickDate}
        initialTime={quickTime || '19:30'}
        initialPartySize={quickGuests}
      />

      <AnimatePresence>
        {activeExperience && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4"
            onClick={() => setActiveExperience(null)}
          >
            <motion.article
              role="dialog"
              aria-modal="true"
              aria-label={activeExperience.title}
              initial={{ opacity: 0, y: 24, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 18, scale: 0.98 }}
              transition={{ duration: 0.3, ease: EDITORIAL_EASE }}
              onClick={(e) => e.stopPropagation()}
              className="w-full sm:max-w-xl bg-[#141413] border border-white/15 overflow-hidden max-h-[92vh] flex flex-col"
            >
              <div className="relative aspect-[16/9] w-full bg-[#1C1B19] shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={activeExperience.imageUrl}
                  alt={activeExperience.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  aria-label="Fermer l’actualité"
                  onClick={() => setActiveExperience(null)}
                  className="absolute top-4 right-4 h-10 w-10 bg-[#111111]/80 border border-white/25 flex items-center justify-center text-[#F5F2EC] hover:border-white/60 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-6 sm:p-8 space-y-4 overflow-y-auto">
                <div className="flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-[0.18em]">
                  <span style={{ color: accent }}>{activeExperience.category}</span>
                  <span className="text-white/25">·</span>
                  <span className="text-[#9E9689]">{activeExperience.scheduleLabel}</span>
                </div>
                <h2 className="font-display font-medium text-2xl sm:text-3xl text-[#F5F2EC] leading-tight">
                  {activeExperience.title}
                </h2>
                <p className="text-sm text-[#C9C2B6] leading-relaxed">
                  {activeExperience.body}
                </p>
                <div className="pt-4 border-t border-white/10 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveExperience(null);
                      setReservationOpen(true);
                    }}
                    className="btn-editorial min-h-[44px] px-6 text-xs uppercase tracking-[0.16em] font-medium cursor-pointer"
                  >
                    <span>{t.landing.bookTable}</span>
                  </button>
                  <Link
                    href="/menu"
                    className="min-h-[44px] px-5 border border-white/20 text-xs uppercase tracking-[0.16em] text-[#F5F2EC] hover:border-white/50 inline-flex items-center justify-center transition-colors"
                  >
                    {t.landing.viewAllMenu}
                  </Link>
                </div>
              </div>
            </motion.article>
          </motion.div>
        )}
      </AnimatePresence>
    </PublicShell>
  );
}

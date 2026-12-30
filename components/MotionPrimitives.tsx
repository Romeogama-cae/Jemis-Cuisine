'use client';

import React, { useRef } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';

export const EDITORIAL_EASE = [0.16, 1, 0.3, 1] as const;

interface StrokeRevealHeadingProps {
  lines: string[];
  eyebrow?: string;
  as?: 'h1' | 'h2';
  className?: string;
  immediate?: boolean;
  accentColor?: string;
}

/**
 * Révélation typographique inspirée de la vidéo :
 * chaque ligne passe d'un contour fin translucide vers un remplissage ivoire net.
 */
export function StrokeRevealHeading({
  lines,
  eyebrow,
  as = 'h2',
  className = '',
  immediate = false,
  accentColor = '#F59B0A',
}: StrokeRevealHeadingProps) {
  const Tag = as;
  const triggerProps = immediate
    ? { initial: 'hidden', animate: 'visible' }
    : {
        initial: 'hidden',
        whileInView: 'visible',
        viewport: { once: true, amount: 0.25 },
      };

  return (
    <div className="space-y-2.5">
      {eyebrow && (
        <motion.p
          {...triggerProps}
          variants={{
            hidden: { opacity: 0, y: 10 },
            visible: {
              opacity: 1,
              y: 0,
              transition: { duration: 0.55, ease: EDITORIAL_EASE },
            },
          }}
          className="text-[11px] uppercase tracking-[0.26em] font-medium"
          style={{ color: accentColor }}
        >
          {eyebrow}
        </motion.p>
      )}
      <Tag className={`font-display font-medium tracking-tight headline-balance ${className}`}>
        {lines.map((line, i) => (
          <span key={`${line}-${i}`} className="block relative overflow-hidden">
            {/* Couche contour fantôme animée */}
            <motion.span
              aria-hidden="true"
              {...triggerProps}
              variants={{
                hidden: { opacity: 0.5, y: 24 },
                visible: {
                  opacity: 0,
                  y: 0,
                  transition: {
                    delay: i * 0.14 + 0.32,
                    duration: 0.55,
                    ease: EDITORIAL_EASE,
                  },
                },
              }}
              className="block absolute inset-0 pointer-events-none select-none"
              style={{
                color: 'transparent',
                WebkitTextStroke: '1px rgba(245, 242, 236, 0.55)',
              }}
            >
              {line}
            </motion.span>
            {/* Couche remplissage ivoire solide */}
            <motion.span
              {...triggerProps}
              variants={{
                hidden: { opacity: 0, y: 28 },
                visible: {
                  opacity: 1,
                  y: 0,
                  transition: {
                    delay: i * 0.14 + 0.18,
                    duration: 0.8,
                    ease: EDITORIAL_EASE,
                  },
                },
              }}
              className="block text-[#F5F2EC]"
            >
              {line}
            </motion.span>
          </span>
        ))}
      </Tag>
    </div>
  );
}

interface MistRevealBandProps {
  imageSrc: string;
  imageAlt: string;
  title: string;
  subtitle?: string;
}

/**
 * Bandeau plein écran avec ouverture brumeuse / parallaxe liée au défilement.
 */
export function MistRevealBand({
  imageSrc,
  imageAlt,
  title,
  subtitle,
}: MistRevealBandProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });

  const leftMistX = useTransform(scrollYProgress, [0.05, 0.55], ['0%', '-72%']);
  const rightMistX = useTransform(scrollYProgress, [0.05, 0.55], ['0%', '72%']);
  const mistOpacity = useTransform(scrollYProgress, [0.08, 0.42, 0.65], [0.95, 0.55, 0.08]);
  const imgScale = useTransform(scrollYProgress, [0, 0.6], [1.14, 1.0]);
  const titleOpacity = useTransform(scrollYProgress, [0.22, 0.48], [0, 1]);
  const titleY = useTransform(scrollYProgress, [0.22, 0.5], [26, 0]);

  return (
    <section
      ref={ref}
      className="relative w-full h-[54vh] min-h-[380px] max-h-[560px] overflow-hidden bg-[#121110]"
    >
      <motion.div
        style={{ scale: imgScale }}
        className="absolute inset-0 will-change-transform"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageSrc}
          alt={imageAlt}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#121110] via-[#121110]/35 to-[#121110]/75" />
      </motion.div>

      {/* Nappes de brume atmosphérique gauche/droite qui s'écartent au scroll */}
      <motion.div
        aria-hidden="true"
        style={{ x: leftMistX, opacity: mistOpacity }}
        className="pointer-events-none absolute -inset-y-12 -left-16 w-[65%] will-change-transform"
      >
        <div
          className="w-full h-full rounded-full blur-3xl"
          style={{
            background:
              'radial-gradient(ellipse at 55% 55%, rgba(235,232,226,0.72) 0%, rgba(180,175,165,0.34) 42%, rgba(17,17,17,0) 76%)',
          }}
        />
      </motion.div>
      <motion.div
        aria-hidden="true"
        style={{ x: rightMistX, opacity: mistOpacity }}
        className="pointer-events-none absolute -inset-y-12 -right-16 w-[65%] will-change-transform"
      >
        <div
          className="w-full h-full rounded-full blur-3xl"
          style={{
            background:
              'radial-gradient(ellipse at 45% 48%, rgba(235,232,226,0.68) 0%, rgba(170,165,155,0.3) 44%, rgba(17,17,17,0) 78%)',
          }}
        />
      </motion.div>

      <motion.div
        style={{ opacity: titleOpacity, y: titleY }}
        className="relative z-10 h-full flex flex-col items-center justify-center text-center px-6 will-change-transform"
      >
        <h2 className="font-display font-medium text-4xl sm:text-5xl md:text-6xl text-[#F5F2EC] tracking-tight drop-shadow-lg">
          {title}
        </h2>
        {subtitle && (
          <p className="mt-3 text-sm sm:text-base text-[#E5DFD3] max-w-md drop-shadow">
            {subtitle}
          </p>
        )}
      </motion.div>
    </section>
  );
}

interface ParallaxPlateProps {
  src: string;
  alt: string;
  direction?: 'left' | 'right';
}

/**
 * Assiette circulaire flottante avec légère rotation et parallaxe au défilement.
 */
export function ParallaxPlate({
  src,
  alt,
  direction = 'left',
}: ParallaxPlateProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });

  const y = useTransform(scrollYProgress, [0, 1], [34, -34]);
  const rotate = useTransform(
    scrollYProgress,
    [0, 1],
    direction === 'left' ? [-10, 8] : [10, -8]
  );

  return (
    <div ref={ref} className="relative flex items-center justify-center">
      {/* Halo discret d'épices/lumière derrière l'assiette */}
      <div
        aria-hidden="true"
        className="absolute w-72 h-72 sm:w-80 sm:h-80 rounded-full blur-2xl opacity-35"
        style={{
          background:
            'radial-gradient(circle, rgba(245,242,236,0.18) 0%, rgba(245,155,10,0.08) 45%, rgba(17,17,17,0) 72%)',
        }}
      />
      <motion.div
        style={{ y, rotate }}
        className="relative w-60 h-60 sm:w-72 sm:h-72 lg:w-80 lg:h-80 rounded-full overflow-hidden border border-white/15 shadow-[0_30px_70px_-15px_rgba(0,0,0,0.85)] will-change-transform"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
      </motion.div>
    </div>
  );
}

export function EditorialReveal({
  children,
  delay = 0,
  className = '',
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.16 }}
      transition={{ duration: 0.7, delay, ease: EDITORIAL_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

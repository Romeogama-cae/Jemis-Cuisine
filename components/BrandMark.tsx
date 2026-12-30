'use client';

import React, { useState } from 'react';
import type { RestaurantConfig } from '@/lib/types';

interface BrandMarkProps {
  restaurant: Pick<RestaurantConfig, 'name' | 'logoUrl' | 'accentColor'>;
  size?: 'sm' | 'md';
  inverted?: boolean;
}

export function BrandMark({ restaurant, size = 'md' }: BrandMarkProps) {
  const [imgError, setImgError] = useState(false);
  const initials = restaurant.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');

  const dim = size === 'sm' ? 'h-12 w-auto text-[11px]' : 'h-16 w-auto text-xs';
  const fallbackDim = size === 'sm' ? 'h-10 w-10 text-[11px]' : 'h-12 w-12 text-xs';

  if (restaurant.logoUrl && !imgError) {
    return (
      <span className="inline-flex items-center whitespace-nowrap shrink-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={restaurant.logoUrl}
          alt={restaurant.name}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className={`${dim} object-contain shrink-0`}
        />
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-3 whitespace-nowrap shrink-0">
      <span
        className={`${fallbackDim} rounded-full font-display font-bold flex items-center justify-center shrink-0 text-[#111111]`}
        style={{ backgroundColor: restaurant.accentColor || '#F59B0A' }}
        aria-hidden="true"
      >
        {initials || 'JC'}
      </span>
      <span
        className={`font-display font-semibold tracking-tight text-[#F8F1E4] ${
          size === 'sm' ? 'text-base' : 'text-lg'
        }`}
      >
        {restaurant.name}
      </span>
    </span>
  );
}

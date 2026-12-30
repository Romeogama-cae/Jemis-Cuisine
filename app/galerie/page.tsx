import React from 'react';
import { getPublicRestaurantPayload } from '@/lib/server/store';
import { GalleryView } from '@/components/GalleryView';

export const dynamic = 'force-dynamic';

export default function GaleriePage() {
  const { restaurant } = getPublicRestaurantPayload();
  return <GalleryView restaurant={restaurant} />;
}

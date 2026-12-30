import React from 'react';
import { getApprovedReviews, getPublicRestaurantPayload } from '@/lib/server/store';
import { LandingShowcase } from '@/components/LandingShowcase';

export const dynamic = 'force-dynamic';

const SINGLE_PLATE_ITEM_IDS = [
  'item-poulpe-grille',
  'item-poulet-grille',
  'item-bao-maison',
];

const EXCLUDED_PLATE_IDS = new Set([
  'item-teppan-menu-complet',
  'item-t08-teppan-principaux',
  'item-t09-riz-hibachi',
  'item-t10-udon-teppan',
  'item-t12-glace-tempura',
  'item-t13-fruits-saison',
  'item-sushi-plateau',
  'item-sushi-baquet',
  'item-dimsum-vapeur',
]);

export default function HomePage() {
  const { restaurant, menuItems, tables, experiences } = getPublicRestaurantPayload();
  const approvedReviews = getApprovedReviews();

  const preferredSinglePlates = SINGLE_PLATE_ITEM_IDS.map((id) =>
    menuItems.find((item) => item.id === id && item.imageUrl && item.isAvailable)
  ).filter((item): item is (typeof menuItems)[number] => Boolean(item));

  const preferredIds = new Set(preferredSinglePlates.map((item) => item.id));
  const fallbackSinglePlates = menuItems.filter(
    (item) =>
      item.imageUrl &&
      item.isAvailable &&
      !preferredIds.has(item.id) &&
      !EXCLUDED_PLATE_IDS.has(item.id) &&
      !item.categoryId.includes('cocktail') &&
      !item.categoryId.includes('boisson')
  );

  const featured = [...preferredSinglePlates, ...fallbackSinglePlates].slice(0, 3);

  return (
    <LandingShowcase
      restaurant={restaurant}
      featuredItems={featured}
      firstTable={tables[0] || null}
      tables={tables}
      experiences={experiences || []}
      approvedReviews={approvedReviews}
    />
  );
}

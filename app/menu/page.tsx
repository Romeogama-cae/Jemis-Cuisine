import React from 'react';
import { getPublicRestaurantPayload } from '@/lib/server/store';
import { MenuCatalogView } from '@/components/MenuCatalogView';

export const dynamic = 'force-dynamic';

export default function MenuPage() {
  const { restaurant, categories, menuItems } = getPublicRestaurantPayload();
  return (
    <MenuCatalogView
      restaurant={restaurant}
      categories={categories}
      menuItems={menuItems}
    />
  );
}

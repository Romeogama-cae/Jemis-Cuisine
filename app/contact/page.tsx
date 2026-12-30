import React from 'react';
import { getPublicRestaurantPayload } from '@/lib/server/store';
import { PublicShell } from '@/components/PublicShell';
import { ContactView } from '@/components/ContactView';

export const dynamic = 'force-dynamic';

export default function ContactPage() {
  const { restaurant } = getPublicRestaurantPayload();

  return (
    <PublicShell restaurant={restaurant}>
      <ContactView restaurant={restaurant} />
    </PublicShell>
  );
}

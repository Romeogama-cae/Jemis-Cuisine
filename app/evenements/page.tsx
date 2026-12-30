import React from 'react';
import { getPublicRestaurantPayload } from '@/lib/server/store';
import { PublicShell } from '@/components/PublicShell';
import { EventsView } from '@/components/EventsView';

export const dynamic = 'force-dynamic';

export default function EvenementsPage() {
  const { restaurant } = getPublicRestaurantPayload();

  return (
    <PublicShell restaurant={restaurant}>
      <EventsView restaurant={restaurant} />
    </PublicShell>
  );
}

import React from 'react';
import { getPublicRestaurantPayload } from '@/lib/server/store';
import { PublicShell } from '@/components/PublicShell';
import { HistoireView } from '@/components/HistoireView';

export const dynamic = 'force-dynamic';

export default function HistoirePage() {
  const { restaurant } = getPublicRestaurantPayload();

  return (
    <PublicShell restaurant={restaurant}>
      <HistoireView restaurant={restaurant} />
    </PublicShell>
  );
}

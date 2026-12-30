import React from 'react';
import { getPublicRestaurantPayload } from '@/lib/server/store';
import { PublicShell } from '@/components/PublicShell';
import { ReservationPageView } from '@/components/ReservationPageView';

export const dynamic = 'force-dynamic';

export default function ReservationPage() {
  const { restaurant, tables } = getPublicRestaurantPayload();

  return (
    <PublicShell restaurant={restaurant}>
      <ReservationPageView restaurant={restaurant} tables={tables} />
    </PublicShell>
  );
}

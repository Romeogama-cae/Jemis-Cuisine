import React from 'react';
import { ClientOrderView } from '@/components/ClientOrderView';
import type { FulfillmentType } from '@/lib/types';

export const dynamic = 'force-dynamic';

function parseMode(raw?: string): FulfillmentType | undefined {
  if (raw === 'sur_place' || raw === 'a_emporter' || raw === 'livraison') {
    return raw;
  }
  return undefined;
}

export default async function ClientPage({
  searchParams,
}: {
  searchParams: Promise<{ table?: string; mode?: string }>;
}) {
  const params = await searchParams;
  return (
    <ClientOrderView
      initialTableCode={params.table}
      initialFulfillment={parseMode(params.mode)}
    />
  );
}

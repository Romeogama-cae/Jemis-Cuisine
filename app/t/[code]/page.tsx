import React from 'react';
import { ClientOrderView } from '@/components/ClientOrderView';

export const dynamic = 'force-dynamic';

export default async function TableQrPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  return <ClientOrderView initialTableCode={code} />;
}

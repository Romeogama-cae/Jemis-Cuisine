import React from 'react';
import { StaffPortal } from '@/components/StaffPortal';
import type { StaffRole } from '@/lib/types';

export const dynamic = 'force-dynamic';

const VALID_ROLES: StaffRole[] = ['serveur', 'cuisine', 'caisse', 'livreur', 'gerant'];

export default async function StaffPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>;
}) {
  const params = await searchParams;
  const candidate = params.role as StaffRole | undefined;
  const initialView = candidate && VALID_ROLES.includes(candidate) ? candidate : undefined;
  return <StaffPortal initialView={initialView} />;
}

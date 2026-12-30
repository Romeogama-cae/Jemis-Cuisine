import React from 'react';
import { StaffPortal } from '@/components/StaffPortal';

export const dynamic = 'force-dynamic';

export default function ServeurPage() {
  return <StaffPortal lockedRole="serveur" />;
}

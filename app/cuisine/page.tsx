import React from 'react';
import { StaffPortal } from '@/components/StaffPortal';

export const dynamic = 'force-dynamic';

export default function CuisinePage() {
  return <StaffPortal lockedRole="cuisine" />;
}

'use client';

import React, { useEffect } from 'react';

export function BrandThemeSync({ accentColor }: { accentColor: string }) {
  useEffect(() => {
    const safeHex = /^#[0-9a-fA-F]{6}$/.test(accentColor) ? accentColor : '#F59B0A';
    document.documentElement.style.setProperty('--brand-accent', safeHex);
    document.documentElement.style.setProperty('--brand-accent-soft', `${safeHex}22`);
  }, [accentColor]);

  return null;
}

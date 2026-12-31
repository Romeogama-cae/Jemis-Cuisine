export function resolveClientOrigin(explicitOrigin?: string | null): string {
  if (explicitOrigin && /^https?:\/\//i.test(explicitOrigin)) {
    return explicitOrigin.replace(/\/$/, '');
  }
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin.replace(/\/$/, '');
  }
  return '';
}

export function buildReceiptVerifyUrl(code: string, explicitOrigin?: string | null): string {
  const origin = resolveClientOrigin(explicitOrigin);
  const path = `/recu/${encodeURIComponent(code.trim())}`;
  return origin ? `${origin}${path}` : path;
}

export function buildVoucherVerifyUrl(code: string, explicitOrigin?: string | null): string {
  const origin = resolveClientOrigin(explicitOrigin);
  const path = `/bon/${encodeURIComponent(code.trim())}`;
  return origin ? `${origin}${path}` : path;
}

'use client';

import React, { useSyncExternalStore } from 'react';
import { WifiOff, RefreshCw } from 'lucide-react';

interface ConnectionBannerProps {
  sseConnected: boolean;
  onRetry?: () => void;
  dark?: boolean;
}

function subscribeOnlineStatus(callback: () => void): () => void {
  window.addEventListener('online', callback);
  window.addEventListener('offline', callback);
  return () => {
    window.removeEventListener('online', callback);
    window.removeEventListener('offline', callback);
  };
}

function getOnlineSnapshot(): boolean {
  return navigator.onLine;
}

function getServerOnlineSnapshot(): boolean {
  return true;
}

export function ConnectionBanner({ sseConnected, onRetry, dark = false }: ConnectionBannerProps) {
  const online = useSyncExternalStore(
    subscribeOnlineStatus,
    getOnlineSnapshot,
    getServerOnlineSnapshot
  );

  if (online && sseConnected) return null;

  return (
    <div
      role="alert"
      className={`no-print w-full px-4 py-2.5 text-sm font-medium flex flex-wrap items-center justify-between gap-3 border-b ${
        dark
          ? 'bg-[#3D1618] text-[#FEE2E2] border-[#7F1D1D]'
          : 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]'
      }`}
    >
      <div className="flex items-center gap-2">
        <WifiOff className="w-4 h-4 shrink-0" />
        <span>
          {!online
            ? 'Connexion internet perdue. Vos actions sont protégées contre les doublons jusqu’au retour du réseau.'
            : 'Synchronisation temps réel interrompue. Tentative de reconnexion en cours…'}
        </span>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            dark
              ? 'bg-[#7F1D1D] text-white hover:bg-[#991B1B]'
              : 'bg-[#991B1B] text-white hover:bg-[#7F1D1D]'
          }`}
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Réessayer
        </button>
      )}
    </div>
  );
}

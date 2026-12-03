'use client';

import React from 'react';
import { WifiOff, RefreshCw, CheckCircle2, AlertTriangle } from 'lucide-react';
import { useNetworkStatus } from '@/lib/hooks/useNetworkStatus';

interface NetworkStatusBannerProps {
  onManualSync?: () => void;
}

export function NetworkStatusBanner({ onManualSync }: NetworkStatusBannerProps) {
  const { isOnline, pendingCount, isSyncing } = useNetworkStatus();

  // Ne rien afficher si tout est en ligne et 0 élément en attente
  if (isOnline && pendingCount === 0 && !isSyncing) {
    return null;
  }

  return (
    <aside
      aria-label="État de la connexion et synchronisation"
      className="sticky top-0 z-50 w-full px-4 py-2.5 transition-all duration-300 backdrop-blur-md border-b shadow-lg"
      style={{
        backgroundColor: !isOnline
          ? 'rgba(24, 24, 27, 0.95)'
          : isSyncing
          ? 'rgba(15, 23, 42, 0.95)'
          : 'rgba(6, 78, 59, 0.95)',
        borderColor: !isOnline
          ? '#f59e0b'
          : isSyncing
          ? '#d946ef'
          : '#10b981',
      }}
    >
      <div className="max-w-5xl mx-auto flex items-center justify-between gap-3 text-xs md:text-sm">
        {/* Statut Hors-ligne */}
        {!isOnline ? (
          <div className="flex items-center gap-2 text-amber-400 font-medium">
            <div className="p-1.5 rounded-full bg-amber-500/20 animate-pulse">
              <WifiOff className="w-4 h-4 text-amber-400" />
            </div>
            <div>
              <span className="font-semibold tracking-wide">MODE SOUS-SOL (HORS-LIGNE)</span>
              <p className="text-[11px] text-amber-300/80 hidden sm:block">
                Vos enregistrements et photos sont sécurisés localement.
              </p>
            </div>
          </div>
        ) : isSyncing ? (
          /* Statut Synchronisation en cours */
          <div className="flex items-center gap-2 text-fuchsia-300 font-medium">
            <RefreshCw className="w-4 h-4 text-fuchsia-400 animate-spin" />
            <span>Synchronisation des données chantiers en cours...</span>
          </div>
        ) : (
          /* Statut Reconnecté avec éléments en attente */
          <div className="flex items-center gap-2 text-emerald-400 font-medium">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>Réseau rétabli — Prêt à synchroniser</span>
          </div>
        )}

        {/* Compteur & Action */}
        <div className="flex items-center gap-2">
          {pendingCount > 0 && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-zinc-900 border border-zinc-700 text-zinc-200">
              <AlertTriangle className="w-3 h-3 text-amber-400" />
              {pendingCount} en attente
            </span>
          )}

          {isOnline && pendingCount > 0 && onManualSync && !isSyncing && (
            <button
              onClick={onManualSync}
              className="px-3 py-1 rounded-lg text-xs font-semibold bg-gradient-to-r from-fuchsia-600 to-violet-600 text-white hover:from-fuchsia-500 hover:to-violet-500 shadow-sm transition-transform active:scale-95 cursor-pointer"
            >
              Synchroniser
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
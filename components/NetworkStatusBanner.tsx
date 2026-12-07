// components/NetworkStatusBanner.tsx
'use client';

import React from 'react';
import Link from 'next/link';
import { WifiOff, RefreshCw, CheckCircle2, AlertTriangle, ArrowRight, HardDrive } from 'lucide-react';
import { useNetworkStatus } from '@/lib/hooks/useNetworkStatus';

interface NetworkStatusBannerProps {
  onManualSync?: () => void;
}

export function NetworkStatusBanner({ onManualSync }: NetworkStatusBannerProps) {
  const { isOnline, pendingCount, isSyncing } = useNetworkStatus();

  // Ne rien afficher si connecté et 0 élément en attente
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
      <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3 text-xs md:text-sm">
        {/* Statut Hors-ligne */}
        {!isOnline ? (
          <div className="flex items-center gap-2 text-amber-400 font-medium">
            <div className="p-1.5 rounded-full bg-amber-500/20 animate-pulse">
              <WifiOff className="w-4 h-4 text-amber-400" />
            </div>
            <div>
              <span className="font-semibold tracking-wide">MODE SOUS-SOL (HORS-LIGNE)</span>
              <p className="text-[11px] text-amber-300/80 hidden sm:block">
                Consultation locale active • Vos nouvelles captures sont sauvegardées sur l&apos;appareil.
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
          /* Statut Reconnecté */
          <div className="flex items-center gap-2 text-emerald-400 font-medium">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>Réseau rétabli — Prêt à synchroniser</span>
          </div>
        )}

        {/* Actions & Raccourcis */}
        <div className="flex items-center gap-2">
          {!isOnline && (
            <Link
              href="/offline"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold text-xs shadow-md transition active:scale-95"
            >
              <HardDrive className="w-3.5 h-3.5" />
              <span>Ouvrir l&apos;espace hors-ligne</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}

          {pendingCount > 0 && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-zinc-900 border border-zinc-700 text-zinc-200">
              <AlertTriangle className="w-3 h-3 text-amber-400" />
              {pendingCount} capture{pendingCount > 1 ? 's' : ''} en attente
            </span>
          )}

          {isOnline && pendingCount > 0 && onManualSync && !isSyncing && (
            <button
              onClick={onManualSync}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-gradient-to-r from-fuchsia-600 to-violet-600 text-white hover:from-fuchsia-500 hover:to-violet-500 shadow-sm transition-transform active:scale-95 cursor-pointer"
            >
              Synchroniser
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
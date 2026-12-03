'use client';

import React, { useEffect, useCallback } from 'react';
import { NetworkStatusBanner } from '@/components/NetworkStatusBanner';
import { syncManager } from '@/lib/sync-manager';
import { useNetworkStatus } from '@/lib/hooks/useNetworkStatus';

export function OfflineSyncWrapper() {
  const { isOnline, pendingCount, isSyncing, setIsSyncing, refreshPendingCount } = useNetworkStatus();

  // Déclenchement de la synchronisation
  const triggerSync = useCallback(async () => {
    if (!navigator.onLine || isSyncing) return;
    
    setIsSyncing(true);
    try {
      await syncManager.syncAll();
    } catch (err) {
      console.error('Erreur pendant la synchro:', err);
    } finally {
      setIsSyncing(false);
      refreshPendingCount();
    }
  }, [isSyncing, setIsSyncing, refreshPendingCount]);

  // Écouteur : dès que le réseau revient et qu'on a des items en attente, on lance la synchro auto
  useEffect(() => {
    const handleOnline = () => {
      // Petit délai de 1.5s pour laisser le réseau se stabiliser
      setTimeout(() => {
        triggerSync();
      }, 1500);
    };

    window.addEventListener('online', handleOnline);

    // Écouter la fin de synchro pour actualiser les compteurs
    const handleSyncCompleted = () => {
      refreshPendingCount();
    };
    window.addEventListener('blixxor:sync-completed', handleSyncCompleted);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('blixxor:sync-completed', handleSyncCompleted);
    };
  }, [triggerSync, refreshPendingCount]);

  return <NetworkStatusBanner onManualSync={triggerSync} />;
}
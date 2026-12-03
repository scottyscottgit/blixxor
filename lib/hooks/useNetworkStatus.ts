'use client';

import { useState, useEffect, useCallback } from 'react';
import { getPendingItemsCount } from '@/lib/offline-db';

export function useNetworkStatus() {
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [pendingCount, setPendingCount] = useState<number>(0);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  const refreshPendingCount = useCallback(async () => {
    try {
      const count = await getPendingItemsCount();
      setPendingCount(count);
    } catch (err) {
      console.error('Erreur lecture IndexedDB:', err);
    }
  }, []);

  useEffect(() => {
    // État initial
    if (typeof window !== 'undefined') {
      setIsOnline(navigator.onLine);
    }

    refreshPendingCount();

    const handleOnline = () => {
      setIsOnline(true);
      refreshPendingCount();
    };

    const handleOffline = () => {
      setIsOnline(false);
      refreshPendingCount();
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Polling doux toutes les 5s pour mettre à jour le compteur IndexedDB
    const interval = setInterval(refreshPendingCount, 5000);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      clearInterval(interval);
    };
  }, [refreshPendingCount]);

  return {
    isOnline,
    pendingCount,
    isSyncing,
    setIsSyncing,
    refreshPendingCount,
  };
}
// components/OfflineCacheHydrator.tsx
'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { saveProjectsListToCache, saveProjectDetailToCache } from '@/lib/offlineCache';

export default function OfflineCacheHydrator() {
  const [syncedCount, setSyncedCount] = useState<number | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const hydrate = async () => {
      if (!navigator.onLine) return;

      try {
        console.log('[OfflineCache] Téléchargement des chantiers pour le mode sous-sol...');
        const res = await fetch('/api/offline-bundle', {
          method: 'GET',
          headers: { 'Cache-Control': 'no-cache' },
        });

        if (!res.ok) {
          console.warn('[OfflineCache] Erreur réponse API:', res.status);
          return;
        }

        const data = await res.json();

        if (Array.isArray(data.projects)) {
          await saveProjectsListToCache(data.projects);
        }

        if (Array.isArray(data.bundles)) {
          for (const bundle of data.bundles) {
            await saveProjectDetailToCache(bundle);
          }
        }

        const count = data.projects?.length || 0;
        setSyncedCount(count);
        console.log(`✅ [OfflineCache] SUCCÈS : ${count} chantiers sauvegardés dans le stockage local !`);
        window.dispatchEvent(new CustomEvent('blixxor:offline-cache-ready', { detail: { count } }));
      } catch (err) {
        console.warn('[OfflineCache] Échec de synchronisation:', err);
      }
    };

    // Hydratation immédiate dès le chargement
    hydrate();

    const handleOnline = () => {
      hydrate();
    };

    window.addEventListener('online', handleOnline);

    return () => {
      window.removeEventListener('online', handleOnline);
    };
  }, []);

  return (
    <>
      {/* Précharge silencieusement tout le code JS de la page hors-ligne en tâche de fond */}
      <Link href="/offline" prefetch={true} className="hidden" aria-hidden="true" tabIndex={-1}>
        _
      </Link>
    </>
  );
}
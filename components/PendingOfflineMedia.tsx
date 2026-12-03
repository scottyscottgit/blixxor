'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Mic, Image as ImageIcon, Clock, AlertCircle } from 'lucide-react';
import { getAllOfflineItems, OfflineItem } from '@/lib/offline-db';

interface PendingOfflineMediaProps {
  projectId: string;
}

export function PendingOfflineMedia({ projectId }: PendingOfflineMediaProps) {
  const [items, setItems] = useState<OfflineItem[]>([]);

  const loadPendingItems = useCallback(async () => {
    try {
      const all = await getAllOfflineItems();
      const filtered = all.filter(
        (i) => i.projectId === projectId && (i.syncStatus === 'pending' || i.syncStatus === 'failed' || i.syncStatus === 'syncing')
      );
      setItems(filtered);
    } catch (err) {
      console.error('Erreur lecture IndexedDB pending items:', err);
    }
  }, [projectId]);

  useEffect(() => {
    loadPendingItems();

    const handleSync = () => loadPendingItems();
    window.addEventListener('blixxor:sync-completed', handleSync);
    
    // Intervalle doux pour rafraîchir si un upload local vient d'avoir lieu
    const timer = setInterval(loadPendingItems, 3000);

    return () => {
      window.removeEventListener('blixxor:sync-completed', handleSync);
      clearInterval(timer);
    };
  }, [loadPendingItems]);

  if (items.length === 0) return null;

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 text-xs font-semibold text-amber-400 uppercase tracking-wider">
        <Clock className="w-3.5 h-3.5 animate-pulse" />
        <span>Captures locales non synchronisées ({items.length})</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {items.map((item) => {
          const isAudio = item.type === 'audio_recording';
          return (
            <div
              key={item.id}
              className="p-3.5 rounded-2xl bg-zinc-900/80 border border-amber-500/30 flex items-center justify-between gap-3 shadow-md"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
                  {isAudio ? <Mic className="w-5 h-5" /> : <ImageIcon className="w-5 h-5" />}
                </div>
                <div className="text-left">
                  <p className="text-xs font-bold text-zinc-100">
                    {isAudio ? 'Note vocale (locale)' : 'Photo chantier (locale)'}
                  </p>
                  <p className="text-[11px] text-zinc-400 flex items-center gap-1">
                    {item.syncStatus === 'syncing' ? (
                      <span className="text-fuchsia-400 font-medium">Synchronisation en cours...</span>
                    ) : item.syncStatus === 'failed' ? (
                      <span className="text-red-400 font-medium flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" /> Échec — en attente de reconnexion
                      </span>
                    ) : (
                      <span className="text-amber-400/90 font-medium">Stocké hors-ligne</span>
                    )}
                  </p>
                </div>
              </div>

              <span className="text-[10px] px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-300 border border-amber-500/20 font-mono">
                {new Date(item.createdAt).toLocaleTimeString('fr-FR', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
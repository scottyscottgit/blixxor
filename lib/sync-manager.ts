'use client';

import { 
  getAllOfflineItems,
  updateOfflineItemStatus, 
  removeOfflineItem, 
  type OfflineItem 
} from '@/lib/offline-db';
import { createBrowserClient } from '@supabase/ssr';
import { saveMediaWithAutoTranscription } from '@/app/capture/actions';

type SyncCallback = (status: {
  isSyncing: boolean;
  total: number;
  completed: number;
  currentItem?: OfflineItem;
  error?: string;
}) => void;

function getSupabaseBrowser() {
  const supabaseUrl =
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    "https://keyrrgnzseroyowxfrjql.supabase.co";
  const supabaseKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    "sb_publishable_4S0r3Hz8wXieNPJG7aj3nw_je-Dsbw4";
  return createBrowserClient(supabaseUrl, supabaseKey);
}

export class SyncManager {
  private isSyncing = false;
  private listeners: Set<SyncCallback> = new Set();

  public subscribe(callback: SyncCallback) {
    this.listeners.add(callback);
    return () => {
      this.listeners.delete(callback);
    };
  }

  private notify(data: Parameters<SyncCallback>[0]) {
    this.listeners.forEach((callback) => callback(data));
  }

  public async syncAll(): Promise<{ successCount: number; failedCount: number }> {
    if (this.isSyncing) {
      console.log('🔄 Blixxor Sync : déjà en cours...');
      return { successCount: 0, failedCount: 0 };
    }

    if (typeof window !== 'undefined' && !navigator.onLine) {
      console.warn('⚠️ Blixxor Sync : hors-ligne, synchro reportée.');
      return { successCount: 0, failedCount: 0 };
    }

    this.isSyncing = true;

    // On reprend pending + failed pour retry, on ignore syncing
    const allItems = await getAllOfflineItems();
    const pendingItems = allItems.filter(
      (i) => i.syncStatus === 'pending' || i.syncStatus === 'failed'
    );
    const total = pendingItems.length;

    if (total === 0) {
      this.isSyncing = false;
      this.notify({ isSyncing: false, total: 0, completed: 0 });
      return { successCount: 0, failedCount: 0 };
    }

    this.notify({ isSyncing: true, total, completed: 0 });

    let successCount = 0;
    let failedCount = 0;

    for (let i = 0; i < pendingItems.length; i++) {
      const item = pendingItems[i];

      // Phase 4 : on ne touche PAS aux brouillons projet, on les garde en local
      if (item.type === 'project_draft') {
        this.notify({ isSyncing: true, total, completed: i + 1, currentItem: item });
        continue;
      }

      try {
        await updateOfflineItemStatus(item.id, 'syncing');
        this.notify({ isSyncing: true, total, completed: i, currentItem: item });

        await this.syncMediaItem(item);

        // Succès = on supprime du coffre local
        await removeOfflineItem(item.id);
        successCount++;
      } catch (err: any) {
        console.error(`❌ Blixxor Sync : Échec ${item.id}:`, err);
        failedCount++;
        await updateOfflineItemStatus(item.id, 'failed', err?.message || 'Erreur synchro');
      }

      this.notify({ isSyncing: true, total, completed: i + 1 });
    }

    this.isSyncing = false;
    this.notify({ isSyncing: false, total, completed: total });

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('blixxor:sync-completed', {
        detail: { successCount, failedCount }
      }));
    }

    return { successCount, failedCount };
  }

  /**
   * Reproduit à l'identique ton flux capture/page.tsx :
   * 1. Upload vers bucket project-media
   * 2. Appel saveMediaWithAutoTranscription() -> Whisper + insert table media
   */
  private async syncMediaItem(item: OfflineItem) {
    const projectId = item.projectId;
    if (!projectId) throw new Error('projectId manquant pour la synchro');

    const isAudio = item.type === 'audio_recording';
    const mode = isAudio ? 'audio' : 'photo';
    const blob = isAudio ? item.data.audioBlob : item.data.photoBlob;

    if (!blob) throw new Error(`Blob manquant pour ${item.id}`);

    const metadataExt = item.data.metadata?.ext as string | undefined;
    const mimeExt = blob.type?.split('/')[1]?.split(';')[0];
    const ext = metadataExt || mimeExt || (isAudio ? 'webm' : 'jpg');
    const filePath = `${projectId}/${Date.now()}.${ext}`;

    const supabase = getSupabaseBrowser();

    // 1. Upload Storage identique à capture
    const { error: uploadError } = await supabase.storage
      .from('project-media')
      .upload(filePath, blob, {
        contentType: blob.type || (isAudio ? 'audio/webm' : 'image/jpeg'),
        upsert: true,
      });

    if (uploadError) throw uploadError;

    // 2. Transcription + insert via ta Server Action existante
    const res = await saveMediaWithAutoTranscription(projectId, mode, filePath);

    if (!res.success) {
      throw new Error(res.error || 'Erreur saveMediaWithAutoTranscription');
    }
  }
}

export const syncManager = new SyncManager();

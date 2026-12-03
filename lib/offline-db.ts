import { openDB, DBSchema, IDBPDatabase } from 'idb';

export interface OfflineItem {
  id: string; // UUID généré côté client
  type: 'project_draft' | 'audio_recording' | 'photo';
  projectId?: string;
  data: {
    title?: string;
    clientName?: string;
    clientPhone?: string;
    address?: string;
    audioBlob?: Blob;
    photoBlob?: Blob;
    notes?: string;
    metadata?: Record<string, any>;
  };
  createdAt: number;
  syncStatus: 'pending' | 'syncing' | 'failed';
  retryCount: number;
  errorMessage?: string;
}

interface BlixxorOfflineDB extends DBSchema {
  sync_queue: {
    key: string;
    value: OfflineItem;
    indexes: {
      'by-status': string;
      'by-created': number;
    };
  };
}

const DB_NAME = 'blixxor_offline_db';
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<BlixxorOfflineDB>> | null = null;

export function getOfflineDB() {
  if (!dbPromise) {
    dbPromise = openDB<BlixxorOfflineDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('sync_queue')) {
          const store = db.createObjectStore('sync_queue', { keyPath: 'id' });
          store.createIndex('by-status', 'syncStatus');
          store.createIndex('by-created', 'createdAt');
        }
      },
    });
  }
  return dbPromise;
}

// Ajouter un élément à la file d'attente hors-ligne
export async function queueOfflineItem(item: Omit<OfflineItem, 'createdAt' | 'syncStatus' | 'retryCount'>): Promise<string> {
  const db = await getOfflineDB();
  const newItem: OfflineItem = {
    ...item,
    createdAt: Date.now(),
    syncStatus: 'pending',
    retryCount: 0,
  };
  await db.put('sync_queue', newItem);
  return newItem.id;
}

// Récupérer tous les éléments en attente de synchro
export async function getPendingOfflineItems(): Promise<OfflineItem[]> {
  const db = await getOfflineDB();
  return db.getAllFromIndex('sync_queue', 'by-status', 'pending');
}

// Récupérer le nombre total d'éléments en attente
export async function getPendingItemsCount(): Promise<number> {
  const db = await getOfflineDB();
  return db.countFromIndex('sync_queue', 'by-status', 'pending');
}

// Mettre à jour le statut d'un élément (ex: 'syncing' ou 'failed')
export async function updateOfflineItemStatus(
  id: string, 
  status: 'pending' | 'syncing' | 'failed', 
  errorMessage?: string
): Promise<void> {
  const db = await getOfflineDB();
  const item = await db.get('sync_queue', id);
  if (item) {
    item.syncStatus = status;
    if (status === 'failed') {
      item.retryCount += 1;
      item.errorMessage = errorMessage;
    }
    await db.put('sync_queue', item);
  }
}

// Supprimer un élément une fois synchronisé avec succès sur Supabase / Groq
export async function removeOfflineItem(id: string): Promise<void> {
  const db = await getOfflineDB();
  await db.delete('sync_queue', id);
}

// Récupérer tous les éléments (pour inspection / debug)
export async function getAllOfflineItems(): Promise<OfflineItem[]> {
  const db = await getOfflineDB();
  return db.getAll('sync_queue');
}
// lib/offlineCache.ts
// ------------------------------------------------------------
// BLIXXOR - Moteur de cache de consultation hors-ligne (IndexedDB)
// Base dédiée : blixxor_cache_db
// ------------------------------------------------------------

const DB_NAME = "blixxor_cache_db";
const DB_VERSION = 1;
const STORE_PROJECTS_LIST = "projects_list";
const STORE_PROJECT_DETAILS = "project_details";

export interface CachedProjectBundle {
  id: string;
  project: any;
  media: any[];
  notes: any[];
  analysis: any | null;
  companySettings: any | null;
  cachedAt: string;
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !("indexedDB" in window)) {
      reject(new Error("IndexedDB non disponible"));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_PROJECTS_LIST)) {
        db.createObjectStore(STORE_PROJECTS_LIST, { keyPath: "key" });
      }
      if (!db.objectStoreNames.contains(STORE_PROJECT_DETAILS)) {
        db.createObjectStore(STORE_PROJECT_DETAILS, { keyPath: "id" });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/**
 * Sauvegarde la liste des chantiers (Dashboard) dans IndexedDB
 */
export async function saveProjectsListToCache(projects: any[]): Promise<void> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_PROJECTS_LIST, "readwrite");
    tx.objectStore(STORE_PROJECTS_LIST).put({
      key: "main_list",
      projects,
      cachedAt: new Date().toISOString(),
    });
    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.warn("[OfflineCache] Sauvegarde liste projets impossible:", err);
  }
}

/**
 * Récupère la liste des chantiers depuis IndexedDB
 */
export async function getProjectsListFromCache(): Promise<{ projects: any[]; cachedAt: string } | null> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_PROJECTS_LIST, "readonly");
    const request = tx.objectStore(STORE_PROJECTS_LIST).get("main_list");

    return new Promise((resolve, reject) => {
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error);
    });
  } catch (err) {
    console.warn("[OfflineCache] Lecture liste projets impossible:", err);
    return null;
  }
}

/**
 * Sauvegarde le dossier complet d'un chantier :
 * Projet + Médias + Notes + Analyse IA + Paramètres entreprise
 */
export async function saveProjectDetailToCache(
  bundle: Omit<CachedProjectBundle, "cachedAt">
): Promise<void> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_PROJECT_DETAILS, "readwrite");
    tx.objectStore(STORE_PROJECT_DETAILS).put({
      ...bundle,
      media: bundle.media || [],
      notes: bundle.notes || [],
      cachedAt: new Date().toISOString(),
    });
    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.warn("[OfflineCache] Sauvegarde detail projet impossible:", err);
  }
}

/**
 * Récupère le dossier complet d'un chantier depuis IndexedDB
 */
export async function getProjectDetailFromCache(projectId: string): Promise<CachedProjectBundle | null> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_PROJECT_DETAILS, "readonly");
    const request = tx.objectStore(STORE_PROJECT_DETAILS).get(projectId);

    return new Promise((resolve, reject) => {
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error);
    });
  } catch (err) {
    console.warn("[OfflineCache] Lecture detail projet impossible:", err);
    return null;
  }
}

/**
 * Récupère tous les IDs de chantiers déjà mis en cache complet
 */
export async function getCachedProjectIds(): Promise<string[]> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_PROJECT_DETAILS, "readonly");
    const request = tx.objectStore(STORE_PROJECT_DETAILS).getAllKeys();

    return new Promise((resolve, reject) => {
      request.onsuccess = () => resolve((request.result as string[]) || []);
      request.onerror = () => reject(request.error);
    });
  } catch {
    return [];
  }
}
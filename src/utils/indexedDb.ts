/**
 * Zero-dependency IndexedDB engine for EG4 Lite Movil.
 * Provides large-capacity, asynchronous offline storage with automatic
 * persistence requests for Android Chrome, iOS Safari, Windows and macOS.
 */

export const IDB_NAME = 'eg4_lite_movil_db';
export const IDB_VERSION = 2;
export const DATA_STORE = 'kv_store';
export const LICENSE_STORE = 'license_store';
export const MEDIA_STORE = 'media';

type StoreName = typeof DATA_STORE | typeof LICENSE_STORE | typeof MEDIA_STORE;

let dbPromise: Promise<IDBDatabase> | null = null;

export function isIndexedDBSupported(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined' && window.indexedDB !== null;
  } catch {
    return false;
  }
}

export function openDatabase(): Promise<IDBDatabase> {
  if (!isIndexedDBSupported()) {
    return Promise.reject(new Error('IndexedDB no está disponible en este navegador.'));
  }

  if (dbPromise) return dbPromise;

  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    try {
      const request = window.indexedDB.open(IDB_NAME, IDB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(DATA_STORE)) {
          db.createObjectStore(DATA_STORE);
        }
        if (!db.objectStoreNames.contains(LICENSE_STORE)) {
          db.createObjectStore(LICENSE_STORE);
        }
        if (!db.objectStoreNames.contains(MEDIA_STORE)) {
          db.createObjectStore(MEDIA_STORE);
        }
      };

      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => {
          db.close();
          dbPromise = null;
        };
        resolve(db);
      };

      request.onerror = () => {
        dbPromise = null;
        reject(request.error || new Error('No se pudo abrir IndexedDB.'));
      };

      request.onblocked = () => {
        dbPromise = null;
        reject(new Error('Apertura de IndexedDB bloqueada por otra pestaña.'));
      };
    } catch (err) {
      dbPromise = null;
      reject(err);
    }
  });

  return dbPromise;
}

export async function idbGet<T>(key: string, storeName: StoreName = DATA_STORE): Promise<T | undefined> {
  const db = await openDatabase();
  return new Promise<T | undefined>((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const req = store.get(key);
    req.onsuccess = () => resolve(req.result as T | undefined);
    req.onerror = () => reject(req.error);
  });
}

export async function idbSet<T>(key: string, value: T, storeName: StoreName = DATA_STORE): Promise<void> {
  const db = await openDatabase();
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    const req = store.put(value, key);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export async function idbSetMany(entries: Array<[string, any]>, storeName: StoreName = DATA_STORE): Promise<void> {
  if (entries.length === 0) return;
  const db = await openDatabase();
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    for (const [key, value] of entries) {
      store.put(value, key);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('Transacción IndexedDB abortada.'));
  });
}

export async function idbGetMany(keys: string[], storeName: StoreName = DATA_STORE): Promise<Record<string, any>> {
  const db = await openDatabase();
  return new Promise<Record<string, any>>((resolve, reject) => {
    const result: Record<string, any> = {};
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    let pending = keys.length;

    if (pending === 0) {
      resolve(result);
      return;
    }

    for (const key of keys) {
      const req = store.get(key);
      req.onsuccess = () => {
        if (req.result !== undefined) {
          result[key] = req.result;
        }
        pending -= 1;
        if (pending === 0) resolve(result);
      };
      req.onerror = () => {
        pending -= 1;
        if (pending === 0) resolve(result);
      };
    }

    tx.onerror = () => reject(tx.error);
  });
}

export async function idbDelete(key: string, storeName: StoreName = DATA_STORE): Promise<void> {
  const db = await openDatabase();
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    const req = store.delete(key);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export async function idbCount(storeName: StoreName = MEDIA_STORE): Promise<number> {
  if (!isIndexedDBSupported()) return 0;
  try {
    const db = await openDatabase();
    return new Promise<number>((resolve) => {
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const req = store.count();
      req.onsuccess = () => resolve(req.result || 0);
      req.onerror = () => resolve(0);
    });
  } catch {
    return 0;
  }
}

export const mediaSet = (key: string, dataUrl: string): Promise<void> =>
  idbSet<string>(key, dataUrl, MEDIA_STORE).catch(() => undefined);

export const mediaGet = (key: string): Promise<string | undefined> =>
  idbGet<string>(key, MEDIA_STORE).catch(() => undefined);

export const mediaDelete = (key: string): Promise<void> =>
  idbDelete(key, MEDIA_STORE).catch(() => undefined);

export const mediaCount = (): Promise<number> => idbCount(MEDIA_STORE);

export async function clearAllDatabaseStores(): Promise<void> {
  if (!isIndexedDBSupported()) return;
  const db = await openDatabase();
  const stores: StoreName[] = [DATA_STORE, MEDIA_STORE];
  await Promise.all(
    stores.map(
      (storeName) =>
        new Promise<void>((resolve, reject) => {
          if (!db.objectStoreNames.contains(storeName)) {
            resolve();
            return;
          }
          const tx = db.transaction(storeName, 'readwrite');
          const req = tx.objectStore(storeName).clear();
          req.onsuccess = () => resolve();
          req.onerror = () => reject(req.error);
        })
    )
  );
}

export interface StorageDiagnostics {
  engine: 'IndexedDB' | 'localStorage';
  persisted: boolean;
  usageBytes?: number;
  quotaBytes?: number;
}

/**
 * Requests persistent storage permission (protects IndexedDB from eviction
 * on Android Chrome when device disk space gets low) and returns usage metrics.
 */
export async function requestPersistentStorageAndInspect(): Promise<StorageDiagnostics> {
  const supported = isIndexedDBSupported();
  let persisted = false;
  let usageBytes: number | undefined;
  let quotaBytes: number | undefined;

  if (typeof navigator !== 'undefined' && navigator.storage) {
    try {
      if (typeof navigator.storage.persisted === 'function') {
        persisted = await navigator.storage.persisted();
      }
      if (!persisted && typeof navigator.storage.persist === 'function') {
        persisted = await navigator.storage.persist();
      }
    } catch {
      // Ignore if browser rejects persist silently
    }

    try {
      if (typeof navigator.storage.estimate === 'function') {
        const est = await navigator.storage.estimate();
        usageBytes = est.usage;
        quotaBytes = est.quota;
      }
    } catch {
      // Ignore quota estimation errors
    }
  }

  return {
    engine: supported ? 'IndexedDB' : 'localStorage',
    persisted,
    usageBytes,
    quotaBytes,
  };
}

// ponytail: native IndexedDB queue without wrapper libs; upgrade to Background Sync SW if multi-tab conflict grows.
const DB_NAME = "laporpak_offline_v1";
const STORE_NAME = "pending_reports";
const DB_VERSION = 1;

export interface OfflineQueuedReport {
  idempotencyKey: string;
  createdAt: string;
  payload: {
    title: string;
    description: string;
    category: string;
    lat: number;
    lng: number;
    gpsAccuracyMeters: number | null;
    photoBase64: string;
    isLowQualityOverride: boolean;
    clientNsfwScore: number;
  };
}

const memoryFallback = new Map<string, OfflineQueuedReport>();

function hasIndexedDb(): boolean {
  return typeof indexedDB !== "undefined";
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "idempotencyKey" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function enqueueOfflineReport(
  item: OfflineQueuedReport
): Promise<void> {
  if (!hasIndexedDb()) {
    memoryFallback.set(item.idempotencyKey, item);
    return;
  }
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).put(item);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export async function listOfflineReports(): Promise<OfflineQueuedReport[]> {
  if (!hasIndexedDb()) {
    return Array.from(memoryFallback.values());
  }
  const db = await openDb();
  const items = await new Promise<OfflineQueuedReport[]>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const req = tx.objectStore(STORE_NAME).getAll();
    req.onsuccess = () => resolve((req.result as OfflineQueuedReport[]) || []);
    req.onerror = () => reject(req.error);
  });
  db.close();
  return items;
}

export async function removeOfflineReport(
  idempotencyKey: string
): Promise<void> {
  if (!hasIndexedDb()) {
    memoryFallback.delete(idempotencyKey);
    return;
  }
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).delete(idempotencyKey);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

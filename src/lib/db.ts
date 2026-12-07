import type { ComparisonResult } from "./types";

/**
 * Local history, stored in IndexedDB on the user's device.
 *
 * Only comparison results (usernames and relationship status) are stored.
 * Imported files themselves are never persisted, and nothing is uploaded.
 */

const DB_NAME = "easycheck";
const DB_VERSION = 1;
const STORE = "comparisons";

export class HistoryError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "HistoryError";
  }
}

export function isHistoryAvailable(): boolean {
  return typeof indexedDB !== "undefined";
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(
        new HistoryError(
          "Local history is not available in this browser. Comparisons still work, but cannot be saved.",
        ),
      );
      return;
    }

    let request: IDBOpenDBRequest;
    try {
      request = indexedDB.open(DB_NAME, DB_VERSION);
    } catch {
      reject(new HistoryError("Local history could not be opened."));
      return;
    }

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) {
        const store = db.createObjectStore(STORE, { keyPath: "id" });
        store.createIndex("profile", "profile", { unique: false });
        store.createIndex("createdAt", "createdAt", { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(new HistoryError("Local history could not be opened."));
    request.onblocked = () =>
      reject(
        new HistoryError(
          "Local history is open in another tab. Close other EasyCheck tabs and try again.",
        ),
      );
  });
}

function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(new HistoryError("Local history could not be read."));
  });
}

function transactionDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () =>
      reject(
        new HistoryError(
          "Local history could not be saved. Your browser storage may be full.",
        ),
      );
    tx.onabort = () =>
      reject(
        new HistoryError(
          "Local history could not be saved. Your browser storage may be full.",
        ),
      );
  });
}

export async function saveComparison(result: ComparisonResult): Promise<void> {
  const db = await openDb();
  try {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(result);
    await transactionDone(tx);
  } finally {
    db.close();
  }
}

export async function listComparisons(profile?: string): Promise<ComparisonResult[]> {
  const db = await openDb();
  try {
    const tx = db.transaction(STORE, "readonly");
    const store = tx.objectStore(STORE);
    const request = profile
      ? store.index("profile").getAll(profile)
      : store.getAll();
    const rows = await requestResult(request);
    return rows.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  } finally {
    db.close();
  }
}

export async function getComparison(id: string): Promise<ComparisonResult | null> {
  const db = await openDb();
  try {
    const tx = db.transaction(STORE, "readonly");
    const row = await requestResult(tx.objectStore(STORE).get(id));
    return (row as ComparisonResult | undefined) ?? null;
  } finally {
    db.close();
  }
}

export async function deleteComparison(id: string): Promise<void> {
  const db = await openDb();
  try {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).delete(id);
    await transactionDone(tx);
  } finally {
    db.close();
  }
}

export async function clearComparisons(): Promise<void> {
  const db = await openDb();
  try {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).clear();
    await transactionDone(tx);
  } finally {
    db.close();
  }
}

/** Most recent saved comparison for a profile, excluding one id. */
export async function getPreviousComparison(
  profile: string,
  excludeId?: string,
): Promise<ComparisonResult | null> {
  const rows = await listComparisons(profile);
  return rows.find((row) => row.id !== excludeId) ?? null;
}

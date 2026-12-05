// Photos the admin uploaded, kept in IndexedDB and keyed by the photo path they stand in for.
import { useSyncExternalStore } from "react";

const DB_NAME = "pp-photos";
const STORE = "photos";
const EMPTY: Record<string, string> = {};

let urls: Record<string, string> = EMPTY;
let started = false;
// False once the browser refuses IndexedDB (some private browsing modes).
let available = true;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const fail = (error: unknown) => {
      available = false;
      emit();
      reject(error instanceof Error ? error : new Error("Could not open photo storage"));
    };
    try {
      const request = window.indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => request.result.createObjectStore(STORE);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => fail(request.error);
      request.onblocked = () => fail(request.error);
    } catch (error) {
      fail(error);
    }
  });
}

async function run<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>) {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const request = work(db.transaction(STORE, mode).objectStore(STORE));
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error ?? new Error("Photo storage failed"));
    });
  } finally {
    db.close();
  }
}

async function load() {
  try {
    const db = await open();
    const next: Record<string, string> = {};
    await new Promise<void>((resolve, reject) => {
      const cursor = db.transaction(STORE, "readonly").objectStore(STORE).openCursor();
      cursor.onsuccess = () => {
        const c = cursor.result;
        if (!c) return resolve();
        if (c.value instanceof Blob) next[String(c.key)] = URL.createObjectURL(c.value);
        c.continue();
      };
      cursor.onerror = () => reject(cursor.error ?? new Error("Photo storage failed"));
    });
    db.close();
    urls = next;
    emit();
  } catch {
    // No IndexedDB: the store shows the shipped photos only.
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!started) {
    started = true;
    void load();
  }
  return () => {
    listeners.delete(listener);
  };
}

function drop(path: string) {
  const url = urls[path];
  if (url) URL.revokeObjectURL(url);
}

export const photos = {
  isAvailable: () => available,
  async put(path: string, file: Blob) {
    await run("readwrite", (s) => s.put(file, path));
    drop(path);
    urls = { ...urls, [path]: URL.createObjectURL(file) };
    emit();
  },
  async remove(paths: string[]) {
    const mine = paths.filter((p) => urls[p]);
    if (mine.length === 0) return;
    const next = { ...urls };
    for (const path of mine) {
      try {
        await run("readwrite", (s) => s.delete(path));
      } catch {
        // Storage refused: the photo is still dropped for this visit.
      }
      drop(path);
      delete next[path];
    }
    urls = next;
    emit();
  },
  async clear() {
    try {
      await run("readwrite", (s) => s.clear());
    } catch {
      // ignore
    }
    Object.keys(urls).forEach(drop);
    urls = EMPTY;
    emit();
  },
};

/** False when this browser cannot store uploads (private browsing without IndexedDB). */
export function usePhotoStorageAvailable(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => available,
    () => true,
  );
}

export const UPLOADS_UNAVAILABLE = "Uploads aren't available in private browsing.";

/** Photo path → URL of the uploaded image, for every path the admin uploaded a photo for. */
export function useUploadedPhotos(): Record<string, string> {
  return useSyncExternalStore(
    subscribe,
    () => urls,
    () => EMPTY,
  );
}

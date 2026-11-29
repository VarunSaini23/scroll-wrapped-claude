import type { ExportData } from "../lib/types";

const DB = "scroll-wrapped";
const STORE = "data";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T | undefined> {
  try {
    const db = await open();
    return await new Promise<T>((resolve, reject) => {
      const t = db.transaction(STORE, mode);
      const req = fn(t.objectStore(STORE));
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return undefined; // private browsing may block IndexedDB
  }
}

export const cache = {
  save: (d: ExportData) => tx("readwrite", (s) => s.put(d, "export")),
  load: () => tx<ExportData>("readonly", (s) => s.get("export")),
  forget: () => tx("readwrite", (s) => s.delete("export")),
  enabled: () => {
    try {
      return localStorage.getItem("sw-cache") === "1";
    } catch {
      return false;
    }
  },
  setEnabled: (on: boolean) => {
    try {
      localStorage.setItem("sw-cache", on ? "1" : "0");
    } catch {
      /* ignore */
    }
  },
};

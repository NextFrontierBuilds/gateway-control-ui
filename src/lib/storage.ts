// IndexedDB storage layer for local-only data (tasks, content, CRM, webhooks)

const DB_NAME = "gateway-control-ui";
const DB_VERSION = 1;

const STORES = ["tasks", "contentItems", "leads", "webhookLogs"] as const;
export type StoreName = (typeof STORES)[number];

let dbPromise: Promise<IDBDatabase> | null = null;

function openDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      for (const name of STORES) {
        if (!db.objectStoreNames.contains(name)) {
          db.createObjectStore(name, { keyPath: "id" });
        }
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

export async function getAll<T>(store: StoreName): Promise<T[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, "readonly");
    const req = tx.objectStore(store).getAll();
    req.onsuccess = () => resolve(req.result as T[]);
    req.onerror = () => reject(req.error);
  });
}

export async function getById<T>(store: StoreName, id: string): Promise<T | undefined> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, "readonly");
    const req = tx.objectStore(store).get(id);
    req.onsuccess = () => resolve(req.result as T | undefined);
    req.onerror = () => reject(req.error);
  });
}

export async function put<T extends { id: string }>(store: StoreName, item: T): Promise<T> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, "readwrite");
    tx.objectStore(store).put(item);
    tx.oncomplete = () => resolve(item);
    tx.onerror = () => reject(tx.error);
  });
}

export async function remove(store: StoreName, id: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, "readwrite");
    tx.objectStore(store).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

// Simple ID generator
export function newId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

// ---- React hooks ----

import { useCallback, useEffect, useState } from "react";

// Lightweight event bus for cross-component reactivity
const listeners = new Map<StoreName, Set<() => void>>();

function notify(store: StoreName) {
  listeners.get(store)?.forEach((fn) => fn());
}

function subscribe(store: StoreName, fn: () => void) {
  if (!listeners.has(store)) listeners.set(store, new Set());
  listeners.get(store)!.add(fn);
  return () => { listeners.get(store)?.delete(fn); };
}

export function useLocalQuery<T>(store: StoreName): { data: T[]; loading: boolean; refetch: () => void } {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(() => {
    setLoading(true);
    getAll<T>(store).then((items) => {
      setData(items);
      setLoading(false);
    });
  }, [store]);

  useEffect(() => {
    fetch();
    const unsub = subscribe(store, fetch);
    // Also refresh when seed data is imported
    const onSeed = () => fetch();
    window.addEventListener("storage-seeded", onSeed);
    return () => { unsub(); window.removeEventListener("storage-seeded", onSeed); };
  }, [store, fetch]);

  return { data, loading, refetch: fetch };
}

export function useLocalMutation<T extends { id: string }>(store: StoreName) {
  const create = useCallback(async (item: Omit<T, "id"> & { id?: string }): Promise<T> => {
    const full = { ...item, id: item.id || newId() } as T;
    await put(store, full);
    notify(store);
    return full;
  }, [store]);

  const update = useCallback(async (item: T): Promise<T> => {
    await put(store, item);
    notify(store);
    return item;
  }, [store]);

  const del = useCallback(async (id: string): Promise<void> => {
    await remove(store, id);
    notify(store);
  }, [store]);

  return { create, update, remove: del };
}

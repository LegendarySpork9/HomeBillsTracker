import api from "../api/client";

import type { ShoppingListItemResponse } from "../types/api";

const DB_NAME = "hbt-offline";
const DB_VERSION = 1;
const LIST_STORE = "shopping-lists";
const QUEUE_STORE = "check-queue";

interface CachedList {
  id: string;
  items: ShoppingListItemResponse[];
  [key: string]: unknown;
}

interface QueueEntry {
  listId: string;
  itemId: number;
  checkedOff: boolean;
  timestamp: number;
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (e) => {
      const db = (e.target as IDBOpenDBRequest).result;

      if (!db.objectStoreNames.contains(LIST_STORE)) {
        db.createObjectStore(LIST_STORE, { keyPath: "id" });
      }

      if (!db.objectStoreNames.contains(QUEUE_STORE)) {
        db.createObjectStore(QUEUE_STORE, { autoIncrement: true });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function cacheListData(listId: number | string, data: object): Promise<void> {
  const db = await openDB();
  const tx = db.transaction(LIST_STORE, "readwrite");
  tx.objectStore(LIST_STORE).put({ ...data, id: String(listId) });

  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getCachedList(listId: number | string): Promise<CachedList | null> {
  const db = await openDB();
  const tx = db.transaction(LIST_STORE, "readonly");
  const request = tx.objectStore(LIST_STORE).get(String(listId));

  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error);
  });
}

export async function queueCheckChange(listId: number | string, itemId: number, checkedOff: boolean): Promise<void> {
  const db = await openDB();
  const tx = db.transaction(QUEUE_STORE, "readwrite");
  tx.objectStore(QUEUE_STORE).add({ listId: String(listId), itemId, checkedOff, timestamp: Date.now() });

  const cachedList = await getCachedList(listId);

  if (cachedList) {
    cachedList.items = cachedList.items.map((item) =>
      item.id === itemId ? { ...item, checked_off: checkedOff } : item
    );
    await cacheListData(listId, cachedList);
  }

  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function flushQueue(listId: number | string): Promise<void> {
  const db = await openDB();
  const tx = db.transaction(QUEUE_STORE, "readwrite");
  const store = tx.objectStore(QUEUE_STORE);
  const request = store.getAll();

  return new Promise((resolve, reject) => {
    request.onsuccess = async () => {
      const entries = (request.result as QueueEntry[]).filter((e) => e.listId === String(listId));

      if (entries.length === 0) {
        resolve();
        return;
      }

      const latestByItem: Record<string, boolean> = {};

      entries.forEach((entry) => {
        latestByItem[entry.itemId] = entry.checkedOff;
      });

      const items = Object.entries(latestByItem).map(([itemId, checkedOff]) => ({
        item_id: parseInt(itemId, 10),
        checked_off: checkedOff,
      }));

      try {
        await api.patch(`/shopping-lists/${listId}/items/check`, { items });

        const clearTx = db.transaction(QUEUE_STORE, "readwrite");
        clearTx.objectStore(QUEUE_STORE).clear();
        clearTx.oncomplete = () => resolve();
      } catch (err) {
        reject(err);
      }
    };

    request.onerror = () => reject(request.error);
  });
}

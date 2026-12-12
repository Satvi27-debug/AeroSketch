import { SavedCreation } from '../types';

const DB_NAME = 'aerosketch-3d-db';
const DB_VERSION = 1;
const STORE_NAME = 'creations';
const FALLBACK_KEY = 'aerosketch-3d-creations-v1';

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB not supported'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
  });
}

function readFallback(): SavedCreation[] {
  try {
    const raw = localStorage.getItem(FALLBACK_KEY);
    return raw ? (JSON.parse(raw) as SavedCreation[]) : [];
  } catch {
    return [];
  }
}

function writeFallback(items: SavedCreation[]): void {
  try {
    localStorage.setItem(FALLBACK_KEY, JSON.stringify(items));
  } catch {
    // Ignore quota errors in fallback mode
  }
}

export const storageService = {
  async listCreations(): Promise<SavedCreation[]> {
    try {
      const db = await openDB();
      return await new Promise<SavedCreation[]>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.getAll();
        req.onsuccess = () => {
          const items = (req.result as SavedCreation[]).sort(
            (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
          );
          resolve(items);
        };
        req.onerror = () => reject(req.error);
      });
    } catch {
      return readFallback().sort(
        (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      );
    }
  },

  async saveCreation(creation: SavedCreation): Promise<void> {
    try {
      const db = await openDB();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(creation);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      const items = readFallback().filter((c) => c.id !== creation.id);
      items.unshift(creation);
      writeFallback(items);
    }
  },

  async deleteCreation(id: string): Promise<void> {
    try {
      const db = await openDB();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      const items = readFallback().filter((c) => c.id !== id);
      writeFallback(items);
    }
  },

  async renameCreation(id: string, newName: string): Promise<void> {
    const items = await this.listCreations();
    const target = items.find((c) => c.id === id);
    if (!target) return;
    await this.saveCreation({
      ...target,
      name: newName.trim() || target.name,
      updatedAt: new Date().toISOString(),
    });
  },

  async duplicateCreation(id: string): Promise<SavedCreation | null> {
    const items = await this.listCreations();
    const target = items.find((c) => c.id === id);
    if (!target) return null;
    const now = new Date().toISOString();
    const copy: SavedCreation = {
      ...target,
      id: `creation-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: `${target.name} (Copy)`,
      createdAt: now,
      updatedAt: now,
    };
    await this.saveCreation(copy);
    return copy;
  },
};

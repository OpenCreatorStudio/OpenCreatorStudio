import { Injectable } from '@angular/core';
import { openDB, IDBPDatabase } from 'idb';

const DB_NAME = 'open-creator-studio-media';
const STORE_NAME = 'blobs';
const DB_VERSION = 1;

@Injectable({
  providedIn: 'root',
})
export class MediaStorageService {
  private dbPromise = openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    },
  });

  async saveBlob(id: string, base64Data: string, mimeType: string): Promise<void> {
    const binary = atob(base64Data);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: mimeType });

    const db = await this.dbPromise;
    await db.put(STORE_NAME, blob, id);
  }

  async saveBlobDirect(id: string, blob: Blob): Promise<void> {
    const db = await this.dbPromise;
    await db.put(STORE_NAME, blob, id);
  }

  async getBlob(id: string): Promise<Blob | undefined> {
    const db = await this.dbPromise;
    return db.get(STORE_NAME, id);
  }

  async getBlobUrl(id: string): Promise<string | undefined> {
    const blob = await this.getBlob(id);
    if (!blob) return undefined;
    return URL.createObjectURL(blob);
  }

  async deleteBlob(id: string): Promise<void> {
    const db = await this.dbPromise;
    await db.delete(STORE_NAME, id);
  }
}

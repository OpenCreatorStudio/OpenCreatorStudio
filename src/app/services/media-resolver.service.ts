import { inject, Injectable } from '@angular/core';
import { MediaStorageService } from './media-storage.service';
import { MediaItem } from './data-storage.service';
import { MediaReference } from './image-generation/image-generation.models';

@Injectable({
  providedIn: 'root',
})
export class MediaResolverService {
  private readonly mediaStorage = inject(MediaStorageService);

  async resolve(items: MediaItem[]): Promise<MediaReference[]> {
    const refs: MediaReference[] = [];
    for (const item of items) {
      const blob = await this.mediaStorage.getBlob(item.id);
      if (blob) {
        const buffer = await blob.arrayBuffer();
        const bytes = new Uint8Array(buffer);
        let binary = '';
        for (let i = 0; i < bytes.length; i++) {
          binary += String.fromCharCode(bytes[i]);
        }
        refs.push({ id: item.id, mimeType: item.mimeType, base64Data: btoa(binary) });
      }
    }
    return refs;
  }
}

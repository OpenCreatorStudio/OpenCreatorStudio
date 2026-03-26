import { inject, Injectable } from '@angular/core';
import { MediaStorageService } from './media-storage.service';

const MIME_EXTENSIONS: Record<string, string> = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

@Injectable({
  providedIn: 'root',
})
export class DownloadService {
  private readonly mediaStorage = inject(MediaStorageService);

  async downloadMedia(mediaId: string, filename: string, mimeType: string): Promise<void> {
    const blob = await this.mediaStorage.getBlob(mediaId);
    if (!blob) return;

    const extension = MIME_EXTENSIONS[mimeType] ?? '';
    const anchor = document.createElement('a');
    const url = URL.createObjectURL(blob);

    anchor.href = url;
    anchor.download = filename + extension;
    anchor.click();

    URL.revokeObjectURL(url);
  }
}

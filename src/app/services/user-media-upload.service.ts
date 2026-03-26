import { inject, Injectable } from '@angular/core';
import { DataStorageService, UserMedia, UserMediaType } from './data-storage.service';
import { MediaStorageService } from './media-storage.service';

@Injectable({
  providedIn: 'root',
})
export class UserMediaUploadService {
  private readonly dataStorage = inject(DataStorageService);
  private readonly mediaStorage = inject(MediaStorageService);

  async uploadFromFile(file: File, type: UserMediaType): Promise<UserMedia> {
    const id = crypto.randomUUID();
    const base64Data = await this.fileToBase64(file);
    await this.mediaStorage.saveBlob(id, base64Data, file.type);

    const mediaType = file.type.startsWith('video/') ? ('VIDEO' as const) : ('IMAGE' as const);
    const userMedia: UserMedia = {
      id,
      mimeType: file.type,
      type,
      mediaType,
      createdAt: Date.now(),
    };
    await this.dataStorage.saveUserMedia(userMedia);
    return userMedia;
  }

  openFilePicker(type: UserMediaType): Promise<UserMedia | undefined> {
    return new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.addEventListener('change', async () => {
        const file = input.files?.[0];
        if (file) {
          resolve(await this.uploadFromFile(file, type));
        } else {
          resolve(undefined);
        }
      });
      input.click();
    });
  }

  private fileToBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = reader.result as string;
        resolve(dataUrl.split(',')[1]);
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }
}

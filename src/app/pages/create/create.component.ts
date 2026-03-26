import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Location, NgOptimizedImage } from '@angular/common';
import { MatButton } from '@angular/material/button';
import { MatCard, MatCardContent, MatCardHeader, MatCardTitle } from '@angular/material/card';
import { MatIcon } from '@angular/material/icon';
import { MatMenu, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import { GenerateImageFormComponent } from './forms/generate-image-form/generate-image-form.component';
import { GenerateCharactersheetFormComponent } from './forms/generate-charactersheet-form/generate-charactersheet-form.component';
import { EditImageFormComponent } from './forms/edit-image-form/edit-image-form.component';
import { GenerateFaceFormComponent } from './forms/generate-face-form/generate-face-form.component';
import { GenerateVideoFormComponent } from './forms/generate-video-form/generate-video-form.component';
import { GalleryHistoryComponent } from './gallery-history/gallery-history.component';
import { DataStorageService, PromptRecord, PromptType } from '../../services/data-storage.service';
import { MediaStorageService } from '../../services/media-storage.service';
import { DownloadService } from '../../services/download.service';

const PROMPT_TYPE_ROUTES: Record<PromptType, string> = {
  IMAGE_CREATE: '/create',
  CHARACTER_SHEET: '/create/character/sheet',
  FACE_CREATE: '/create/character/face',
  IMAGE_EDIT: '/create/edit',
  VIDEO_CREATE: '/create/video',
};

export interface GalleryItem {
  record: PromptRecord;
  blobUrl: string;
}

@Component({
  selector: 'app-create',
  imports: [
    GenerateImageFormComponent,
    GenerateCharactersheetFormComponent,
    GenerateFaceFormComponent,
    EditImageFormComponent,
    GenerateVideoFormComponent,
    GalleryHistoryComponent,
    MatButton,
    MatCard,
    MatCardContent,
    MatCardHeader,
    MatCardTitle,
    MatIcon,
    MatMenu,
    MatMenuItem,
    MatMenuTrigger,
    NgOptimizedImage,
    RouterLink,
  ],
  templateUrl: './create.component.html',
  styleUrl: './create.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CreateComponent {
  private readonly dataStorage = inject(DataStorageService);
  private readonly mediaStorage = inject(MediaStorageService);
  private readonly downloadService = inject(DownloadService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly location = inject(Location);

  readonly selectedPromptType = signal<PromptType>(
    (this.route.snapshot.data['promptType'] as PromptType) ?? 'IMAGE_CREATE',
  );
  readonly galleryItems = signal<GalleryItem[]>([]);
  readonly selectedItem = signal<GalleryItem | undefined>(undefined);
  readonly editPromptId = signal<string>(this.route.snapshot.params['promptId'] ?? '');

  private readonly promptToLoadIntoForm = signal<PromptRecord | null>(null);
  private readonly imageForm = viewChild(GenerateImageFormComponent);
  private readonly editImageForm = viewChild(EditImageFormComponent);
  private readonly characterSheetForm = viewChild(GenerateCharactersheetFormComponent);
  private readonly faceForm = viewChild(GenerateFaceFormComponent);
  private readonly videoForm = viewChild(GenerateVideoFormComponent);

  constructor() {
    this.loadGallery();
    this.loadFromQueryParams();
    this.loadFromRouteParams();

    effect(() => {
      const record = this.promptToLoadIntoForm();
      if (!record) return;

      const imageForm = this.imageForm();
      const editImageForm = this.editImageForm();
      const characterSheetForm = this.characterSheetForm();
      const faceForm = this.faceForm();

      switch (record.type) {
        case 'IMAGE_CREATE':
          if (imageForm) {
            imageForm.loadPrompt(record);
            untracked(() => this.promptToLoadIntoForm.set(null));
          }
          break;
        case 'IMAGE_EDIT':
          if (editImageForm) {
            editImageForm.loadPrompt(record);
            untracked(() => this.promptToLoadIntoForm.set(null));
          }
          break;
        case 'CHARACTER_SHEET':
          if (characterSheetForm) {
            characterSheetForm.loadPrompt(record);
            untracked(() => this.promptToLoadIntoForm.set(null));
          }
          break;
        case 'FACE_CREATE':
          if (faceForm) {
            faceForm.loadPrompt(record);
            untracked(() => this.promptToLoadIntoForm.set(null));
          }
          break;
        case 'VIDEO_CREATE': {
          const videoForm = this.videoForm();
          if (videoForm) {
            videoForm.loadPrompt(record);
            untracked(() => this.promptToLoadIntoForm.set(null));
          }
          break;
        }
      }
    });
  }

  selectItem(item: GalleryItem) {
    this.selectedItem.set(item);
  }

  loadPrompt(item: GalleryItem) {
    console.log('Loading prompt:', item.record);
    this.selectedPromptType.set(item.record.type);
    this.location.replaceState(PROMPT_TYPE_ROUTES[item.record.type]);
    this.promptToLoadIntoForm.set(item.record);
  }

  async downloadItem(item: GalleryItem) {
    const media = item.record.media[0];
    if (!media) return;
    await this.downloadService.downloadMedia(media.id, item.record.id, media.mimeType);
  }

  async deleteItem(item: GalleryItem) {
    URL.revokeObjectURL(item.blobUrl);
    for (const media of item.record.media) {
      await this.mediaStorage.deleteBlob(media.id);
    }
    await this.dataStorage.deletePrompt(item.record.id);
    this.galleryItems.update((items) => items.filter((i) => i.record.id !== item.record.id));
    if (this.selectedItem()?.record.id === item.record.id) {
      this.selectedItem.set(undefined);
    }
  }

  editItem(item: GalleryItem) {
    this.router.navigate(['/create/edit', item.record.id]);
    this.selectedPromptType.set('IMAGE_EDIT');
  }

  createVideoFromItem(item: GalleryItem) {
    this.router.navigate(['/create/video', item.record.id]);
    this.selectedPromptType.set('VIDEO_CREATE');
  }

  onResetToDefaultForm() {
    this.selectedPromptType.set('IMAGE_CREATE');
    this.location.replaceState(PROMPT_TYPE_ROUTES['IMAGE_CREATE']);
  }

  async onEditImageSaved(record: PromptRecord) {
    await this.onImageSaved(record);
    this.location.replaceState(`/create/edit/${record.id}`);
  }

  async onImageSaved(record: PromptRecord) {
    const firstMedia = record.media[0];
    const blobUrl = firstMedia ? await this.mediaStorage.getBlobUrl(firstMedia.id) : undefined;
    if (blobUrl) {
      const item: GalleryItem = { record, blobUrl };
      this.selectedItem.set(item);
      this.galleryItems.update((items) => [item, ...items]);
    }
  }

  private async loadFromRouteParams() {
    const promptId = this.editPromptId();
    if (!promptId) return;

    const record = await this.dataStorage.getPrompt(promptId);
    if (!record) return;

    const firstMedia = record.media[0];
    const blobUrl = firstMedia ? await this.mediaStorage.getBlobUrl(firstMedia.id) : undefined;
    if (blobUrl) {
      this.selectedItem.set({ record, blobUrl });
    }
  }

  private async loadFromQueryParams() {
    const promptId = this.route.snapshot.queryParamMap.get('promptId');
    if (!promptId) return;

    const record = await this.dataStorage.getPrompt(promptId);
    if (record) {
      this.selectedPromptType.set(record.type);
      this.promptToLoadIntoForm.set(record);

      const firstMedia = record.media[0];
      const blobUrl = firstMedia ? await this.mediaStorage.getBlobUrl(firstMedia.id) : undefined;
      if (blobUrl) {
        const item: GalleryItem = { record, blobUrl };
        this.selectedItem.set(item);
      }
    }
    this.location.replaceState(PROMPT_TYPE_ROUTES[this.selectedPromptType()]);
  }

  private async loadGallery() {
    const records = await this.dataStorage.getAllPrompts();
    const items: GalleryItem[] = [];

    for (const record of records) {
      const firstMedia = record.media[0];
      const blobUrl = firstMedia ? await this.mediaStorage.getBlobUrl(firstMedia.id) : undefined;
      if (blobUrl) {
        items.push({ record, blobUrl });
      }
    }

    this.galleryItems.set(items);
  }
}

import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  input,
  OnDestroy,
  output,
  signal,
} from '@angular/core';
import {
  DataStorageService,
  MediaItem,
  PromptType,
  UserMediaType,
} from '../../services/data-storage.service';
import { MediaStorageService } from '../../services/media-storage.service';

export interface MediaGridItem {
  id: string;
  url: string;
  media: MediaItem;
}

@Component({
  selector: 'app-media-grid',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [],
  templateUrl: './media-grid.component.html',
  styleUrl: './media-grid.component.scss',
})
export class MediaGridComponent implements OnDestroy {
  readonly promptTypes = input<PromptType[]>();
  readonly userMediaType = input<UserMediaType>();
  readonly initialSelection = input<MediaItem[]>([]);

  readonly selectionChange = output<MediaItem[]>();

  protected readonly items = signal<MediaGridItem[]>([]);
  protected readonly selectedIds = signal<Set<string>>(new Set());

  private readonly dataStorage = inject(DataStorageService);
  private readonly mediaStorage = inject(MediaStorageService);
  private readonly objectUrls: string[] = [];
  private readonly refreshTrigger = signal(0);

  constructor() {
    effect(() => {
      const types = this.promptTypes();
      const umType = this.userMediaType();
      this.refreshTrigger();
      this.loadMedia(types, umType);
    });
    effect(() => {
      const media = this.initialSelection();
      if (media.length > 0) {
        this.selectedIds.set(new Set(media.map((m) => m.id)));
      }
    });
  }

  refresh(): void {
    this.refreshTrigger.update((v) => v + 1);
  }

  protected toggleSelection(item: MediaGridItem): void {
    this.selectedIds.update((ids) => {
      const next = new Set(ids);
      if (next.has(item.id)) {
        next.delete(item.id);
      } else {
        next.add(item.id);
      }
      return next;
    });
    const selected = this.items()
      .filter((i) => this.selectedIds().has(i.id))
      .map((i) => i.media);
    this.selectionChange.emit(selected);
  }

  ngOnDestroy(): void {
    for (const url of this.objectUrls) {
      URL.revokeObjectURL(url);
    }
  }

  private async loadMedia(
    promptTypes?: PromptType[],
    userMediaType?: UserMediaType,
  ): Promise<void> {
    const allMedia: MediaItem[] = [];

    if (promptTypes) {
      for (const type of promptTypes) {
        const prompts = await this.dataStorage.getPromptsByType(type);
        allMedia.push(...prompts.flatMap((p) => p.media));
      }
    }

    if (userMediaType) {
      const userMediaItems = await this.dataStorage.getUserMediaByType(userMediaType);
      for (const um of userMediaItems) {
        allMedia.push({
          id: um.id,
          mimeType: um.mimeType,
          mediaType: 'IMAGE',
          createdAt: um.createdAt,
        });
      }
    }

    allMedia.sort((a, b) => b.createdAt - a.createdAt);

    const gridItems: MediaGridItem[] = [];
    for (const media of allMedia) {
      const url = await this.mediaStorage.getBlobUrl(media.id);
      if (url) {
        this.objectUrls.push(url);
        gridItems.push({ id: media.id, url, media });
      }
    }

    this.items.set(gridItems);
  }
}

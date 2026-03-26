import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  OnDestroy,
  signal,
} from '@angular/core';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatMenu, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import { MatDivider } from '@angular/material/divider';
import { MatCheckbox } from '@angular/material/checkbox';
import { MatBadge } from '@angular/material/badge';
import {
  DataStorageService,
  MediaType,
  PROMPT_TYPE_LABELS,
  PromptType,
  UserMediaType,
} from '../../services/data-storage.service';
import { MediaStorageService } from '../../services/media-storage.service';
import { DownloadService } from '../../services/download.service';
import { MatButtonToggle, MatButtonToggleGroup } from '@angular/material/button-toggle';
import { RouterLink } from '@angular/router';

interface DisplayItem {
  id: string;
  url: string;
  mimeType: string;
  mediaType: MediaType;
}

interface GeneratedItem extends DisplayItem {
  promptId: string;
  promptType: PromptType;
}

interface UploadedItem extends DisplayItem {
  userMediaType: UserMediaType;
}

type GallerySource = 'generated' | 'uploaded';

interface FilterOption {
  value: string;
  label: string;
}

const PROMPT_TYPE_OPTIONS: FilterOption[] = Object.entries(PROMPT_TYPE_LABELS).map(
  ([value, label]) => ({ value, label }),
);

const USER_MEDIA_TYPE_OPTIONS: FilterOption[] = [
  { value: 'REFERENCE', label: 'Reference' },
  { value: 'CHARACTER', label: 'Character' },
];

@Component({
  selector: 'app-gallery',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MatIconButton,
    MatButton,
    MatIcon,
    MatMenu,
    MatMenuItem,
    MatMenuTrigger,
    MatDivider,
    MatCheckbox,
    MatBadge,
    MatButtonToggle,
    MatButtonToggleGroup,
    RouterLink,
  ],
  templateUrl: './gallery.component.html',
  styleUrl: './gallery.component.scss',
})
export class GalleryComponent implements OnDestroy {
  private readonly dataStorage = inject(DataStorageService);
  private readonly mediaStorage = inject(MediaStorageService);
  private readonly downloadService = inject(DownloadService);
  private readonly objectUrls: string[] = [];

  protected readonly generatedItems = signal<GeneratedItem[]>([]);
  protected readonly uploadedItems = signal<UploadedItem[]>([]);
  protected readonly activeSource = signal<GallerySource>('generated');
  protected readonly selectedFilters = signal<Set<string>>(
    new Set(PROMPT_TYPE_OPTIONS.map((o) => o.value)),
  );

  protected readonly filterOptions = computed(() =>
    this.activeSource() === 'uploaded' ? USER_MEDIA_TYPE_OPTIONS : PROMPT_TYPE_OPTIONS,
  );

  protected readonly activeFilterCount = computed(() => {
    const selected = this.selectedFilters();
    const options = this.filterOptions();
    return selected.size === options.length ? 0 : selected.size;
  });

  protected readonly displayedItems = computed<DisplayItem[]>(() => {
    const source = this.activeSource();
    const selected = this.selectedFilters();
    const options = this.filterOptions();
    if (selected.size === 0 || selected.size === options.length) {
      return source === 'uploaded' ? this.uploadedItems() : this.generatedItems();
    }
    if (source === 'uploaded') {
      return this.uploadedItems().filter((item) => selected.has(item.userMediaType));
    }
    return this.generatedItems().filter((item) => selected.has(item.promptType));
  });

  protected readonly hasAnyItems = computed(
    () => this.generatedItems().length > 0 || this.uploadedItems().length > 0,
  );

  constructor() {
    effect(() => {
      this.loadGeneratedMedia();
      this.loadUploadedMedia();
    });
  }

  protected setSource(source: GallerySource): void {
    this.activeSource.set(source);
    const options = source === 'uploaded' ? USER_MEDIA_TYPE_OPTIONS : PROMPT_TYPE_OPTIONS;
    this.selectedFilters.set(new Set(options.map((o) => o.value)));
  }

  protected isFilterSelected(value: string): boolean {
    return this.selectedFilters().has(value);
  }

  protected toggleFilter(value: string): void {
    this.selectedFilters.update((prev) => {
      const next = new Set(prev);
      if (next.has(value)) {
        next.delete(value);
      } else {
        next.add(value);
      }
      return next;
    });
  }

  protected selectAllFilters(): void {
    this.selectedFilters.set(new Set(this.filterOptions().map((o) => o.value)));
  }

  protected clearAllFilters(): void {
    this.selectedFilters.set(new Set());
  }

  protected isGeneratedItem(item: DisplayItem): item is GeneratedItem {
    return 'promptId' in item;
  }

  async deleteItem(item: DisplayItem): Promise<void> {
    URL.revokeObjectURL(item.url);
    await this.mediaStorage.deleteBlob(item.id);
    if (this.isGeneratedItem(item)) {
      await this.dataStorage.deletePrompt(item.promptId);
      this.generatedItems.update((prev) => prev.filter((i) => i.id !== item.id));
    } else {
      await this.dataStorage.deleteUserMedia(item.id);
      this.uploadedItems.update((prev) => prev.filter((i) => i.id !== item.id));
    }
  }

  async downloadItem(item: DisplayItem): Promise<void> {
    const filename = this.isGeneratedItem(item) ? item.promptId : item.id;
    await this.downloadService.downloadMedia(item.id, filename, item.mimeType);
  }

  ngOnDestroy(): void {
    for (const url of this.objectUrls) {
      URL.revokeObjectURL(url);
    }
  }

  private async loadGeneratedMedia(): Promise<void> {
    const prompts = await this.dataStorage.getAllPrompts();
    const allMedia = prompts.flatMap((p) =>
      p.media.map((media) => ({ ...media, promptId: p.id, promptType: p.type })),
    );

    for (const batch of this.batched(allMedia)) {
      const loaded = await this.resolveUrls(batch, (media) => ({
        id: media.id,
        promptId: media.promptId,
        mimeType: media.mimeType,
        mediaType: media.mediaType,
        promptType: media.promptType,
      }));
      this.generatedItems.update((prev) => [...prev, ...(loaded as GeneratedItem[])]);
    }
  }

  private async loadUploadedMedia(): Promise<void> {
    const userMedia = await this.dataStorage.getAllUserMedia();

    for (const batch of this.batched(userMedia)) {
      const loaded = await this.resolveUrls(batch, (media) => ({
        id: media.id,
        mimeType: media.mimeType,
        mediaType: media.mediaType,
        userMediaType: media.type,
      }));
      this.uploadedItems.update((prev) => [...prev, ...(loaded as UploadedItem[])]);
    }
  }

  private async resolveUrls<T extends { id: string }>(
    batch: T[],
    mapFn: (source: T) => Omit<DisplayItem, 'url'>,
  ): Promise<DisplayItem[]> {
    const results: DisplayItem[] = [];
    await Promise.all(
      batch.map(async (item) => {
        const url = await this.mediaStorage.getBlobUrl(item.id);
        if (!url) return;
        this.objectUrls.push(url);
        results.push({ ...mapFn(item), url });
      }),
    );
    return results;
  }

  private *batched<T>(items: T[], size = 10): Generator<T[]> {
    for (let i = 0; i < items.length; i += size) {
      yield items.slice(i, i + size);
    }
  }
}

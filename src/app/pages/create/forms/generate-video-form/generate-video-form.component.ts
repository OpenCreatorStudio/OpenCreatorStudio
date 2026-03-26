import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatCard, MatCardContent } from '@angular/material/card';
import { form, FormField } from '@angular/forms/signals';
import { MatFormField, MatInput, MatLabel } from '@angular/material/input';
import { VideoModelProviderSelectComponent } from '../../../../shared-components/video-model-provider-select/video-model-provider-select.component';
import { GenerateFormActionsComponent } from '../../../../shared-components/generate-form-actions/generate-form-actions.component';
import {
  VIDEO_MODEL_PROVIDERS,
  VideoGenerationUpdate,
  VideoMediaReference,
} from '../../../../services/video-generation/video-generation.models';
import { VideoModelRouterService } from '../../../../services/video-generation/video-model-router.service';
import { MessageService } from '../../../../services/message.service';
import { MediaStorageService } from '../../../../services/media-storage.service';
import {
  DataStorageService,
  MediaItem,
  PromptRecord,
} from '../../../../services/data-storage.service';
import { MediaResolverService } from '../../../../services/media-resolver.service';
import {
  CharacterPanelComponent,
  CharacterSetting,
} from '../../../../shared-components/character-panel/character-panel.component';
import {
  ReferenceImagePanelComponent,
  ReferenceImageSetting,
} from '../../../../shared-components/reference-image-panel/reference-image-panel.component';
import { ExampleChipsComponent } from '../../../../shared-components/example-chips/example-chips.component';
import { ExamplePrompt } from '../../../../shared-components/example-chips/example-prompt.model';

interface GenerateVideoData {
  prompt: string;
  model: string;
}

@Component({
  selector: 'app-generate-video-form',
  imports: [
    MatCard,
    MatFormField,
    MatLabel,
    MatInput,
    MatCardContent,
    VideoModelProviderSelectComponent,
    GenerateFormActionsComponent,
    FormField,
    CharacterPanelComponent,
    ReferenceImagePanelComponent,
    ExampleChipsComponent,
  ],
  templateUrl: './generate-video-form.component.html',
  styleUrl: './generate-video-form.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GenerateVideoFormComponent {
  private readonly videoRouter = inject(VideoModelRouterService);
  private readonly messageService = inject(MessageService);
  private readonly mediaStorage = inject(MediaStorageService);
  private readonly dataStorage = inject(DataStorageService);
  private readonly mediaResolver = inject(MediaResolverService);
  private readonly destroyRef = inject(DestroyRef);

  readonly promptId = input<string>();

  readonly formModel = signal<GenerateVideoData>({
    prompt: '',
    model: '',
  });

  readonly generateForm = form(this.formModel);

  readonly loading = signal(false);
  readonly lastUpdate = signal<VideoGenerationUpdate | null>(null);
  readonly promptSaved = output<PromptRecord>();

  readonly characterSetting = signal<CharacterSetting>({ enabled: false, media: [] });
  readonly referenceImageSetting = signal<ReferenceImageSetting>({ enabled: false, media: [] });

  /** Source image loaded from promptId route param */
  readonly sourceImageUrl = signal<string>('');
  readonly sourceMediaItem = signal<MediaItem | null>(null);
  readonly isImageExpanded = signal(true);

  constructor() {
    effect(() => {
      const id = this.promptId();
      if (id) {
        this.loadSourceImage(id);
      }
    });
  }

  private readonly formActions = viewChild.required(GenerateFormActionsComponent);

  protected readonly selectedProvider = computed(() => {
    const model = this.formModel().model;
    return VIDEO_MODEL_PROVIDERS.find((p) => p.models.some((m) => m.value === model));
  });

  readonly selectedProviderName = computed(() => this.selectedProvider()?.provider ?? '');

  readonly totalImageCount = computed(() => {
    const charMedia = this.characterSetting().enabled ? this.characterSetting().media.length : 0;
    const refMedia = this.referenceImageSetting().enabled
      ? this.referenceImageSetting().media.length
      : 0;
    return charMedia + refMedia;
  });

  loadPrompt(record: PromptRecord) {
    this.formModel.set({
      prompt: record.request.prompt,
      model: record.request.model,
    });
    if (record.settings?.characterSetting) {
      this.characterSetting.set(record.settings.characterSetting);
    }
    if (record.settings?.referenceSettings) {
      this.referenceImageSetting.set(record.settings.referenceSettings);
    }
  }

  onModelSelected(model: string) {
    this.formModel.update((data) => ({ ...data, model }));
    this.formActions().resetTimer();
  }

  onExampleSelected(example: ExamplePrompt): void {
    this.formModel.update((data) => ({ ...data, prompt: example.prompt }));
  }

  onCharacterSettingChange(setting: CharacterSetting): void {
    this.characterSetting.set(setting);
  }

  onReferenceImageSettingChange(setting: ReferenceImageSetting): void {
    this.referenceImageSetting.set(setting);
  }

  async onGenerateClicked() {
    const { prompt, model } = this.formModel();
    if (!prompt.trim() || !model) return;

    this.loading.set(true);
    this.lastUpdate.set(null);

    const mediaItems: MediaItem[] = [];

    // Source image from promptId takes priority
    const sourceMedia = this.sourceMediaItem();
    if (sourceMedia) {
      mediaItems.push(sourceMedia);
    }

    const characterSetting = this.characterSetting();
    if (characterSetting.enabled && characterSetting.media.length > 0) {
      mediaItems.push(...characterSetting.media);
    }
    const refSetting = this.referenceImageSetting();
    if (refSetting.enabled && refSetting.media.length > 0) {
      mediaItems.push(...refSetting.media);
    }

    let image: VideoMediaReference | undefined;
    if (mediaItems.length > 0) {
      const resolved = await this.mediaResolver.resolve(mediaItems);
      if (resolved.length > 0) {
        image = { mimeType: resolved[0].mimeType, base64Data: resolved[0].base64Data };
      }
    }

    this.videoRouter
      .generateVideo({ prompt, model, image })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (update) => {
          this.lastUpdate.set(update);
          if (update.status === 'completed' && update.result) {
            void this.persistResult(prompt, model, update.result.videoUrl, update.result.mimeType);
          }
        },
        error: (e) => {
          this.loading.set(false);
          this.messageService.showError(e);
        },
        complete: () => {
          this.loading.set(false);
        },
      });
  }

  toggleImageSize(): void {
    this.isImageExpanded.update((v) => !v);
  }

  private async loadSourceImage(promptId: string) {
    const record = await this.dataStorage.getPrompt(promptId);
    if (!record) return;

    const media = record.media[0];
    if (!media) return;

    this.sourceMediaItem.set(media);
    const url = await this.mediaStorage.getBlobUrl(media.id);
    if (url) {
      this.sourceImageUrl.set(url);
    }
  }

  private async persistResult(prompt: string, model: string, videoUrl: string, mimeType: string) {
    try {
      const response = await fetch(videoUrl);
      const blob = await response.blob();

      const mediaId = crypto.randomUUID();
      await this.mediaStorage.saveBlobDirect(mediaId, blob);

      const record: PromptRecord = {
        id: crypto.randomUUID(),
        type: 'VIDEO_CREATE',
        request: { prompt, model },
        media: [{ id: mediaId, mimeType, mediaType: 'VIDEO', createdAt: Date.now() }],
        createdAt: Date.now(),
        settings: {
          characterSetting: this.characterSetting(),
          referenceSettings: this.referenceImageSetting(),
        },
      };
      await this.dataStorage.savePrompt(record);
      this.promptSaved.emit(record);
    } catch (e) {
      this.messageService.showError(e);
    }
  }
}

import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { MessageService } from '../../../../services/message.service';
import { MatCard, MatCardContent, MatCardHeader, MatCardTitle } from '@angular/material/card';
import { form, FormField } from '@angular/forms/signals';
import { MatFormField, MatInput, MatLabel } from '@angular/material/input';
import { ModelProviderSelectComponent } from '../../../../shared-components/model-provider-select/model-provider-select.component';
import { GenerateFormActionsComponent } from '../../../../shared-components/generate-form-actions/generate-form-actions.component';
import {
  CreateImageResponse,
  MODEL_PROVIDERS,
  OutputSettings,
} from '../../../../services/image-generation/image-generation.models';
import { MediaStorageService } from '../../../../services/media-storage.service';
import {
  DataStorageService,
  MediaItem,
  PromptRecord,
} from '../../../../services/data-storage.service';
import {
  CharacterPanelComponent,
  CharacterSetting,
} from '../../../../shared-components/character-panel/character-panel.component';
import {
  ReferenceImagePanelComponent,
  ReferenceImageSetting,
} from '../../../../shared-components/reference-image-panel/reference-image-panel.component';
import { SystemPromptSelectComponent } from '../../../../shared-components/system-prompt-select/system-prompt-select.component';
import { InstructionPrompt } from '../../../../shared-components/system-prompt-select/instruction-prompt.model';
import { OutputSettingsPanelComponent } from '../../../../shared-components/output-settings-panel/output-settings-panel.component';
import { MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatButtonToggleGroup, MatButtonToggle } from '@angular/material/button-toggle';
import { PromptSubmissionService } from '../../../../services/prompt-submission.service';
import { ExampleChipsComponent } from '../../../../shared-components/example-chips/example-chips.component';
import { ExamplePrompt } from '../../../../shared-components/example-chips/example-prompt.model';

interface EditImageData {
  prompt: string;
  model: string;
  instruction?: string;
}

@Component({
  selector: 'app-edit-image-form',
  imports: [
    MatCard,
    MatCardContent,
    MatCardHeader,
    MatCardTitle,
    MatFormField,
    MatLabel,
    MatInput,
    ModelProviderSelectComponent,
    GenerateFormActionsComponent,
    FormField,
    CharacterPanelComponent,
    ReferenceImagePanelComponent,
    SystemPromptSelectComponent,
    OutputSettingsPanelComponent,
    MatIconButton,
    MatIcon,
    MatButtonToggleGroup,
    MatButtonToggle,
    ExampleChipsComponent,
  ],
  templateUrl: './edit-image-form.component.html',
  styleUrl: './edit-image-form.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EditImageFormComponent {
  private readonly promptSubmission = inject(PromptSubmissionService);
  private readonly mediaStorage = inject(MediaStorageService);
  private readonly dataStorage = inject(DataStorageService);
  private readonly messageService = inject(MessageService);

  readonly promptId = input.required<string>();

  editImageModel = signal<EditImageData>({
    prompt: '',
    model: '',
  });

  editForm = form(this.editImageModel);

  readonly loading = signal(false);
  readonly result = signal<CreateImageResponse | null>(null);

  readonly promptSaved = output<PromptRecord>();
  readonly formClosed = output<void>();

  readonly characterSetting = signal<CharacterSetting>({ enabled: false, media: [] });
  readonly referenceImageSetting = signal<ReferenceImageSetting>({ enabled: false, media: [] });
  readonly selectedInstruction = signal<InstructionPrompt | undefined>(undefined);
  readonly outputSettings = signal<OutputSettings>({ aspectRatio: 'auto', resolution: 'auto' });

  /** The original prompt record (the first image in the edit chain) */
  readonly originalPromptRecord = signal<PromptRecord | null>(null);
  readonly originalImageUrl = signal<string>('');

  /** The current prompt record (most recently generated edit) */
  readonly currentPromptRecord = signal<PromptRecord | null>(null);
  readonly currentImageUrl = signal<string>('');

  /** Whether to edit from original (true) or current (false) */
  readonly editOriginalImage = signal(false);

  readonly isImageExpanded = signal(true);

  readonly isCurrentImageDifferentFromOriginal = computed(() => {
    const original = this.originalPromptRecord();
    const current = this.currentPromptRecord();
    return !!original && !!current && original.id !== current.id;
  });

  readonly imageToEditUrl = computed(() =>
    this.editOriginalImage() ? this.originalImageUrl() : this.currentImageUrl(),
  );

  private readonly formActions = viewChild.required(GenerateFormActionsComponent);

  protected readonly selectedProvider = computed(() => {
    const model = this.editImageModel().model;
    return MODEL_PROVIDERS.find((p) => p.models.some((m) => m.value === model));
  });

  readonly selectedProviderName = computed(() => this.selectedProvider()?.provider ?? '');

  readonly selectedModelOption = computed(() => {
    const model = this.editImageModel().model;
    return this.selectedProvider()?.models.find((m) => m.value === model);
  });

  readonly totalImageCount = computed(() => {
    const charMedia = this.characterSetting().enabled ? this.characterSetting().media.length : 0;
    const refMedia = this.referenceImageSetting().enabled
      ? this.referenceImageSetting().media.length
      : 0;
    return 1 + charMedia + refMedia;
  });

  constructor() {
    effect(() => {
      const id = this.promptId();
      if (id) {
        this.loadSourcePrompt(id);
      }
    });
  }

  onCharacterSettingChange(setting: CharacterSetting): void {
    this.characterSetting.set(setting);
  }

  onReferenceImageSettingChange(setting: ReferenceImageSetting): void {
    this.referenceImageSetting.set(setting);
  }

  loadPrompt(record: PromptRecord) {
    this.editImageModel.set({
      prompt: record.request.prompt,
      model: record.request.model,
      instruction: record.request.instruction,
    });
    if (record.settings?.characterSetting) {
      this.characterSetting.set(record.settings.characterSetting);
    }
    if (record.settings?.referenceSettings) {
      this.referenceImageSetting.set(record.settings.referenceSettings);
    }
    if (record.settings?.instructionPrompt) {
      this.selectedInstruction.set(record.settings.instructionPrompt);
    }
    if (record.request.outputSettings) {
      this.outputSettings.set(record.request.outputSettings);
    }
    this.loadSourcePrompt(record.id);
  }

  onExampleSelected(example: ExamplePrompt): void {
    this.editImageModel.update((data) => ({ ...data, prompt: example.prompt }));
  }

  onModelSelected(model: string) {
    this.editImageModel.update((data) => ({ ...data, model }));
    this.formActions().resetTimer();
  }

  onOutputSettingsChange(settings: OutputSettings): void {
    this.outputSettings.set(settings);
  }

  onInstructionSelected(instruction: InstructionPrompt): void {
    this.selectedInstruction.set(instruction);
    this.editImageModel.update((data) => ({ ...data, instruction: instruction.prompt }));
  }

  onEditTargetChanged(editOriginal: boolean): void {
    this.editOriginalImage.set(editOriginal);
  }

  toggleImageSize(): void {
    this.isImageExpanded.update((v) => !v);
  }

  async onGenerateClicked() {
    const { prompt, model, instruction } = this.editImageModel();
    if (!prompt.trim() || !model) return;

    this.loading.set(true);
    this.result.set(null);

    try {
      const mediaItems: MediaItem[] = [];

      // Always include the image being edited
      const sourceRecord = this.editOriginalImage()
        ? this.originalPromptRecord()
        : this.currentPromptRecord();
      if (sourceRecord?.media[0]) {
        mediaItems.push(sourceRecord.media[0]);
      }

      const characterSetting = this.characterSetting();
      if (characterSetting.enabled && characterSetting.media.length > 0) {
        mediaItems.push(...characterSetting.media);
      }
      const refSetting = this.referenceImageSetting();
      if (refSetting.enabled && refSetting.media.length > 0) {
        mediaItems.push(...refSetting.media);
      }

      const { record, response } = await this.promptSubmission.submit({
        request: { prompt, model, instruction, outputSettings: this.outputSettings() },
        type: 'IMAGE_EDIT',
        mediaItems,
        settings: {
          characterSetting,
          referenceSettings: refSetting,
          instructionPrompt: this.selectedInstruction(),
        },
        fromPromptId: this.originalPromptRecord()?.id,
      });

      this.result.set(response);

      // Update current to the newly created record
      this.currentPromptRecord.set(record);
      const mediaId = record.media[0]?.id;
      if (mediaId) {
        const blobUrl = await this.mediaStorage.getBlobUrl(mediaId);
        if (blobUrl) {
          this.currentImageUrl.set(blobUrl);
        }
      }
      this.editOriginalImage.set(false);

      this.promptSaved.emit(record);
    } catch (e) {
      this.messageService.showError(e);
    } finally {
      this.loading.set(false);
    }
  }

  private async loadSourcePrompt(promptId: string) {
    const record = await this.dataStorage.getPrompt(promptId);
    if (!record) return;

    // Find the original: walk up the fromPromptId chain
    let original = record;
    if (record.fromPromptId) {
      const parent = await this.dataStorage.getPrompt(record.fromPromptId);
      if (parent) {
        original = parent;
      }
    }

    this.originalPromptRecord.set(original);
    const originalMedia = original.media[0];
    if (originalMedia) {
      const url = await this.mediaStorage.getBlobUrl(originalMedia.id);
      if (url) this.originalImageUrl.set(url);
    }

    // Current is the record we navigated to
    this.currentPromptRecord.set(record);
    const currentMedia = record.media[0];
    if (currentMedia) {
      const url = await this.mediaStorage.getBlobUrl(currentMedia.id);
      if (url) this.currentImageUrl.set(url);
    }
  }

  protected onFormClose() {
    this.formClosed.emit();
  }
}

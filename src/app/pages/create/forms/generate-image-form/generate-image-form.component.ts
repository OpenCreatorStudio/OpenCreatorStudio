import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { MessageService } from '../../../../services/message.service';
import { MatCard, MatCardContent } from '@angular/material/card';
import { form, FormField } from '@angular/forms/signals';
import { MatFormField, MatInput, MatLabel } from '@angular/material/input';
import { ModelProviderSelectComponent } from '../../../../shared-components/model-provider-select/model-provider-select.component';
import { GenerateFormActionsComponent } from '../../../../shared-components/generate-form-actions/generate-form-actions.component';
import {
  CreateImageResponse,
  MODEL_PROVIDERS,
  OutputSettings,
} from '../../../../services/image-generation/image-generation.models';
import { MediaItem, PromptRecord } from '../../../../services/data-storage.service';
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
import { ExampleChipsComponent } from '../../../../shared-components/example-chips/example-chips.component';
import { ExamplePrompt } from '../../../../shared-components/example-chips/example-prompt.model';
import { PromptSubmissionService } from '../../../../services/prompt-submission.service';

interface GenerateImageData {
  prompt: string;
  model: string;
  instruction?: string;
}

@Component({
  selector: 'app-generate-image-form',
  imports: [
    MatCard,
    MatFormField,
    MatLabel,
    MatInput,
    ModelProviderSelectComponent,
    MatCardContent,
    GenerateFormActionsComponent,
    FormField,
    CharacterPanelComponent,
    ReferenceImagePanelComponent,
    SystemPromptSelectComponent,
    OutputSettingsPanelComponent,
    ExampleChipsComponent,
  ],
  templateUrl: './generate-image-form.component.html',
  styleUrl: './generate-image-form.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GenerateImageFormComponent {
  private readonly promptSubmission = inject(PromptSubmissionService);
  private readonly messageService = inject(MessageService);

  generateImageModel = signal<GenerateImageData>({
    prompt: '',
    model: '',
  });

  generateForm = form(this.generateImageModel);

  readonly loading = signal(false);
  readonly result = signal<CreateImageResponse | null>(null);

  readonly promptSaved = output<PromptRecord>();

  readonly characterSetting = signal<CharacterSetting>({ enabled: false, media: [] });
  readonly referenceImageSetting = signal<ReferenceImageSetting>({ enabled: false, media: [] });
  readonly selectedInstruction = signal<InstructionPrompt | undefined>(undefined);
  readonly outputSettings = signal<OutputSettings>({ aspectRatio: 'auto', resolution: 'auto' });

  private readonly formActions = viewChild.required(GenerateFormActionsComponent);

  protected readonly selectedProvider = computed(() => {
    const model = this.generateImageModel().model;
    return MODEL_PROVIDERS.find((p) => p.models.some((m) => m.value === model));
  });

  readonly selectedProviderName = computed(() => this.selectedProvider()?.provider ?? '');

  readonly selectedModelOption = computed(() => {
    const model = this.generateImageModel().model;
    return this.selectedProvider()?.models.find((m) => m.value === model);
  });

  readonly totalImageCount = computed(() => {
    const charMedia = this.characterSetting().enabled ? this.characterSetting().media.length : 0;
    const refMedia = this.referenceImageSetting().enabled
      ? this.referenceImageSetting().media.length
      : 0;
    return charMedia + refMedia;
  });

  onExampleSelected(example: ExamplePrompt): void {
    this.generateImageModel.update((data) => ({ ...data, prompt: example.prompt }));
  }

  onCharacterSettingChange(setting: CharacterSetting): void {
    this.characterSetting.set(setting);
  }

  onReferenceImageSettingChange(setting: ReferenceImageSetting): void {
    this.referenceImageSetting.set(setting);
  }

  loadPrompt(record: PromptRecord) {
    this.generateImageModel.set({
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
  }

  onModelSelected(model: string) {
    this.generateImageModel.update((data) => ({ ...data, model }));
    this.formActions().resetTimer();
  }

  onOutputSettingsChange(settings: OutputSettings): void {
    this.outputSettings.set(settings);
  }

  onInstructionSelected(instruction: InstructionPrompt): void {
    this.selectedInstruction.set(instruction);
    this.generateImageModel.update((data) => ({ ...data, instruction: instruction.prompt }));
  }

  async onGenerateClicked() {
    const { prompt, model, instruction } = this.generateImageModel();
    if (!prompt.trim() || !model) {
      this.messageService.showError('Choose a model and enter a prompt to generate an image.');
      return;
    }

    this.loading.set(true);
    this.result.set(null);

    try {
      const mediaItems: MediaItem[] = [];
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
        type: 'IMAGE_CREATE',
        mediaItems,
        settings: {
          characterSetting,
          referenceSettings: refSetting,
          instructionPrompt: this.selectedInstruction(),
        },
      });

      this.result.set(response);
      this.promptSaved.emit(record);
    } catch (e) {
      this.messageService.showError(e);
    } finally {
      this.loading.set(false);
    }
  }
}

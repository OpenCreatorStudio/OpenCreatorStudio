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
import { MatCard, MatCardContent, MatCardHeader, MatCardTitle } from '@angular/material/card';
import { ModelProviderSelectComponent } from '../../../../shared-components/model-provider-select/model-provider-select.component';
import { MatFormField, MatInput, MatLabel } from '@angular/material/input';
import { form, FormField } from '@angular/forms/signals';
import { MatIconButton } from '@angular/material/button';
import { GenerateFormActionsComponent } from '../../../../shared-components/generate-form-actions/generate-form-actions.component';
import {
  CreateImageResponse,
  MODEL_PROVIDERS,
  OutputSettings,
} from '../../../../services/image-generation/image-generation.models';
import { MediaItem, PromptRecord } from '../../../../services/data-storage.service';
import {
  ReferenceImagePanelComponent,
  ReferenceImageSetting,
} from '../../../../shared-components/reference-image-panel/reference-image-panel.component';
import { SystemPromptSelectComponent } from '../../../../shared-components/system-prompt-select/system-prompt-select.component';
import { InstructionPrompt } from '../../../../shared-components/system-prompt-select/instruction-prompt.model';
import { MatIcon } from '@angular/material/icon';
import { OutputSettingsPanelComponent } from '../../../../shared-components/output-settings-panel/output-settings-panel.component';
import { PromptSubmissionService } from '../../../../services/prompt-submission.service';
import { ExampleChipsComponent } from '../../../../shared-components/example-chips/example-chips.component';
import { ExamplePrompt } from '../../../../shared-components/example-chips/example-prompt.model';

interface GenerateCharacterSheetData {
  prompt: string;
  model: string;
  instruction?: string;
}

@Component({
  selector: 'app-generate-charactersheet-form',
  imports: [
    MatCard,
    MatCardContent,
    ModelProviderSelectComponent,
    MatFormField,
    MatInput,
    MatLabel,
    FormField,
    GenerateFormActionsComponent,
    ReferenceImagePanelComponent,
    SystemPromptSelectComponent,
    MatCardHeader,
    MatCardTitle,
    MatIconButton,
    MatIcon,
    OutputSettingsPanelComponent,
    ExampleChipsComponent,
  ],
  templateUrl: './generate-charactersheet-form.component.html',
  styleUrl: './generate-charactersheet-form.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GenerateCharactersheetFormComponent {
  private readonly promptSubmission = inject(PromptSubmissionService);
  private readonly messageService = inject(MessageService);

  readonly generateCharacterSheetModel = signal<GenerateCharacterSheetData>({
    prompt: '',
    model: '',
  });

  readonly generateForm = form(this.generateCharacterSheetModel);

  readonly loading = signal(false);
  readonly result = signal<CreateImageResponse | null>(null);

  readonly promptSaved = output<PromptRecord>();
  readonly formClosed = output<void>();

  readonly referenceImageSetting = signal<ReferenceImageSetting>({ enabled: false, media: [] });
  readonly selectedInstruction = signal<InstructionPrompt | undefined>(undefined);
  readonly outputSettings = signal<OutputSettings>({ aspectRatio: 'auto', resolution: 'auto' });

  private readonly formActions = viewChild.required(GenerateFormActionsComponent);

  protected readonly selectedProvider = computed(() => {
    const model = this.generateCharacterSheetModel().model;
    return MODEL_PROVIDERS.find((p) => p.models.some((m) => m.value === model));
  });

  readonly selectedProviderName = computed(() => this.selectedProvider()?.provider ?? '');

  readonly selectedModelOption = computed(() => {
    const model = this.generateCharacterSheetModel().model;
    return this.selectedProvider()?.models.find((m) => m.value === model);
  });

  readonly totalImageCount = computed(() => {
    const refSetting = this.referenceImageSetting();
    return refSetting.enabled ? refSetting.media.length : 0;
  });

  onReferenceImageSettingChange(setting: ReferenceImageSetting): void {
    this.referenceImageSetting.set(setting);
  }

  loadPrompt(record: PromptRecord) {
    this.generateCharacterSheetModel.set({
      prompt: record.request.prompt,
      model: record.request.model,
      instruction: record.request.instruction,
    });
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

  onExampleSelected(example: ExamplePrompt): void {
    this.generateCharacterSheetModel.update((data) => ({ ...data, prompt: example.prompt }));
  }

  onModelSelected(model: string) {
    this.generateCharacterSheetModel.update((data) => ({ ...data, model }));
    this.formActions().resetTimer();
  }

  onOutputSettingsChange(settings: OutputSettings): void {
    this.outputSettings.set(settings);
  }

  onInstructionSelected(instruction: InstructionPrompt): void {
    this.selectedInstruction.set(instruction);
    this.generateCharacterSheetModel.update((data) => ({
      ...data,
      instruction: instruction.prompt,
    }));
  }

  async onGenerateClicked() {
    const { prompt, model, instruction } = this.generateCharacterSheetModel();
    if (!prompt.trim() || !model) return;

    this.loading.set(true);

    try {
      const refSetting = this.referenceImageSetting();
      const mediaItems: MediaItem[] = [];
      if (refSetting.enabled && refSetting.media.length > 0) {
        mediaItems.push(...refSetting.media);
      }

      const { record, response } = await this.promptSubmission.submit({
        request: { prompt, model, instruction, outputSettings: this.outputSettings() },
        type: 'CHARACTER_SHEET',
        mediaItems,
        settings: {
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

  protected onFormClose() {
    this.formClosed.emit();
  }
}

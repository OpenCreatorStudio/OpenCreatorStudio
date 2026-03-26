import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatButtonToggle, MatButtonToggleGroup } from '@angular/material/button-toggle';
import {
  MAT_DIALOG_DATA,
  MatDialogActions,
  MatDialogClose,
  MatDialogContent,
  MatDialogTitle,
} from '@angular/material/dialog';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInput } from '@angular/material/input';
import { MatOption } from '@angular/material/core';
import { MatSelect } from '@angular/material/select';
import { MatTooltip } from '@angular/material/tooltip';
import {
  MODEL_PROVIDERS,
  ProviderName,
} from '../../services/image-generation/image-generation.models';
import { ProviderSettingsService } from '../../services/provider-settings.service';
import {
  DataStorageService,
  PROMPT_TYPE_LABELS,
  PromptType,
} from '../../services/data-storage.service';
import { ThemeMode, ThemeService } from '../../services/theme.service';
import { InstructionPrompt } from '../system-prompt-select/instruction-prompt.model';
import { ExamplePrompt } from '../example-chips/example-prompt.model';

export type SettingsSection =
  | 'provider'
  | 'appearance'
  | 'instructions'
  | 'examples'
  | 'import-export';

export interface SettingsDialogData {
  section?: SettingsSection;
}

interface SectionDef {
  key: SettingsSection;
  label: string;
  icon: string;
}

interface ProviderKeyEntry {
  provider: ProviderName;
  apiKey: string;
}

const PROVIDER_KEY_URLS: Record<ProviderName, string> = {
  Google: 'https://aistudio.google.com/apikey',
  OpenAI: 'https://platform.openai.com/api-keys',
  OpenRouter: 'https://openrouter.ai/settings/keys',
  Grok: 'https://console.x.ai/team/default/api-keys',
};

@Component({
  selector: 'app-settings-dialog',
  imports: [
    MatDialogTitle,
    MatDialogContent,
    MatDialogActions,
    MatButton,
    MatDialogClose,
    MatIcon,
    MatFormField,
    MatLabel,
    MatInput,
    MatOption,
    MatSelect,
    MatTooltip,
    MatIconButton,
    MatButtonToggle,
    MatButtonToggleGroup,
  ],
  templateUrl: './settings-dialog.component.html',
  styleUrl: './settings-dialog.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsDialogComponent {
  private readonly providerSettings = inject(ProviderSettingsService);
  private readonly dataStorage = inject(DataStorageService);
  readonly themeService = inject(ThemeService);
  private readonly data = inject<SettingsDialogData>(MAT_DIALOG_DATA, {
    optional: true,
  });

  readonly sections: SectionDef[] = [
    { key: 'provider', label: 'Provider', icon: 'cloud' },
    { key: 'appearance', label: 'Appearance', icon: 'palette' },
    { key: 'instructions', label: 'Instructions', icon: 'description' },
    { key: 'examples', label: 'Prompts', icon: 'lightbulb' },
    { key: 'import-export', label: 'Import / Export', icon: 'swap_horiz' },
  ];

  readonly activeSection = signal<SettingsSection>(this.data?.section ?? 'provider');
  readonly providerKeys = signal<ProviderKeyEntry[]>([]);
  readonly providerKeyUrls = PROVIDER_KEY_URLS;
  readonly instructionPrompts = signal<InstructionPrompt[]>([]);
  readonly editingPrompt = signal<InstructionPrompt | null>(null);
  readonly examplePrompts = signal<ExamplePrompt[]>([]);
  readonly editingExample = signal<ExamplePrompt | null>(null);
  readonly promptTypeLabels = PROMPT_TYPE_LABELS;
  readonly promptTypes = Object.keys(PROMPT_TYPE_LABELS) as PromptType[];

  constructor() {
    void this.loadProviderKeys();
    void this.loadInstructionPrompts();
    void this.loadExamplePrompts();
  }

  onThemeChange(mode: ThemeMode): void {
    this.themeService.setMode(mode);
  }

  async onApiKeyChange(provider: ProviderName, apiKey: string): Promise<void> {
    await this.providerSettings.saveSettings({ provider, apiKey });
    this.providerKeys.update((keys) =>
      keys.map((k) => (k.provider === provider ? { ...k, apiKey } : k)),
    );
  }

  addInstruction(): void {
    this.editingPrompt.set({
      id: crypto.randomUUID(),
      name: '',
      prompt: '',
      type: 'IMAGE_CREATE',
    });
  }

  editInstruction(prompt: InstructionPrompt): void {
    this.editingPrompt.set({ ...prompt });
  }

  cancelEdit(): void {
    this.editingPrompt.set(null);
  }

  onEditFieldChange(field: keyof InstructionPrompt, value: string): void {
    const current = this.editingPrompt();
    if (current) {
      this.editingPrompt.set({ ...current, [field]: value });
    }
  }

  async saveInstruction(): Promise<void> {
    const prompt = this.editingPrompt();
    if (!prompt || !prompt.name.trim() || !prompt.prompt.trim()) return;
    await this.dataStorage.saveInstructionPrompt(prompt);
    this.editingPrompt.set(null);
    await this.loadInstructionPrompts();
  }

  async deleteInstruction(id: string): Promise<void> {
    await this.dataStorage.deleteInstructionPrompt(id);
    await this.loadInstructionPrompts();
  }

  addExample(): void {
    this.editingExample.set({
      id: crypto.randomUUID(),
      title: '',
      prompt: '',
      type: 'IMAGE_CREATE',
    });
  }

  editExample(example: ExamplePrompt): void {
    this.editingExample.set({ ...example });
  }

  cancelExampleEdit(): void {
    this.editingExample.set(null);
  }

  onExampleFieldChange(field: keyof ExamplePrompt, value: string): void {
    const current = this.editingExample();
    if (current) {
      this.editingExample.set({ ...current, [field]: value });
    }
  }

  async saveExample(): Promise<void> {
    const example = this.editingExample();
    if (!example || !example.title.trim() || !example.prompt.trim()) return;
    await this.dataStorage.saveExamplePrompt(example);
    this.editingExample.set(null);
    await this.loadExamplePrompts();
  }

  async deleteExample(id: string): Promise<void> {
    await this.dataStorage.deleteExamplePrompt(id);
    await this.loadExamplePrompts();
  }

  private async loadProviderKeys(): Promise<void> {
    const saved = await this.providerSettings.getAllSettings();
    const entries: ProviderKeyEntry[] = MODEL_PROVIDERS.map(({ provider }) => {
      const existing = saved.find((s) => s.provider === provider);
      return { provider, apiKey: existing?.apiKey ?? '' };
    });
    this.providerKeys.set(entries);
  }

  private async loadInstructionPrompts(): Promise<void> {
    const prompts = await this.dataStorage.getAllInstructionPrompts();
    this.instructionPrompts.set(prompts);
  }

  private async loadExamplePrompts(): Promise<void> {
    const prompts = await this.dataStorage.getAllExamplePrompts();
    this.examplePrompts.set(prompts);
  }
}

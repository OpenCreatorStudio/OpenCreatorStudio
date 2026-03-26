import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  untracked,
  output,
  signal,
} from '@angular/core';
import {
  MatExpansionPanel,
  MatExpansionPanelHeader,
  MatExpansionPanelTitle,
} from '@angular/material/expansion';
import { MatFormField, MatLabel } from '@angular/material/input';
import { MatOption } from '@angular/material/core';
import { MatSelect } from '@angular/material/select';
import {
  AspectRatio,
  ImageResolution,
  ModelOption,
  OutputSettings,
  ProviderName,
} from '../../services/image-generation/image-generation.models';

interface LabeledOption<T extends string> {
  label: string;
  value: T;
}

interface ModelCapabilities {
  aspectRatios: AspectRatio[];
  resolutions: ImageResolution[];
}

const ALL_ASPECT_RATIO_LABELS: Record<AspectRatio, string> = {
  auto: 'Auto',
  '1:1': '1:1 Square',
  '2:3': '2:3 Portrait',
  '3:2': '3:2 Landscape',
  '3:4': '3:4 Portrait',
  '4:3': '4:3 Landscape',
  '4:5': '4:5 Portrait',
  '5:4': '5:4 Landscape',
  '9:16': '9:16 Tall',
  '16:9': '16:9 Wide',
  '21:9': '21:9 Ultra-wide',
  '1:4': '1:4 Narrow',
  '4:1': '4:1 Banner',
  '1:8': '1:8 Extra-narrow',
  '8:1': '8:1 Extra-wide',
  '2:1': '2:1 Banner',
  '1:2': '1:2 Tall',
};

const ALL_RESOLUTION_LABELS: Record<ImageResolution, string> = {
  auto: 'Auto',
  '0.5K': '0.5K',
  '1K': '1K',
  '2K': '2K',
  '4K': '4K',
};

// --- Reusable aspect ratio sets ---

const GEMINI_STANDARD_ASPECTS: AspectRatio[] = [
  '1:1',
  '2:3',
  '3:2',
  '3:4',
  '4:3',
  '4:5',
  '5:4',
  '9:16',
  '16:9',
  '21:9',
];

const GEMINI_EXTENDED_ASPECTS: AspectRatio[] = [
  ...GEMINI_STANDARD_ASPECTS,
  '1:4',
  '4:1',
  '1:8',
  '8:1',
];

const OPENAI_ASPECTS: AspectRatio[] = ['1:1', '3:2', '2:3'];

const GROK_ASPECTS: AspectRatio[] = [
  '1:1',
  '16:9',
  '9:16',
  '4:3',
  '3:4',
  '3:2',
  '2:3',
  '2:1',
  '1:2',
];

// --- Per-model capability map ---
// OpenAI maps resolution generically: 1K → low, 2K → medium, 4K → high

const MODEL_CAPABILITIES: Record<string, ModelCapabilities> = {
  // Google direct
  'gemini-3.1-flash-lite-preview': {
    aspectRatios: GEMINI_EXTENDED_ASPECTS,
    resolutions: ['0.5K', '1K', '2K', '4K'],
  },
  'gemini-2.5-flash-image': {
    aspectRatios: GEMINI_STANDARD_ASPECTS,
    resolutions: [],
  },
  'gemini-3-pro-image-preview': {
    aspectRatios: GEMINI_STANDARD_ASPECTS,
    resolutions: ['1K', '2K', '4K'],
  },

  // OpenAI direct (router maps 1K→low, 2K→medium, 4K→high)
  'gpt-image-1.5': {
    aspectRatios: OPENAI_ASPECTS,
    resolutions: ['1K', '2K', '4K'],
  },
  'gpt-image-1': {
    aspectRatios: OPENAI_ASPECTS,
    resolutions: ['1K', '2K', '4K'],
  },
  'gpt-image-1-mini': {
    aspectRatios: OPENAI_ASPECTS,
    resolutions: ['1K', '2K', '4K'],
  },

  // Grok
  'grok-imagine-image-pro': {
    aspectRatios: GROK_ASPECTS,
    resolutions: ['1K', '2K'],
  },
  'grok-imagine-image': {
    aspectRatios: GROK_ASPECTS,
    resolutions: ['1K', '2K'],
  },

  // OpenRouter
  'google/gemini-3.1-flash-image-preview': {
    aspectRatios: GEMINI_EXTENDED_ASPECTS,
    resolutions: ['0.5K', '1K', '2K', '4K'],
  },
  'google/gemini-3-pro-image-preview': {
    aspectRatios: GEMINI_STANDARD_ASPECTS,
    resolutions: ['1K', '2K', '4K'],
  },
  'google/gemini-2.5-flash-image-preview': {
    aspectRatios: GEMINI_STANDARD_ASPECTS,
    resolutions: [],
  },
  'openai/gpt-5-image': {
    aspectRatios: OPENAI_ASPECTS,
    resolutions: ['1K', '2K', '4K'],
  },
  'openai/gpt-5-image-mini': {
    aspectRatios: OPENAI_ASPECTS,
    resolutions: ['1K', '2K', '4K'],
  },
};

// Fallback for OpenRouter models not explicitly listed
const OPENROUTER_DEFAULT_CAPABILITIES: ModelCapabilities = {
  aspectRatios: GEMINI_STANDARD_ASPECTS,
  resolutions: ['1K', '2K', '4K'],
};

function getCapabilities(modelValue: string, provider: ProviderName): ModelCapabilities {
  const caps = MODEL_CAPABILITIES[modelValue];
  if (caps) return caps;
  if (provider === 'OpenRouter') return OPENROUTER_DEFAULT_CAPABILITIES;
  return { aspectRatios: ['1:1'], resolutions: [] };
}

function toLabeledOptions<T extends string>(
  values: T[],
  labels: Record<T, string>,
): LabeledOption<T>[] {
  return values.map((v) => ({ value: v, label: labels[v] }));
}

@Component({
  selector: 'app-output-settings-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MatExpansionPanel,
    MatExpansionPanelHeader,
    MatExpansionPanelTitle,
    MatFormField,
    MatLabel,
    MatOption,
    MatSelect,
  ],
  templateUrl: './output-settings-panel.component.html',
  styleUrl: './output-settings-panel.component.scss',
})
export class OutputSettingsPanelComponent {
  readonly provider = input<ProviderName>();
  readonly model = input<ModelOption>();
  readonly settings = input<OutputSettings>();
  readonly settingsChange = output<OutputSettings>();

  protected readonly selectedAspectRatio = signal<AspectRatio>('auto');
  protected readonly selectedResolution = signal<ImageResolution>('auto');

  private readonly capabilities = computed(() => {
    const m = this.model();
    const p = this.provider();
    if (!m || !p)
      return { aspectRatios: [] as AspectRatio[], resolutions: [] as ImageResolution[] };
    return getCapabilities(m.value, p);
  });

  protected readonly aspectRatioOptions = computed(() => {
    const caps = this.capabilities();
    const auto: LabeledOption<AspectRatio> = { value: 'auto', label: 'Auto' };
    return [auto, ...toLabeledOptions(caps.aspectRatios, ALL_ASPECT_RATIO_LABELS)];
  });

  protected readonly resolutionOptions = computed(() => {
    const caps = this.capabilities();
    if (caps.resolutions.length === 0) return [];
    const auto: LabeledOption<ImageResolution> = { value: 'auto', label: 'Auto' };
    return [auto, ...toLabeledOptions(caps.resolutions, ALL_RESOLUTION_LABELS)];
  });

  private readonly currentSettings = computed<OutputSettings>(() => ({
    aspectRatio: this.selectedAspectRatio(),
    resolution: this.selectedResolution(),
  }));

  constructor() {
    effect(() => {
      const s = this.settings();
      if (s) {
        this.selectedAspectRatio.set(s.aspectRatio);
        this.selectedResolution.set(s.resolution);
      }
    });

    effect(() => {
      const caps = this.capabilities();
      const currentAspect = untracked(() => this.selectedAspectRatio());
      const currentRes = untracked(() => this.selectedResolution());

      if (currentAspect !== 'auto' && !caps.aspectRatios.includes(currentAspect)) {
        this.selectedAspectRatio.set('auto');
      }
      if (currentRes !== 'auto' && !caps.resolutions.includes(currentRes)) {
        this.selectedResolution.set('auto');
      }
    });

    effect(() => {
      this.settingsChange.emit(this.currentSettings());
    });
  }

  protected onAspectRatioChange(value: AspectRatio): void {
    this.selectedAspectRatio.set(value);
  }

  protected onResolutionChange(value: ImageResolution): void {
    this.selectedResolution.set(value);
  }
}

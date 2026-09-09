export type AspectRatio =
  | 'auto'
  | '1:1'
  | '2:3'
  | '3:2'
  | '3:4'
  | '4:3'
  | '4:5'
  | '5:4'
  | '9:16'
  | '16:9'
  | '21:9'
  | '1:4'
  | '4:1'
  | '1:8'
  | '8:1'
  | '2:1'
  | '1:2';

export type ImageResolution = 'auto' | '0.5K' | '1K' | '2K' | '4K';

export interface OutputSettings {
  aspectRatio: AspectRatio;
  resolution: ImageResolution;
}

export interface CreateImageRequest {
  prompt: string;
  model: string;
  mediaList?: MediaReference[];
  instruction?: string;
  outputSettings?: OutputSettings;
}

export interface MediaReference {
  id: string;
  mimeType: string;
  base64Data: string;
}

export interface CreateImageResponse {
  mimeType: string;
  base64Data: string;
  text?: string;
  cost?: number;
}

export interface ModelOption {
  name: string;
  value: string;
}

export class ImageGenerationError extends Error {
  constructor(
    public readonly providerName: string,
    public readonly userMessage: string,
    public readonly errorBody?: string,
  ) {
    super(userMessage);
  }
}

export type ProviderName = 'Google' | 'OpenAI' | 'OpenRouter' | 'Grok';

export interface ModelProvider {
  provider: ProviderName;
  models: ModelOption[];
}

export const MODEL_PROVIDERS: ModelProvider[] = [
  {
    provider: 'Google',
    models: [
      { name: 'Gemini 3.1 Flash Lite', value: 'gemini-3.1-flash-lite-preview' },
      { name: 'Gemini 2.5 Flash Image', value: 'gemini-2.5-flash-image' },
      { name: 'Gemini 3 Pro Image', value: 'gemini-3-pro-image-preview' },
    ],
  },
  {
    provider: 'OpenAI',
    models: [
      { name: 'GPT Image 1.5', value: 'gpt-image-1.5' },
      { name: 'GPT Image 1', value: 'gpt-image-1' },
      { name: 'GPT Image 1 Mini', value: 'gpt-image-1-mini' },
    ],
  },
  {
    provider: 'Grok',
    models: [
      { name: 'Grok Imagine Image Pro', value: 'grok-imagine-image-pro' },
      { name: 'Grok Imagine Image', value: 'grok-imagine-image' },
    ],
  },
  {
    provider: 'OpenRouter',
    models: [
      { name: 'OpenAI: GPT Image 2.5 Sunburst', value: 'openai/gpt-image-2.5-sunburst' },
      { name: 'OpenAI: GPT Image 2.5 Flare', value: 'openai/gpt-image-2.5-flare' },
      { name: 'MicrosoftAI: MAI-Image-2.6', value: 'microsoft/mai-image-2.6' },
      { name: 'MicrosoftAI: MAI-Image-2.6 Flash', value: 'microsoft/mai-image-2.6-flash' },
      { name: 'Meta: Muse Image', value: 'meta/muse-image' },
      { name: 'Recraft: Recraft V4 Styles Pro', value: 'recraft/recraft-v4-styles-pro' },
      { name: 'Recraft: Recraft V4 Styles Vector', value: 'recraft/recraft-v4-styles-vector' },
      {
        name: 'Recraft: Recraft V4 Styles Pro Vector',
        value: 'recraft/recraft-v4-styles-pro-vector',
      },
      { name: 'Recraft: Recraft V4 Styles', value: 'recraft/recraft-v4-styles' },
      { name: 'ByteDance Seed: Seedream 5.0 Lite', value: 'bytedance-seed/seedream-5-0-lite' },
      { name: 'ByteDance Seed: Seedream 5.0 Pro', value: 'bytedance-seed/seedream-5-0-pro' },
      { name: 'xAI: Grok Imagine Image 2.0', value: 'x-ai/grok-imagine-image-2.0' },
      { name: 'Qwen: Qwen Image 3 Pro', value: 'qwen/qwen-image-3-pro' },
      { name: 'Qwen: Qwen Image 3', value: 'qwen/qwen-image-3' },
      { name: 'MicrosoftAI: MAI-Image-2.5 Pro', value: 'microsoft/mai-image-2.5-pro' },
      { name: 'Krea: Krea 2 Large', value: 'krea/krea-2-large' },
      { name: 'Krea: Krea 2 Medium', value: 'krea/krea-2-medium' },
      { name: 'Krea: Krea 2 Medium Turbo', value: 'krea/krea-2-medium-turbo' },
      {
        name: 'Google: Nano Banana 2 Lite (Gemini 3.1 Flash Lite Image)',
        value: 'google/gemini-3.1-flash-lite-image',
      },
      { name: 'OpenAI: GPT Image 2', value: 'openai/gpt-image-2' },
      { name: 'OpenAI: GPT Image 1 Mini', value: 'openai/gpt-image-1-mini' },
      { name: 'OpenAI: GPT Image 1', value: 'openai/gpt-image-1' },
      {
        name: 'Google: Nano Banana 2 (Gemini 3.1 Flash Image)',
        value: 'google/gemini-3.1-flash-image',
      },
      {
        name: 'Google: Nano Banana Pro (Gemini 3 Pro Image)',
        value: 'google/gemini-3-pro-image',
      },
      { name: 'Sourceful: Riverflow V2.5 Pro', value: 'sourceful/riverflow-v2.5-pro' },
      { name: 'Sourceful: Riverflow V2.5 Fast', value: 'sourceful/riverflow-v2.5-fast' },
      { name: 'MicrosoftAI: MAI-Image-2.5', value: 'microsoft/mai-image-2.5' },
      { name: 'SpaceXAI: Grok Imagine Image Quality', value: 'x-ai/grok-imagine-image-quality' },
      { name: 'Recraft: Recraft V4.1 Pro Vector', value: 'recraft/recraft-v4.1-pro-vector' },
      { name: 'Recraft: Recraft V4.1 Vector', value: 'recraft/recraft-v4.1-vector' },
      { name: 'Recraft: Recraft V4.1 Utility Pro', value: 'recraft/recraft-v4.1-utility-pro' },
      { name: 'Recraft: Recraft V4.1 Utility', value: 'recraft/recraft-v4.1-utility' },
      { name: 'Recraft: Recraft V4.1 Pro', value: 'recraft/recraft-v4.1-pro' },
      { name: 'Recraft: Recraft V4.1', value: 'recraft/recraft-v4.1' },
      { name: 'Recraft: Recraft V4 Pro Vector', value: 'recraft/recraft-v4-pro-vector' },
      { name: 'Recraft: Recraft V4 Vector', value: 'recraft/recraft-v4-vector' },
      { name: 'Recraft: Recraft V4 Pro', value: 'recraft/recraft-v4-pro' },
      { name: 'Recraft: Recraft V4', value: 'recraft/recraft-v4' },
      { name: 'Recraft: Recraft V3', value: 'recraft/recraft-v3' },
      { name: 'OpenAI: GPT-5.4 Image 2', value: 'openai/gpt-5.4-image-2' },
      {
        name: 'Google: Nano Banana 2 (Gemini 3.1 Flash Image Preview)',
        value: 'google/gemini-3.1-flash-image-preview',
      },
      { name: 'Sourceful: Riverflow V2 Pro', value: 'sourceful/riverflow-v2-pro' },
      { name: 'Sourceful: Riverflow V2 Fast', value: 'sourceful/riverflow-v2-fast' },
      { name: 'Black Forest Labs: FLUX.2 Klein 4B', value: 'black-forest-labs/flux.2-klein-4b' },
      { name: 'ByteDance Seed: Seedream 4.5', value: 'bytedance-seed/seedream-4.5' },
      { name: 'Black Forest Labs: FLUX.2 Max', value: 'black-forest-labs/flux.2-max' },
      { name: 'Black Forest Labs: FLUX.2 Flex', value: 'black-forest-labs/flux.2-flex' },
      { name: 'Black Forest Labs: FLUX.2 Pro', value: 'black-forest-labs/flux.2-pro' },
      {
        name: 'Google: Nano Banana Pro (Gemini 3 Pro Image Preview)',
        value: 'google/gemini-3-pro-image-preview',
      },
      { name: 'OpenAI: GPT-5 Image Mini', value: 'openai/gpt-5-image-mini' },
      { name: 'OpenAI: GPT-5 Image', value: 'openai/gpt-5-image' },
      {
        name: 'Google: Nano Banana (Gemini 2.5 Flash Image)',
        value: 'google/gemini-2.5-flash-image',
      },
    ],
  },
];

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
      { name: 'Gemini 3.1 Flash Image Preview', value: 'google/gemini-3.1-flash-image-preview' },
      { name: 'Gemini 3 Pro Image Preview', value: 'google/gemini-3-pro-image-preview' },
      { name: 'Gemini 2.5 Flash Image Preview', value: 'google/gemini-2.5-flash-image-preview' },
      { name: 'GPT-5 Image', value: 'openai/gpt-5-image' },
      { name: 'GPT-5 Image Mini', value: 'openai/gpt-5-image-mini' },
      { name: 'Seedream 4.5', value: 'bytedance-seed/seedream-4.5' },
      { name: 'FLUX.2 Max', value: 'black-forest-labs/flux.2-max' },
      { name: 'FLUX.2 Pro', value: 'black-forest-labs/flux.2-pro' },
      { name: 'FLUX.2 Flex', value: 'black-forest-labs/flux.2-flex' },
      { name: 'FLUX.2 Klein 4B', value: 'black-forest-labs/flux.2-klein-4b' },
      { name: 'Riverflow V2 Pro', value: 'sourceful/riverflow-v2-pro' },
      { name: 'Riverflow V2 Fast', value: 'sourceful/riverflow-v2-fast' },
      { name: 'Riverflow V2 Max Preview', value: 'sourceful/riverflow-v2-max-preview' },
      { name: 'Riverflow V2 Standard Preview', value: 'sourceful/riverflow-v2-standard-preview' },
      { name: 'Riverflow V2 Fast Preview', value: 'sourceful/riverflow-v2-fast-preview' },
    ],
  },
];

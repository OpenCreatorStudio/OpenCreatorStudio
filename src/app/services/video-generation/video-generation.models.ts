import { ModelOption, ProviderName } from '../image-generation/image-generation.models';

export type VideoAspectRatio = '1:1' | '16:9' | '9:16' | '4:3' | '3:4' | '3:2' | '2:3';
export type VideoResolution = '480p' | '720p' | '1080p' | '4k';

export interface CreateVideoRequest {
  prompt: string;
  model: string;
  aspectRatio?: VideoAspectRatio;
  resolution?: VideoResolution;
  duration?: number;
  image?: VideoMediaReference;
}

export interface VideoMediaReference {
  mimeType: string;
  base64Data: string;
}

export type VideoGenerationStatus = 'queued' | 'in_progress' | 'completed' | 'failed' | 'expired';

export interface VideoGenerationUpdate {
  status: VideoGenerationStatus;
  progress?: number;
  result?: CreateVideoResponse;
}

export interface CreateVideoResponse {
  videoUrl: string;
  mimeType: string;
  duration?: number;
}

export class VideoGenerationError extends Error {
  constructor(
    public readonly providerName: string,
    public readonly userMessage: string,
    public readonly errorBody?: string,
  ) {
    super(userMessage);
  }
}

export interface VideoModelProvider {
  provider: ProviderName;
  models: ModelOption[];
}

export const VIDEO_MODEL_PROVIDERS: VideoModelProvider[] = [
  {
    provider: 'Google',
    models: [
      { name: 'Veo 3.1', value: 'veo-3.1-generate-preview' },
      { name: 'Veo 3.1 Fast', value: 'veo-3.1-fast-generate-preview' },
      { name: 'Gemini Omni Flash', value: 'gemini-omni-1.1-flash' },
    ],
  },
  {
    provider: 'OpenAI',
    models: [
      { name: 'Sora 2', value: 'sora-2' },
      { name: 'Sora 2 Pro', value: 'sora-2-pro' },
    ],
  },
  {
    provider: 'OpenRouter',
    models: [
      { name: 'Google: Veo 3.1', value: 'google/veo-3.1' },
      { name: 'Google: Veo 3.1 Fast', value: 'google/veo-3.1-fast' },
      { name: 'Google: Veo 3.1 Lite', value: 'google/veo-3.1-lite' },
      { name: 'OpenAI: Sora 2 Pro', value: 'openai/sora-2-pro' },
      { name: 'ByteDance: Seedance 2.5', value: 'bytedance/seedance-2.5' },
      { name: 'ByteDance: Seedance 2.0', value: 'bytedance/seedance-2.0' },
      { name: 'ByteDance: Seedance 2.0 Fast', value: 'bytedance/seedance-2.0-fast' },
      { name: 'ByteDance: Seedance 2.0 Mini', value: 'bytedance/seedance-2.0-mini' },
      { name: 'Kling: Video v3.0 Pro', value: 'kwaivgi/kling-v3.0-pro' },
      { name: 'Kling: Video v3.0 Standard', value: 'kwaivgi/kling-v3.0-std' },
      { name: 'Kling: Video O1', value: 'kwaivgi/kling-video-o1' },
      { name: 'MiniMax: H3 Max', value: 'minimax/hailuo-3-max' },
      { name: 'MiniMax: H3', value: 'minimax/hailuo-3' },
      { name: 'MiniMax: Hailuo 2.3', value: 'minimax/hailuo-2.3' },
      { name: 'Alibaba: Wan 3.0 Prime', value: 'alibaba/wan-3.0-prime' },
      { name: 'Alibaba: Wan 3.0', value: 'alibaba/wan-3.0' },
      { name: 'Alibaba: Wan 2.7', value: 'alibaba/wan-2.7' },
      { name: 'Alibaba: HappyHorse 1.1', value: 'alibaba/happyhorse-1.1' },
      { name: 'Black Forest Labs: FLUX.3 Video', value: 'black-forest-labs/flux-3-video' },
      { name: 'Runway: Gen-4.5', value: 'runway/gen-4.5' },
      { name: 'xAI: Grok Imagine Video 1.5', value: 'x-ai/grok-imagine-video-1.5' },
      { name: 'xAI: Grok Imagine Video', value: 'x-ai/grok-imagine-video' },
    ],
  },
  // grok video API requires CORS to fetch the generated video. ToDo: Use proxy
  // {
  //   provider: 'Grok',
  //   models: [{ name: 'Grok Imagine Video', value: 'grok-imagine-video' }],
  // },
];

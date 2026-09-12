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
  // grok video API requires CORS to fetch the generated video. ToDo: Use proxy
  // {
  //   provider: 'Grok',
  //   models: [{ name: 'Grok Imagine Video', value: 'grok-imagine-video' }],
  // },
];

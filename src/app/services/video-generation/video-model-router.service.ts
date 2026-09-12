import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import {
  CreateVideoRequest,
  VIDEO_MODEL_PROVIDERS,
  VideoGenerationUpdate,
} from './video-generation.models';
import { GrokVideoService } from './grok-video.service';
import { GoogleVideoService } from './google-video.service';
import { OpenAiVideoService } from './openai-video.service';
import { OpenRouterVideoService } from './openrouter-video.service';
import { VideoGenerationProvider } from './video-generation-provider';
import { ProviderName } from '../image-generation/image-generation.models';

const MODEL_TO_PROVIDER = new Map<string, ProviderName>(
  VIDEO_MODEL_PROVIDERS.flatMap(({ provider, models }) =>
    models.map(({ value }) => [value, provider] as const),
  ),
);

@Injectable({
  providedIn: 'root',
})
export class VideoModelRouterService {
  private readonly providers: Record<string, VideoGenerationProvider> = {
    Google: inject(GoogleVideoService),
    OpenAI: inject(OpenAiVideoService),
    OpenRouter: inject(OpenRouterVideoService),
    Grok: inject(GrokVideoService),
  };

  generateVideo(request: CreateVideoRequest): Observable<VideoGenerationUpdate> {
    const provider = this.resolveProvider(request.model);
    return provider.generateVideo(request);
  }

  private resolveProvider(model: string): VideoGenerationProvider {
    const providerName = MODEL_TO_PROVIDER.get(model);
    if (!providerName) {
      throw new Error(`Unsupported video model: ${model}`);
    }
    const provider = this.providers[providerName];
    if (!provider) {
      throw new Error(`No video provider registered for: ${providerName}`);
    }
    return provider;
  }
}

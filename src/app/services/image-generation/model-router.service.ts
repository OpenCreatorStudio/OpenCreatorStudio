import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import {
  CreateImageRequest,
  CreateImageResponse,
  MODEL_PROVIDERS,
  ProviderName,
} from './image-generation.models';
import { GeminiImageService } from './gemini-image.service';
import { OpenAiImageService } from './openai-image.service';
import { OpenRouterImageService } from './openrouter-image.service';
import { GrokImageService } from './grok-image.service';
import { ImageGenerationProvider } from './image-generation-provider';

const MODEL_TO_PROVIDER = new Map<string, ProviderName>(
  MODEL_PROVIDERS.flatMap(({ provider, models }) =>
    models.map(({ value }) => [value, provider] as const),
  ),
);

@Injectable({
  providedIn: 'root',
})
export class ModelRouterService {
  private readonly providers: Record<ProviderName, ImageGenerationProvider> = {
    Google: inject(GeminiImageService),
    OpenAI: inject(OpenAiImageService),
    OpenRouter: inject(OpenRouterImageService),
    Grok: inject(GrokImageService),
  };

  generateImage(request: CreateImageRequest): Observable<CreateImageResponse> {
    const provider = this.resolveProvider(request.model);
    return provider.generateImage(request);
  }

  private resolveProvider(model: string): ImageGenerationProvider {
    const providerName = MODEL_TO_PROVIDER.get(model);
    if (!providerName) {
      throw new Error(`Unsupported model: ${model}`);
    }
    const provider = this.providers[providerName];
    if (!provider) {
      throw new Error(`No provider registered for: ${providerName}`);
    }
    return provider;
  }
}

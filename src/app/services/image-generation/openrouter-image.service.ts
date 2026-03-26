import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { catchError, from, map, Observable, switchMap } from 'rxjs';
import { ImageGenerationProvider } from './image-generation-provider';
import {
  CreateImageRequest,
  CreateImageResponse,
  ImageGenerationError,
  ProviderName,
} from './image-generation.models';
import { ProviderSettingsService } from '../provider-settings.service';

interface OpenRouterImage {
  type: 'image_url';
  image_url: { url: string };
}

interface OpenRouterMessage {
  role: string;
  content?: string;
  images?: OpenRouterImage[];
}

interface OpenRouterChoice {
  message: OpenRouterMessage;
}

interface OpenRouterApiResponse {
  choices?: OpenRouterChoice[];
  usage?: {
    cost?: number;
  };
  error?: {
    message: string;
    code?: number;
  };
}

/** Models that support both text and image output. */
const TEXT_AND_IMAGE_MODELS = new Set([
  'google/gemini-3.1-flash-image-preview',
  'google/gemini-3-pro-image-preview',
  'google/gemini-2.5-flash-image-preview',
  'openai/gpt-5-image',
  'openai/gpt-5-image-mini',
]);

@Injectable({
  providedIn: 'root',
})
export class OpenRouterImageService implements ImageGenerationProvider {
  readonly providerName: ProviderName = 'OpenRouter';
  private readonly displayName = 'OpenRouter';
  private readonly http = inject(HttpClient);
  private readonly providerSettings = inject(ProviderSettingsService);
  private readonly apiUrl = 'https://openrouter.ai/api/v1/chat/completions';

  generateImage(request: CreateImageRequest): Observable<CreateImageResponse> {
    return from(this.providerSettings.getApiKey(this.providerName)).pipe(
      switchMap((apiKey) => this.doGenerateImage(request, apiKey)),
    );
  }

  private doGenerateImage(
    request: CreateImageRequest,
    apiKey: string,
  ): Observable<CreateImageResponse> {
    const prompt = request.instruction
      ? `${request.instruction}\n\n${request.prompt}`
      : request.prompt;

    const content: unknown[] = [];

    if (request.mediaList) {
      for (const media of request.mediaList) {
        content.push({
          type: 'image_url',
          image_url: { url: `data:${media.mimeType};base64,${media.base64Data}` },
        });
      }
    }

    content.push({ type: 'text', text: prompt });

    const modalities = TEXT_AND_IMAGE_MODELS.has(request.model) ? ['image', 'text'] : ['image'];

    const body: Record<string, unknown> = {
      model: request.model,
      messages: [{ role: 'user', content }],
      modalities,
    };

    const imageConfig = this.buildImageConfig(request);
    if (imageConfig) {
      body['image_config'] = imageConfig;
    }

    return this.http
      .post<OpenRouterApiResponse>(this.apiUrl, body, {
        headers: { Authorization: `Bearer ${apiKey}` },
      })
      .pipe(
        catchError((error: HttpErrorResponse) => {
          throw this.mapHttpError(error);
        }),
        map((response) => this.mapResponse(response)),
      );
  }

  private buildImageConfig(request: CreateImageRequest): Record<string, string> | undefined {
    const settings = request.outputSettings;
    if (!settings) return undefined;
    const config: Record<string, string> = {};
    if (settings.aspectRatio && settings.aspectRatio !== 'auto') {
      config['aspect_ratio'] = settings.aspectRatio;
    }
    if (settings.resolution && settings.resolution !== 'auto') {
      config['image_size'] = settings.resolution;
    }
    return Object.keys(config).length > 0 ? config : undefined;
  }

  private mapResponse(response: OpenRouterApiResponse): CreateImageResponse {
    console.log('OpenRouter API response:', response);
    if (response.error) {
      throw new ImageGenerationError(this.displayName, response.error.message);
    }

    const message = response.choices?.[0]?.message;
    const image = message?.images?.[0];

    if (!image?.image_url?.url) {
      throw new ImageGenerationError(this.displayName, 'No image data in response.');
    }

    const dataUrl = image.image_url.url;
    const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/s);

    if (!match) {
      throw new ImageGenerationError(this.displayName, 'Unexpected image format in response.');
    }

    const cost = response.usage?.cost ?? 0;

    return {
      mimeType: match[1],
      base64Data: match[2],
      text: message?.content ?? undefined,
      cost: Math.round(cost * 1000) / 1000,
    };
  }

  private mapHttpError(error: HttpErrorResponse): ImageGenerationError {
    const rawBody = this.stringifyErrorBody(error.error);
    const body = error.error as OpenRouterApiResponse | undefined;
    if (body?.error) {
      return new ImageGenerationError(this.displayName, body.error.message, rawBody);
    }
    return new ImageGenerationError(this.displayName, `API error (${error.status})`, rawBody);
  }

  private stringifyErrorBody(body: unknown): string | undefined {
    if (body == null) return undefined;
    if (typeof body === 'string') return body;
    try {
      return JSON.stringify(body, null, 2);
    } catch {
      return String(body);
    }
  }
}

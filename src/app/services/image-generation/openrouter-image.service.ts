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

interface OpenRouterApiResponse {
  data?: {
    b64_json?: string;
    media_type?: string;
  }[];
  usage?: {
    cost?: number;
  };
  error?: {
    message: string;
    code?: number;
  };
}

@Injectable({
  providedIn: 'root',
})
export class OpenRouterImageService implements ImageGenerationProvider {
  readonly providerName: ProviderName = 'OpenRouter';
  private readonly displayName = 'OpenRouter';
  private readonly http = inject(HttpClient);
  private readonly providerSettings = inject(ProviderSettingsService);
  private readonly apiUrl = 'https://openrouter.ai/api/v1/images';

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

    const body: Record<string, unknown> = {
      model: request.model,
      prompt,
      n: 1,
    };

    if (request.mediaList?.length) {
      body['input_references'] = request.mediaList.map((media) => ({
        type: 'image_url',
        image_url: { url: `data:${media.mimeType};base64,${media.base64Data}` },
      }));
    }

    Object.assign(body, this.buildOutputParams(request));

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

  private buildOutputParams(request: CreateImageRequest): Record<string, string> {
    const settings = request.outputSettings;
    const params: Record<string, string> = {};
    if (settings?.aspectRatio && settings.aspectRatio !== 'auto') {
      params['aspect_ratio'] = settings.aspectRatio;
    }
    if (settings?.resolution && settings.resolution !== 'auto') {
      params['resolution'] = settings.resolution === '0.5K' ? '512' : settings.resolution;
    }
    return params;
  }

  private mapResponse(response: OpenRouterApiResponse): CreateImageResponse {
    console.log('OpenRouter API response:', response);
    if (response.error) {
      throw new ImageGenerationError(this.displayName, response.error.message);
    }

    const image = response.data?.[0];

    if (!image?.b64_json) {
      throw new ImageGenerationError(this.displayName, 'No image data in response.');
    }

    const cost = response.usage?.cost ?? 0;

    return {
      mimeType: image.media_type ?? 'image/png',
      base64Data: image.b64_json,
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

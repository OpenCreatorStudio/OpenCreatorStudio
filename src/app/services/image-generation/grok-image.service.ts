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

interface GrokImageResponse {
  data?: {
    b64_json?: string;
    url?: string;
    revised_prompt?: string;
  }[];
}

interface GrokErrorResponse {
  error?: {
    message: string;
    type: string;
    code: string;
  };
}

@Injectable({
  providedIn: 'root',
})
export class GrokImageService implements ImageGenerationProvider {
  readonly providerName: ProviderName = 'Grok';
  private readonly displayName = 'Grok';
  private readonly http = inject(HttpClient);
  private readonly providerSettings = inject(ProviderSettingsService);
  private readonly baseUrl = 'https://api.x.ai/v1';

  generateImage(request: CreateImageRequest): Observable<CreateImageResponse> {
    return from(this.providerSettings.getApiKey(this.providerName)).pipe(
      switchMap((apiKey) => {
        if (request.mediaList?.length) {
          return this.generateWithEdits(request, apiKey);
        }
        return this.generateWithPrompt(request, apiKey);
      }),
    );
  }

  private buildPrompt(request: CreateImageRequest): string {
    if (request.instruction) {
      return `${request.instruction}\n\n${request.prompt}`;
    }
    return request.prompt;
  }

  private buildOutputParams(request: CreateImageRequest): Record<string, string> {
    const params: Record<string, string> = {};
    const settings = request.outputSettings;
    if (settings?.aspectRatio && settings.aspectRatio !== 'auto') {
      params['aspect_ratio'] = settings.aspectRatio;
    }
    if (settings?.resolution && settings.resolution !== 'auto') {
      params['resolution'] = settings.resolution.toLowerCase();
    }
    return params;
  }

  private generateWithPrompt(
    request: CreateImageRequest,
    apiKey: string,
  ): Observable<CreateImageResponse> {
    const body = {
      model: request.model,
      prompt: this.buildPrompt(request),
      n: 1,
      response_format: 'b64_json',
      ...this.buildOutputParams(request),
    };

    return this.http
      .post<GrokImageResponse>(`${this.baseUrl}/images/generations`, body, {
        headers: { Authorization: `Bearer ${apiKey}` },
      })
      .pipe(
        catchError((error: HttpErrorResponse) => {
          throw this.mapHttpError(error);
        }),
        map((response) => this.mapResponse(response)),
      );
  }

  private generateWithEdits(
    request: CreateImageRequest,
    apiKey: string,
  ): Observable<CreateImageResponse> {
    const images = request.mediaList!.map((media) => ({
      type: 'image_url' as const,
      url: `data:${media.mimeType};base64,${media.base64Data}`,
    }));

    const body = {
      model: request.model,
      prompt: this.buildPrompt(request),
      n: 1,
      response_format: 'b64_json',
      images,
      ...this.buildOutputParams(request),
    };

    console.log('Grok edits request body:', body);

    return this.http
      .post<GrokImageResponse>(`${this.baseUrl}/images/edits`, body, {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
      })
      .pipe(
        catchError((error: HttpErrorResponse) => {
          throw this.mapHttpError(error);
        }),
        map((response) => this.mapResponse(response)),
      );
  }

  private mapResponse(response: GrokImageResponse): CreateImageResponse {
    const image = response.data?.[0];

    if (!image?.b64_json) {
      throw new ImageGenerationError(this.displayName, 'No image data in response.');
    }

    return {
      mimeType: 'image/png',
      base64Data: image.b64_json,
      text: image.revised_prompt,
    };
  }

  private mapHttpError(error: HttpErrorResponse): ImageGenerationError {
    const rawBody = this.stringifyErrorBody(error.error);
    const body = error.error as GrokErrorResponse | undefined;
    const apiError = body?.error;
    if (apiError) {
      return new ImageGenerationError(
        this.displayName,
        `${apiError.code} - ${apiError.message}`,
        rawBody,
      );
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

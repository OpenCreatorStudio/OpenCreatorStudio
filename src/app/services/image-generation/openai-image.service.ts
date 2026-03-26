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

interface OpenAiImageResponse {
  output_format?: 'png' | 'webp' | 'jpeg';
  data?: {
    b64_json?: string;
    revised_prompt?: string;
  }[];
}

interface OpenAiErrorResponse {
  error?: {
    message: string;
    type: string;
    code: string;
  };
}

@Injectable({
  providedIn: 'root',
})
export class OpenAiImageService implements ImageGenerationProvider {
  readonly providerName: ProviderName = 'OpenAI';
  private readonly displayName = 'OpenAI';
  private readonly http = inject(HttpClient);
  private readonly providerSettings = inject(ProviderSettingsService);
  private readonly generationsUrl = 'https://api.openai.com/v1/images/generations';
  private readonly editsUrl = 'https://api.openai.com/v1/images/edits';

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

  private mapAspectRatioToSize(aspectRatio: string | undefined): string {
    switch (aspectRatio) {
      case '3:2':
        return '1536x1024';
      case '2:3':
        return '1024x1536';
      default:
        return 'auto';
    }
  }

  private mapResolutionToQuality(resolution: string | undefined): string {
    switch (resolution) {
      case '1K':
        return 'low';
      case '2K':
        return 'medium';
      case '4K':
        return 'high';
      default:
        return 'auto';
    }
  }

  private generateWithPrompt(
    request: CreateImageRequest,
    apiKey: string,
  ): Observable<CreateImageResponse> {
    const body: Record<string, unknown> = {
      model: request.model,
      prompt: this.buildPrompt(request),
      n: 1,
      output_format: 'png',
      size: this.mapAspectRatioToSize(request.outputSettings?.aspectRatio),
      quality: this.mapResolutionToQuality(request.outputSettings?.resolution),
    };

    return this.http
      .post<OpenAiImageResponse>(this.generationsUrl, body, {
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
    const formData = new FormData();
    formData.append('model', request.model);
    formData.append('prompt', this.buildPrompt(request));
    formData.append('n', '1');
    formData.append('output_format', 'png');
    formData.append('size', this.mapAspectRatioToSize(request.outputSettings?.aspectRatio));
    formData.append('quality', this.mapResolutionToQuality(request.outputSettings?.resolution));

    for (const media of request.mediaList!) {
      const binary = atob(media.base64Data);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      const blob = new Blob([bytes], { type: media.mimeType });
      const ext = media.mimeType.split('/')[1] || 'png';
      formData.append('image[]', blob, `${media.id}.${ext}`);
    }

    return this.http
      .post<OpenAiImageResponse>(this.editsUrl, formData, {
        headers: { Authorization: `Bearer ${apiKey}` },
      })
      .pipe(
        catchError((error: HttpErrorResponse) => {
          throw this.mapHttpError(error);
        }),
        map((response) => this.mapResponse(response)),
      );
  }

  private mapResponse(response: OpenAiImageResponse): CreateImageResponse {
    const image = response.data?.[0];

    if (!image?.b64_json) {
      throw new ImageGenerationError(this.displayName, 'No image data in response.');
    }

    return {
      mimeType: `image/${response.output_format ?? 'png'}`,
      base64Data: image.b64_json,
      text: image.revised_prompt,
    };
  }

  private mapHttpError(error: HttpErrorResponse): ImageGenerationError {
    const rawBody = this.stringifyErrorBody(error.error);
    const body = error.error as OpenAiErrorResponse | undefined;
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

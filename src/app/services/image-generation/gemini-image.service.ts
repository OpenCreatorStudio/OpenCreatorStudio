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

interface GeminiCandidate {
  content?: {
    parts: Array<{ inlineData: { mimeType: string; data: string } } | { text: string }>;
  };
  finishReason?: string;
  finishMessage?: string;
}

interface GeminiApiResponse {
  candidates: GeminiCandidate[];
}

interface GeminiErrorResponse {
  error?: {
    code: number;
    message: string;
    status: string;
  };
}

@Injectable({
  providedIn: 'root',
})
export class GeminiImageService implements ImageGenerationProvider {
  readonly providerName: ProviderName = 'Google';
  private readonly displayName = 'Gemini';
  private readonly http = inject(HttpClient);
  private readonly providerSettings = inject(ProviderSettingsService);
  private readonly baseUrl = 'https://generativelanguage.googleapis.com/v1beta/models';

  generateImage(request: CreateImageRequest): Observable<CreateImageResponse> {
    return from(this.providerSettings.getApiKey(this.providerName)).pipe(
      switchMap((apiKey) => this.doGenerateImage(request, apiKey)),
    );
  }

  private doGenerateImage(
    request: CreateImageRequest,
    apiKey: string,
  ): Observable<CreateImageResponse> {
    const url = `${this.baseUrl}/${request.model}:generateContent?key=${apiKey}`;

    const parts: Record<string, unknown>[] = [];
    if (request.mediaList) {
      for (const media of request.mediaList) {
        parts.push({ inlineData: { mimeType: media.mimeType, data: media.base64Data } });
      }
    }

    // Note: Gemini API follows instructions better if it is in the prompt rather than the system_instruction.
    const prompt = request.instruction
      ? `${request.instruction}\n\n${request.prompt}`
      : request.prompt;
    parts.push({ text: prompt });

    const generationConfig: Record<string, unknown> = { responseModalities: ['IMAGE'] };
    const imageConfig = this.buildImageConfig(request);
    if (imageConfig) {
      generationConfig['imageConfig'] = imageConfig;
    }

    const body = {
      contents: [{ parts }],
      generationConfig,
    };

    console.log('Gemini request body:', body);

    return this.http.post<GeminiApiResponse>(url, body).pipe(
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
      config['aspectRatio'] = settings.aspectRatio;
    }
    if (settings.resolution && settings.resolution !== 'auto') {
      config['imageSize'] = settings.resolution;
    }
    return Object.keys(config).length > 0 ? config : undefined;
  }

  private mapResponse(response: GeminiApiResponse): CreateImageResponse {
    const candidate = response.candidates[0];
    const finishReason = candidate.finishReason;

    if (!candidate.content?.parts) {
      const message = candidate.finishMessage ?? finishReason ?? 'No image was generated.';
      throw new ImageGenerationError(this.displayName, message);
    }

    const parts = candidate.content.parts;
    let mimeType = '';
    let base64Data = '';
    let text: string | undefined;

    for (const part of parts) {
      if ('inlineData' in part) {
        mimeType = part.inlineData.mimeType;
        base64Data = part.inlineData.data;
      } else if ('text' in part) {
        text = part.text;
      }
    }

    if (!base64Data) {
      throw new ImageGenerationError(
        this.displayName,
        candidate.finishMessage ?? candidate.finishReason ?? 'No image data in response.',
      );
    }

    return { mimeType, base64Data, text };
  }

  private mapHttpError(error: HttpErrorResponse): ImageGenerationError {
    const rawBody = this.stringifyErrorBody(error.error);
    const body = error.error as GeminiErrorResponse | undefined;
    const apiError = body?.error;
    if (apiError) {
      return new ImageGenerationError(
        this.displayName,
        `${apiError.status} - ${apiError.message}`,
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

import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { catchError, from, Observable, switchMap, timer, map, takeWhile, tap } from 'rxjs';
import { VideoGenerationProvider } from './video-generation-provider';
import {
  CreateVideoRequest,
  VideoGenerationError,
  VideoGenerationUpdate,
  VideoResolution,
} from './video-generation.models';
import { ProviderSettingsService } from '../provider-settings.service';
import { ProviderName } from '../image-generation/image-generation.models';

interface OpenAiVideoCreateResponse {
  id: string;
  status: 'queued' | 'in_progress' | 'completed' | 'failed';
  progress?: number;
}

interface OpenAiVideoPollResponse {
  id: string;
  status: 'queued' | 'in_progress' | 'completed' | 'failed';
  progress?: number;
  error?: {
    message: string;
  };
}

interface OpenAiErrorResponse {
  error?: {
    message: string;
    type: string;
    code: string;
  };
}

const POLL_INTERVAL_MS = 1000;

@Injectable({
  providedIn: 'root',
})
export class OpenAiVideoService implements VideoGenerationProvider {
  readonly providerName: ProviderName = 'OpenAI';
  private readonly displayName = 'OpenAI Sora';
  private readonly http = inject(HttpClient);
  private readonly providerSettings = inject(ProviderSettingsService);
  private readonly baseUrl = 'https://api.openai.com/v1';

  generateVideo(request: CreateVideoRequest): Observable<VideoGenerationUpdate> {
    return from(this.providerSettings.getApiKey(this.providerName)).pipe(
      switchMap((apiKey) => this.startAndPoll(request, apiKey)),
    );
  }

  private startAndPoll(
    request: CreateVideoRequest,
    apiKey: string,
  ): Observable<VideoGenerationUpdate> {
    return this.startGeneration(request, apiKey).pipe(
      switchMap((createResponse) => this.pollUntilDone(createResponse.id, apiKey)),
    );
  }

  private startGeneration(
    request: CreateVideoRequest,
    apiKey: string,
  ): Observable<OpenAiVideoCreateResponse> {
    const headers: Record<string, string> = {
      Authorization: `Bearer ${apiKey}`,
    };

    if (request.image) {
      return from(
        this.resizeImageToSupportedSize(request.image.base64Data, request.image.mimeType),
      ).pipe(
        switchMap(({ dataUri, size }) => {
          const body: Record<string, unknown> = {
            model: request.model,
            prompt: request.prompt,
            size,
            input_reference: { image_url: dataUri },
          };
          if (request.duration) {
            body['seconds'] = String(request.duration);
          }

          headers['Content-Type'] = 'application/json';
          return this.http
            .post<OpenAiVideoCreateResponse>(`${this.baseUrl}/videos`, body, { headers })
            .pipe(
              catchError((error: HttpErrorResponse) => {
                throw this.mapHttpError(error);
              }),
            );
        }),
      );
    }

    headers['Content-Type'] = 'application/json';
    const body: Record<string, unknown> = {
      model: request.model,
      prompt: request.prompt,
    };
    if (request.duration) {
      body['seconds'] = String(request.duration);
    }
    if (request.aspectRatio) {
      body['size'] = this.mapAspectRatioToSize(request.aspectRatio, request.resolution);
    }

    return this.http
      .post<OpenAiVideoCreateResponse>(`${this.baseUrl}/videos`, body, { headers })
      .pipe(
        catchError((error: HttpErrorResponse) => {
          throw this.mapHttpError(error);
        }),
      );
  }

  private resizeImageToSupportedSize(
    base64Data: string,
    mimeType: string,
  ): Promise<{ dataUri: string; size: string }> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const size = this.mapDimensionsToSupportedSize(img.naturalWidth, img.naturalHeight);
        const [targetW, targetH] = size.split('x').map(Number);
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d')!;
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const outputMime = mimeType === 'image/png' ? 'image/png' : 'image/jpeg';
        const dataUri = canvas.toDataURL(outputMime, 0.92);
        resolve({ dataUri, size });
      };
      img.onerror = () =>
        reject(new VideoGenerationError(this.displayName, 'Failed to load image for resizing.'));
      img.src = `data:${mimeType};base64,${base64Data}`;
    });
  }

  private pollUntilDone(videoId: string, apiKey: string): Observable<VideoGenerationUpdate> {
    const headers = { Authorization: `Bearer ${apiKey}` };

    return timer(0, POLL_INTERVAL_MS).pipe(
      switchMap(() =>
        this.http.get<OpenAiVideoPollResponse>(`${this.baseUrl}/videos/${videoId}`, { headers }),
      ),
      map((response) => this.mapPollToUpdate(response)),
      tap((update) => {
        if (update.status === 'failed') {
          throw new VideoGenerationError(this.displayName, 'Video generation failed.');
        }
      }),
      takeWhile((update) => update.status !== 'completed', true),
      switchMap((update) => {
        if (update.status === 'completed') {
          return this.downloadVideo(videoId, apiKey).pipe(
            map((blobUrl) => ({
              ...update,
              result: { videoUrl: blobUrl, mimeType: 'video/mp4' },
            })),
          );
        }
        return [update];
      }),
    );
  }

  private downloadVideo(videoId: string, apiKey: string): Observable<string> {
    return this.http
      .get(`${this.baseUrl}/videos/${videoId}/content`, {
        headers: { Authorization: `Bearer ${apiKey}` },
        responseType: 'blob',
      })
      .pipe(
        map((blob) => URL.createObjectURL(blob)),
        catchError((error: HttpErrorResponse) => {
          throw this.mapHttpError(error);
        }),
      );
  }

  private mapPollToUpdate(response: OpenAiVideoPollResponse): VideoGenerationUpdate {
    if (response.status === 'failed') {
      return { status: 'failed' };
    }
    if (response.status === 'completed') {
      return {
        status: 'completed',
        progress: 100,
        result: { videoUrl: '', mimeType: 'video/mp4' },
      };
    }
    return {
      status: response.status === 'queued' ? 'queued' : 'in_progress',
      progress: response.progress,
    };
  }

  private mapDimensionsToSupportedSize(width: number, height: number): string {
    return width >= height ? '1280x720' : '720x1280';
  }

  private mapAspectRatioToSize(aspectRatio: string, resolution?: VideoResolution): string {
    const is1080 = resolution === '1080p';
    switch (aspectRatio) {
      case '16:9':
        return is1080 ? '1920x1080' : '1280x720';
      case '9:16':
        return is1080 ? '1080x1920' : '720x1280';
      case '1:1':
        return is1080 ? '1080x1080' : '720x720';
      default:
        return '1280x720';
    }
  }

  private mapHttpError(error: HttpErrorResponse): VideoGenerationError {
    const rawBody = this.stringifyErrorBody(error.error);
    const body = error.error as OpenAiErrorResponse | undefined;
    const apiError = body?.error;
    if (apiError) {
      return new VideoGenerationError(
        this.displayName,
        `${apiError.code} - ${apiError.message}`,
        rawBody,
      );
    }
    return new VideoGenerationError(this.displayName, `API error (${error.status})`, rawBody);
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

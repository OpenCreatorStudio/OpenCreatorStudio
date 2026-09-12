import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { catchError, from, Observable, switchMap, timer, map, takeWhile } from 'rxjs';
import { VideoGenerationProvider } from './video-generation-provider';
import {
  CreateVideoRequest,
  VideoGenerationError,
  VideoGenerationUpdate,
} from './video-generation.models';
import { ProviderSettingsService } from '../provider-settings.service';
import { ProviderName } from '../image-generation/image-generation.models';

type OpenRouterJobStatus =
  | 'pending'
  | 'in_progress'
  | 'completed'
  | 'failed'
  | 'cancelled'
  | 'expired';

interface OpenRouterVideoJobResponse {
  id: string;
  polling_url: string;
  status: OpenRouterJobStatus;
  error?: string;
  unsigned_urls?: string[];
}

interface OpenRouterErrorResponse {
  error?: {
    code: number;
    message: string;
  };
}

const POLL_INTERVAL_MS = 5000;

@Injectable({
  providedIn: 'root',
})
export class OpenRouterVideoService implements VideoGenerationProvider {
  readonly providerName: ProviderName = 'OpenRouter';
  private readonly displayName = 'OpenRouter';
  private readonly http = inject(HttpClient);
  private readonly providerSettings = inject(ProviderSettingsService);
  private readonly baseUrl = 'https://openrouter.ai/api/v1';

  generateVideo(request: CreateVideoRequest): Observable<VideoGenerationUpdate> {
    return from(this.providerSettings.getApiKey(this.providerName)).pipe(
      switchMap((apiKey) =>
        this.startGeneration(request, apiKey).pipe(
          switchMap((job) => this.pollUntilDone(job.id, apiKey)),
        ),
      ),
    );
  }

  private startGeneration(
    request: CreateVideoRequest,
    apiKey: string,
  ): Observable<OpenRouterVideoJobResponse> {
    const body: Record<string, unknown> = {
      model: request.model,
      prompt: request.prompt,
    };
    if (request.image) {
      body['input_references'] = [
        {
          type: 'image_url',
          image_url: { url: `data:${request.image.mimeType};base64,${request.image.base64Data}` },
        },
      ];
    }
    if (request.aspectRatio) {
      body['aspect_ratio'] = request.aspectRatio;
    }
    if (request.resolution) {
      body['resolution'] = request.resolution;
    }
    if (request.duration) {
      body['duration'] = request.duration;
    }

    return this.http
      .post<OpenRouterVideoJobResponse>(`${this.baseUrl}/videos`, body, {
        headers: this.headers(apiKey),
      })
      .pipe(
        catchError((error: HttpErrorResponse) => {
          throw this.mapHttpError(error);
        }),
      );
  }

  private pollUntilDone(jobId: string, apiKey: string): Observable<VideoGenerationUpdate> {
    const headers = this.headers(apiKey);

    return timer(0, POLL_INTERVAL_MS).pipe(
      switchMap(() =>
        this.http.get<OpenRouterVideoJobResponse>(`${this.baseUrl}/videos/${jobId}`, { headers }),
      ),
      map((job) => this.mapJobToUpdate(job)),
      takeWhile((update) => update.status !== 'completed', true),
      switchMap((update) => {
        if (update.status === 'completed') {
          // The content URL is not presigned, so it must be fetched with the API key
          return this.downloadVideo(jobId, apiKey).pipe(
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

  private mapJobToUpdate(job: OpenRouterVideoJobResponse): VideoGenerationUpdate {
    switch (job.status) {
      case 'completed':
        return { status: 'completed', progress: 100 };
      case 'failed':
      case 'cancelled':
      case 'expired':
        throw new VideoGenerationError(
          this.displayName,
          job.error ?? `Video generation ${job.status}.`,
        );
      case 'pending':
        return { status: 'queued' };
      default:
        return { status: 'in_progress' };
    }
  }

  private downloadVideo(jobId: string, apiKey: string): Observable<string> {
    return this.http
      .get(`${this.baseUrl}/videos/${jobId}/content`, {
        headers: this.headers(apiKey),
        responseType: 'blob',
      })
      .pipe(
        map((blob) => URL.createObjectURL(blob)),
        catchError((error: HttpErrorResponse) => {
          throw this.mapHttpError(error);
        }),
      );
  }

  private headers(apiKey: string): Record<string, string> {
    return { Authorization: `Bearer ${apiKey}` };
  }

  private mapHttpError(error: HttpErrorResponse): VideoGenerationError {
    const rawBody = this.stringifyErrorBody(error.error);
    const body = error.error as OpenRouterErrorResponse | undefined;
    if (body?.error) {
      return new VideoGenerationError(this.displayName, body.error.message, rawBody);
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

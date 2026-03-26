import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { catchError, from, Observable, switchMap, timer, map, takeWhile, tap, last } from 'rxjs';
import { VideoGenerationProvider } from './video-generation-provider';
import {
  CreateVideoRequest,
  VideoGenerationError,
  VideoGenerationUpdate,
} from './video-generation.models';
import { ProviderSettingsService } from '../provider-settings.service';
import { ProviderName } from '../image-generation/image-generation.models';

interface GrokVideoStartResponse {
  request_id: string;
}

interface GrokVideoPollResponse {
  status: 'pending' | 'done' | 'expired' | 'failed';
  video?: {
    url: string;
    duration: number;
    respect_moderation: boolean;
  };
  model?: string;
}

interface GrokErrorResponse {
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
export class GrokVideoService implements VideoGenerationProvider {
  readonly providerName: ProviderName = 'Grok';
  private readonly displayName = 'Grok';
  private readonly http = inject(HttpClient);
  private readonly providerSettings = inject(ProviderSettingsService);
  private readonly baseUrl = 'https://api.x.ai/v1';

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
      switchMap((startResponse) => this.pollUntilDone(startResponse.request_id, apiKey)),
    );
  }

  private startGeneration(
    request: CreateVideoRequest,
    apiKey: string,
  ): Observable<GrokVideoStartResponse> {
    const body: Record<string, unknown> = {
      model: request.model,
      prompt: request.prompt,
    };
    if (request.duration) {
      body['duration'] = request.duration;
    }
    if (request.aspectRatio) {
      body['aspect_ratio'] = request.aspectRatio;
    }
    if (request.resolution) {
      body['resolution'] = request.resolution;
    }
    if (request.image) {
      body['image'] = {
        url: `data:${request.image.mimeType};base64,${request.image.base64Data}`,
      };
    }

    return this.http
      .post<GrokVideoStartResponse>(`${this.baseUrl}/videos/generations`, body, {
        headers: { Authorization: `Bearer ${apiKey}` },
      })
      .pipe(
        catchError((error: HttpErrorResponse) => {
          throw this.mapHttpError(error);
        }),
      );
  }

  private pollUntilDone(requestId: string, apiKey: string): Observable<VideoGenerationUpdate> {
    return timer(0, POLL_INTERVAL_MS).pipe(
      switchMap(() =>
        this.http.get<GrokVideoPollResponse>(`${this.baseUrl}/videos/${requestId}`, {
          headers: { Authorization: `Bearer ${apiKey}` },
        }),
      ),
      map((response) => this.mapPollResponse(response)),
      tap((update) => {
        if (update.status === 'failed') {
          throw new VideoGenerationError(this.displayName, 'Video generation failed.');
        }
        if (update.status === 'expired') {
          throw new VideoGenerationError(this.displayName, 'Video generation request expired.');
        }
      }),
      takeWhile((update) => update.status !== 'completed', true),
    );
  }

  private mapPollResponse(response: GrokVideoPollResponse): VideoGenerationUpdate {
    if (response.status === 'done' && response.video) {
      return {
        status: 'completed',
        progress: 100,
        result: {
          videoUrl: response.video.url,
          mimeType: 'video/mp4',
          duration: response.video.duration,
        },
      };
    }
    if (response.status === 'expired') {
      return { status: 'expired' };
    }
    if (response.status === 'failed') {
      return { status: 'failed' };
    }
    return { status: 'in_progress' };
  }

  private mapHttpError(error: HttpErrorResponse): VideoGenerationError {
    const rawBody = this.stringifyErrorBody(error.error);
    const body = error.error as GrokErrorResponse | undefined;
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

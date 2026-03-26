import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { catchError, from, Observable, switchMap, timer, map, takeWhile, tap } from 'rxjs';
import { VideoGenerationProvider } from './video-generation-provider';
import {
  CreateVideoRequest,
  VideoGenerationError,
  VideoGenerationUpdate,
} from './video-generation.models';
import { ProviderSettingsService } from '../provider-settings.service';
import { ProviderName } from '../image-generation/image-generation.models';

interface GoogleVideoStartResponse {
  name: string;
  done?: boolean;
}

interface GoogleVideoGeneratedSample {
  video: {
    uri: string;
  };
}

interface GoogleVideoPollResponse {
  name: string;
  done?: boolean;
  response?: {
    generateVideoResponse: {
      generatedSamples: GoogleVideoGeneratedSample[];
    };
  };
  error?: {
    code: number;
    message: string;
    status: string;
  };
}

interface GoogleErrorResponse {
  error?: {
    code: number;
    message: string;
    status: string;
  };
}

const POLL_INTERVAL_MS = 1000;

@Injectable({
  providedIn: 'root',
})
export class GoogleVideoService implements VideoGenerationProvider {
  readonly providerName: ProviderName = 'Google';
  private readonly displayName = 'Google Veo';
  private readonly http = inject(HttpClient);
  private readonly providerSettings = inject(ProviderSettingsService);
  private readonly baseUrl = 'https://generativelanguage.googleapis.com/v1beta';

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
      switchMap((startResponse) => this.pollUntilDone(startResponse.name, apiKey)),
    );
  }

  private startGeneration(
    request: CreateVideoRequest,
    apiKey: string,
  ): Observable<GoogleVideoStartResponse> {
    const url = `${this.baseUrl}/models/${request.model}:predictLongRunning?key=${apiKey}`;

    const instance: Record<string, unknown> = {
      prompt: request.prompt,
    };
    if (request.image) {
      instance['referenceImages'] = [
        {
          image: {
            bytesBase64Encoded: request.image.base64Data,
            mimeType: request.image.mimeType,
          },
          referenceType: 'asset',
        },
      ];
    }

    const parameters: Record<string, unknown> = {};
    if (request.aspectRatio) {
      parameters['aspectRatio'] = request.aspectRatio;
    }
    if (request.resolution) {
      parameters['resolution'] = request.resolution;
    }
    if (request.duration) {
      parameters['durationSeconds'] = String(request.duration);
    }

    const body: Record<string, unknown> = {
      instances: [instance],
    };
    if (Object.keys(parameters).length > 0) {
      body['parameters'] = parameters;
    }

    return this.http.post<GoogleVideoStartResponse>(url, body).pipe(
      catchError((error: HttpErrorResponse) => {
        throw this.mapHttpError(error);
      }),
    );
  }

  private pollUntilDone(operationName: string, apiKey: string): Observable<VideoGenerationUpdate> {
    const pollUrl = `${this.baseUrl}/${operationName}?key=${apiKey}`;

    return timer(0, POLL_INTERVAL_MS).pipe(
      switchMap(() => this.http.get<GoogleVideoPollResponse>(pollUrl)),
      map((response) => this.mapPollResponse(response, apiKey)),
      tap((update) => {
        if (update.status === 'failed') {
          throw new VideoGenerationError(this.displayName, 'Video generation failed.');
        }
      }),
      takeWhile((update) => update.status !== 'completed', true),
    );
  }

  private mapPollResponse(
    response: GoogleVideoPollResponse,
    apiKey: string,
  ): VideoGenerationUpdate {
    if (response.error) {
      return { status: 'failed' };
    }

    if (response.done && response.response) {
      const sample = response.response.generateVideoResponse.generatedSamples[0];
      if (!sample) {
        return { status: 'failed' };
      }
      // Append API key to the download URI
      const videoUri = sample.video.uri.includes('?')
        ? `${sample.video.uri}&key=${apiKey}`
        : `${sample.video.uri}?key=${apiKey}`;
      return {
        status: 'completed',
        progress: 100,
        result: {
          videoUrl: videoUri,
          mimeType: 'video/mp4',
        },
      };
    }

    return { status: 'in_progress' };
  }

  private mapHttpError(error: HttpErrorResponse): VideoGenerationError {
    const rawBody = this.stringifyErrorBody(error.error);
    const body = error.error as GoogleErrorResponse | undefined;
    const apiError = body?.error;
    if (apiError) {
      return new VideoGenerationError(
        this.displayName,
        `${apiError.status} - ${apiError.message}`,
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

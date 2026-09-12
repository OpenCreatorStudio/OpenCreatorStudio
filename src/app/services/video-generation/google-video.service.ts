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

interface GoogleInteractionContent {
  type: string;
  mime_type?: string;
  uri?: string;
  data?: string;
}

interface GoogleInteractionResponse {
  id: string;
  status: string;
  steps?: { type: string; content: GoogleInteractionContent[] }[];
}

interface GoogleFileResponse {
  state: 'PROCESSING' | 'ACTIVE' | 'FAILED';
}

interface GoogleErrorResponse {
  error?: {
    code: number;
    message: string;
    status: string;
  };
}

const POLL_INTERVAL_MS = 1000;
const OMNI_MODEL_PREFIX = 'gemini-omni';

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
    if (request.model.startsWith(OMNI_MODEL_PREFIX)) {
      return this.generateViaInteractions(request, apiKey);
    }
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

  /**
   * Gemini Omni models use the Interactions API instead of predictLongRunning.
   * The video is requested with URI delivery and the file is polled until it is ACTIVE.
   */
  private generateViaInteractions(
    request: CreateVideoRequest,
    apiKey: string,
  ): Observable<VideoGenerationUpdate> {
    const url = `${this.baseUrl}/interactions?key=${apiKey}`;

    const input: Record<string, unknown>[] = [];
    if (request.image) {
      input.push({
        type: 'image',
        data: request.image.base64Data,
        mime_type: request.image.mimeType,
      });
    }
    input.push({ type: 'text', text: request.prompt });

    const responseFormat: Record<string, unknown> = { type: 'video', delivery: 'uri' };
    if (request.aspectRatio) {
      responseFormat['aspect_ratio'] = request.aspectRatio;
    }
    if (request.resolution) {
      responseFormat['resolution'] = request.resolution;
    }

    const body = {
      model: request.model,
      input,
      response_format: responseFormat,
    };

    return this.http.post<GoogleInteractionResponse>(url, body).pipe(
      catchError((error: HttpErrorResponse) => {
        throw this.mapHttpError(error);
      }),
      switchMap((response) => this.pollFileUntilActive(this.extractVideoUri(response), apiKey)),
    );
  }

  private extractVideoUri(response: GoogleInteractionResponse): string {
    const video = response.steps
      ?.filter((step) => step.type === 'model_output')
      .flatMap((step) => step.content)
      .find((content) => content.type === 'video' && content.uri);
    if (!video?.uri) {
      throw new VideoGenerationError(this.displayName, 'No video returned by the model.');
    }
    return video.uri;
  }

  private pollFileUntilActive(videoUri: string, apiKey: string): Observable<VideoGenerationUpdate> {
    const fileId = videoUri.match(/files\/([^/:?]+)/)?.[1];
    if (!fileId) {
      throw new VideoGenerationError(this.displayName, 'Unexpected video URI returned.');
    }
    const fileUrl = `${this.baseUrl}/files/${fileId}?key=${apiKey}`;
    const downloadUrl = `${this.baseUrl}/files/${fileId}:download?alt=media&key=${apiKey}`;

    return timer(0, POLL_INTERVAL_MS).pipe(
      switchMap(() => this.http.get<GoogleFileResponse>(fileUrl)),
      map((file): VideoGenerationUpdate => {
        if (file.state === 'FAILED') {
          throw new VideoGenerationError(this.displayName, 'Video generation failed.');
        }
        if (file.state === 'ACTIVE') {
          return {
            status: 'completed',
            progress: 100,
            result: { videoUrl: downloadUrl, mimeType: 'video/mp4' },
          };
        }
        return { status: 'in_progress' };
      }),
      takeWhile((update) => update.status !== 'completed', true),
    );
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

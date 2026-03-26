import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ModelRouterService } from './image-generation/model-router.service';
import {
  CreateImageRequest,
  CreateImageResponse,
} from './image-generation/image-generation.models';
import { MediaStorageService } from './media-storage.service';
import {
  DataStorageService,
  MediaItem,
  PromptRecord,
  PromptSettings,
  PromptType,
} from './data-storage.service';
import { MediaResolverService } from './media-resolver.service';

export interface SubmissionRequest {
  request: CreateImageRequest;
  type: PromptType;
  mediaItems: MediaItem[];
  settings?: PromptSettings;
  fromPromptId?: string;
}

export interface SubmissionResult {
  record: PromptRecord;
  response: CreateImageResponse;
}

@Injectable({
  providedIn: 'root',
})
export class PromptSubmissionService {
  private readonly modelRouter = inject(ModelRouterService);
  private readonly mediaStorage = inject(MediaStorageService);
  private readonly dataStorage = inject(DataStorageService);
  private readonly mediaResolver = inject(MediaResolverService);

  async submit(submission: SubmissionRequest): Promise<SubmissionResult> {
    const { request, type, mediaItems, settings, fromPromptId } = submission;

    if (mediaItems.length > 0) {
      request.mediaList = await this.mediaResolver.resolve(mediaItems);
    }

    const response = await firstValueFrom(this.modelRouter.generateImage(request));

    const mediaId = crypto.randomUUID();
    await this.mediaStorage.saveBlob(mediaId, response.base64Data, response.mimeType);

    const { mediaList, ...requestWithoutMedia } = request;
    const record: PromptRecord = {
      id: crypto.randomUUID(),
      type,
      request: requestWithoutMedia,
      media: [
        { id: mediaId, mimeType: response.mimeType, mediaType: 'IMAGE', createdAt: Date.now() },
      ],
      createdAt: Date.now(),
      settings,
      fromPromptId,
    };
    await this.dataStorage.savePrompt(record);

    return { record, response };
  }
}

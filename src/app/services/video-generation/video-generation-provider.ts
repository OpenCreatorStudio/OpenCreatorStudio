import { Observable } from 'rxjs';
import { CreateVideoRequest, VideoGenerationUpdate } from './video-generation.models';
import { ProviderName } from '../image-generation/image-generation.models';

export interface VideoGenerationProvider {
  readonly providerName: ProviderName;
  generateVideo(request: CreateVideoRequest): Observable<VideoGenerationUpdate>;
}

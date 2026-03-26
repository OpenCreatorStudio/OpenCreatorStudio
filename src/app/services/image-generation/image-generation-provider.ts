import { Observable } from 'rxjs';
import { CreateImageRequest, CreateImageResponse, ProviderName } from './image-generation.models';

export interface ImageGenerationProvider {
  readonly providerName: ProviderName;
  generateImage(request: CreateImageRequest): Observable<CreateImageResponse>;
}

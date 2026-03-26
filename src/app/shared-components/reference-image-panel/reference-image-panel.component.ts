import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import {
  MatExpansionPanel,
  MatExpansionPanelHeader,
  MatExpansionPanelTitle,
} from '@angular/material/expansion';
import { MatSlideToggle } from '@angular/material/slide-toggle';
import { MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { UserMediaUploadService } from '../../services/user-media-upload.service';
import { MediaItem } from '../../services/data-storage.service';
import { MediaGridComponent } from '../media-grid/media-grid.component';

export interface ReferenceImageSetting {
  enabled: boolean;
  media: MediaItem[];
}

@Component({
  selector: 'app-reference-image-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MatExpansionPanel,
    MatExpansionPanelHeader,
    MatExpansionPanelTitle,
    MatSlideToggle,
    MatButton,
    MatIcon,
    MediaGridComponent,
  ],
  templateUrl: './reference-image-panel.component.html',
  styleUrl: './reference-image-panel.component.scss',
})
export class ReferenceImagePanelComponent {
  private readonly uploadService = inject(UserMediaUploadService);
  private readonly mediaGrid = viewChild(MediaGridComponent);

  readonly setting = input<ReferenceImageSetting>();
  readonly referenceImageSettingChange = output<ReferenceImageSetting>();

  protected readonly enabled = signal(false);
  protected readonly selectedMedia = signal<MediaItem[]>([]);

  constructor() {
    effect(() => {
      const s = this.setting();
      if (s) {
        this.enabled.set(s.enabled);
        this.selectedMedia.set(s.media);
      }
    });
  }

  protected async onUpload(): Promise<void> {
    const userMedia = await this.uploadService.openFilePicker('REFERENCE');
    if (userMedia) {
      this.mediaGrid()?.refresh();
    }
  }

  protected onMediaSelectionChange(media: MediaItem[]): void {
    this.selectedMedia.set(media);
    if (media.length > 0 && !this.enabled()) {
      this.enabled.set(true);
    }
    if (media.length === 0 && this.enabled()) {
      this.enabled.set(false);
    }
    this.emitSetting();
  }

  protected onToggleChange(checked: boolean): void {
    this.enabled.set(checked);
    this.emitSetting();
  }

  private emitSetting(): void {
    this.referenceImageSettingChange.emit({
      enabled: this.enabled(),
      media: this.selectedMedia(),
    });
  }
}

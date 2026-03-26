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
import { MatButton } from '@angular/material/button';
import {
  MatExpansionPanel,
  MatExpansionPanelHeader,
  MatExpansionPanelTitle,
} from '@angular/material/expansion';
import { MatIcon } from '@angular/material/icon';
import { MatMenu, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import { MatSlideToggle } from '@angular/material/slide-toggle';
import { RouterLink } from '@angular/router';
import { MediaGridComponent } from '../media-grid/media-grid.component';
import { MediaItem } from '../../services/data-storage.service';
import { UserMediaUploadService } from '../../services/user-media-upload.service';

export interface CharacterSetting {
  enabled: boolean;
  media: MediaItem[];
}

@Component({
  selector: 'app-character-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MatExpansionPanel,
    MatExpansionPanelHeader,
    MatSlideToggle,
    MatExpansionPanelTitle,
    MatButton,
    MatMenuTrigger,
    MatMenu,
    MatMenuItem,
    MatIcon,
    RouterLink,
    MediaGridComponent,
  ],
  templateUrl: './character-panel.component.html',
  styleUrl: './character-panel.component.scss',
})
export class CharacterPanelComponent {
  private readonly uploadService = inject(UserMediaUploadService);

  readonly setting = input<CharacterSetting>();
  readonly characterSettingChange = output<CharacterSetting>();

  private readonly mediaGrid = viewChild(MediaGridComponent);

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

  protected onSelectionChange(media: MediaItem[]): void {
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

  protected async onUpload(): Promise<void> {
    const userMedia = await this.uploadService.openFilePicker('CHARACTER');
    if (userMedia) {
      this.mediaGrid()?.refresh();
    }
  }

  private emitSetting(): void {
    this.characterSettingChange.emit({
      enabled: this.enabled(),
      media: this.selectedMedia(),
    });
  }
}

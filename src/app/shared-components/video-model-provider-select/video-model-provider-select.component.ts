import { ChangeDetectionStrategy, Component, inject, input, OnInit, output } from '@angular/core';
import { MatFormField, MatLabel } from '@angular/material/input';
import { MatOption, MatOptgroup, MatSelect, MatSelectChange } from '@angular/material/select';
import { VIDEO_MODEL_PROVIDERS } from '../../services/video-generation/video-generation.models';
import { ProviderSettingsService } from '../../services/provider-settings.service';

@Component({
  selector: 'app-video-model-provider-select',
  imports: [MatFormField, MatLabel, MatSelect, MatOption, MatOptgroup],
  templateUrl: './video-model-provider-select.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VideoModelProviderSelectComponent implements OnInit {
  private readonly providerSettings = inject(ProviderSettingsService);

  readonly value = input<string>('');
  readonly modelSelected = output<string>();

  readonly modelProviders = VIDEO_MODEL_PROVIDERS;

  async ngOnInit() {
    if (!this.value()) {
      const defaultModel = await this.getDefaultVideoModel();
      if (defaultModel) {
        this.modelSelected.emit(defaultModel);
      }
    }
  }

  onSelectionChange(event: MatSelectChange) {
    this.modelSelected.emit(event.value);
  }

  private async getDefaultVideoModel(): Promise<string> {
    const allSettings = await this.providerSettings.getAllSettings();
    const configuredProviders = new Set(allSettings.filter((s) => s.apiKey).map((s) => s.provider));
    const match = VIDEO_MODEL_PROVIDERS.find((p) => configuredProviders.has(p.provider));
    return match ? match.models[0].value : '';
  }
}

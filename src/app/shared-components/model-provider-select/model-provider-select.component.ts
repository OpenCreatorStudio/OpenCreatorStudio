import { ChangeDetectionStrategy, Component, inject, input, OnInit, output } from '@angular/core';
import { MatFormField, MatLabel } from '@angular/material/input';
import { MatOption, MatOptgroup, MatSelect, MatSelectChange } from '@angular/material/select';
import { MODEL_PROVIDERS } from '../../services/image-generation/image-generation.models';
import { ProviderSettingsService } from '../../services/provider-settings.service';

@Component({
  selector: 'app-model-provider-select',
  imports: [MatFormField, MatLabel, MatSelect, MatOption, MatOptgroup],
  templateUrl: './model-provider-select.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ModelProviderSelectComponent implements OnInit {
  private readonly providerSettings = inject(ProviderSettingsService);

  readonly value = input<string>('');
  readonly modelSelected = output<string>();

  readonly modelProviders = MODEL_PROVIDERS;

  async ngOnInit() {
    if (!this.value()) {
      const defaultModel = await this.providerSettings.getDefaultModel();
      if (defaultModel && !this.value()) {
        this.modelSelected.emit(defaultModel);
      }
    }
  }

  onSelectionChange(event: MatSelectChange) {
    this.modelSelected.emit(event.value);
  }
}

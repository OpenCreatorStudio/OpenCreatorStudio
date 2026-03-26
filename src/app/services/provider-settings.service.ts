import { inject, Injectable } from '@angular/core';
import { DataStorageService, ProviderSettings } from './data-storage.service';
import { MODEL_PROVIDERS, ProviderName } from './image-generation/image-generation.models';

@Injectable({
  providedIn: 'root',
})
export class ProviderSettingsService {
  private readonly dataStorage = inject(DataStorageService);

  async getApiKey(provider: ProviderName): Promise<string> {
    const settings = await this.dataStorage.getProviderSettings(provider);
    if (!settings?.apiKey) {
      throw new Error(
        `No API key configured for provider: ${provider}. Please add it in Settings.`,
      );
    }
    return settings.apiKey;
  }

  async getSettings(provider: ProviderName): Promise<ProviderSettings | undefined> {
    return this.dataStorage.getProviderSettings(provider);
  }

  async saveSettings(settings: ProviderSettings): Promise<void> {
    return this.dataStorage.saveProviderSettings(settings);
  }

  async getAllSettings(): Promise<ProviderSettings[]> {
    return this.dataStorage.getAllProviderSettings();
  }

  async getDefaultModel(): Promise<string> {
    const allSettings = await this.getAllSettings();
    const configuredProviders = new Set(allSettings.filter((s) => s.apiKey).map((s) => s.provider));
    const match = MODEL_PROVIDERS.find((p) => configuredProviders.has(p.provider));
    return match ? match.models[0].value : '';
  }
}

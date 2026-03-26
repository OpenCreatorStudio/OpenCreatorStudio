import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter, withComponentInputBinding, withInMemoryScrolling } from '@angular/router';

import { routes } from './app.routes';
import { DataStorageService } from './services/data-storage.service';
import { DefaultDataService } from './services/default-data.service';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({
        scrollPositionRestoration: 'enabled',
      }),
    ),
    provideAppInitializer(async () => {
      const dataStorage = inject(DataStorageService);
      const defaultData = inject(DefaultDataService);
      const firstRun = await dataStorage.isFirstRun();
      if (firstRun) {
        await defaultData.init();
      }
    }),
  ],
};

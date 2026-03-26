import { inject, Injectable } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatDialog } from '@angular/material/dialog';
import { ImageGenerationError } from './image-generation/image-generation.models';
import { VideoGenerationError } from './video-generation/video-generation.models';
import {
  ErrorDetailDialogComponent,
  ErrorDetailDialogData,
} from '../shared-components/error-detail-dialog/error-detail-dialog.component';
import {
  SettingsDialogComponent,
  SettingsDialogData,
} from '../shared-components/settings-dialog/settings-dialog.component';

@Injectable({
  providedIn: 'root',
})
export class MessageService {
  private readonly snackBar = inject(MatSnackBar);
  private readonly dialog = inject(MatDialog);

  showError(error: unknown): void {
    let message: string;
    if (error instanceof ImageGenerationError || error instanceof VideoGenerationError) {
      message = `${error.providerName} Error: ${error.userMessage}`;
    } else if (error instanceof Error) {
      message = error.message;
    } else if (typeof error === 'string') {
      message = error;
    } else {
      message = 'Generation failed';
    }

    const errorBody =
      error instanceof ImageGenerationError || error instanceof VideoGenerationError
        ? error.errorBody
        : undefined;
    const hasSettingsHint = /settings/i.test(message);

    let action: string | undefined;
    if (hasSettingsHint) {
      action = 'Settings';
    } else if (errorBody) {
      action = 'View';
    }

    const ref = this.snackBar.open(message, action, { duration: 5000 });

    if (action) {
      ref.onAction().subscribe(() => {
        if (hasSettingsHint) {
          this.dialog.open<SettingsDialogComponent, SettingsDialogData>(SettingsDialogComponent, {
            data: { section: 'provider' },
            width: '600px',
          });
        } else if (errorBody) {
          this.dialog.open<ErrorDetailDialogComponent, ErrorDetailDialogData>(
            ErrorDetailDialogComponent,
            { data: { errorBody }, width: '600px' },
          );
        }
      });
    }
  }
}

import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import {
  MAT_DIALOG_DATA,
  MatDialogActions,
  MatDialogClose,
  MatDialogContent,
  MatDialogTitle,
} from '@angular/material/dialog';
import { MatButton } from '@angular/material/button';

export interface ErrorDetailDialogData {
  errorBody: string;
}

@Component({
  selector: 'app-error-detail-dialog',
  imports: [MatDialogTitle, MatDialogContent, MatDialogActions, MatDialogClose, MatButton],
  templateUrl: './error-detail-dialog.component.html',
  styleUrl: './error-detail-dialog.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ErrorDetailDialogComponent {
  readonly data = inject<ErrorDetailDialogData>(MAT_DIALOG_DATA);
}

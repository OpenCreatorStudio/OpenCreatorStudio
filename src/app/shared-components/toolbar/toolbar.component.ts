import { Component, inject } from '@angular/core';
import { MatAnchor, MatButton, MatIconButton } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIcon } from '@angular/material/icon';
import { MatToolbar, MatToolbarRow } from '@angular/material/toolbar';
import { RouterLink } from '@angular/router';
import { SettingsDialogComponent } from '../settings-dialog/settings-dialog.component';

@Component({
  selector: 'app-toolbar',
  imports: [MatToolbar, MatToolbarRow, MatAnchor, MatIconButton, MatIcon, RouterLink, MatButton],
  templateUrl: './toolbar.component.html',
  styleUrl: './toolbar.component.scss',
})
export class ToolbarComponent {
  private dialog = inject(MatDialog);

  openSettings(): void {
    this.dialog.open(SettingsDialogComponent, {
      width: '600px',
      maxWidth: '95vw',
    });
  }
}

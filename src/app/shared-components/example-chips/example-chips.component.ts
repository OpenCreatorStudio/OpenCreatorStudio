import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { MatChipsModule } from '@angular/material/chips';
import { MatIcon } from '@angular/material/icon';
import { MatIconButton } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { ExamplePrompt } from './example-prompt.model';
import { DataStorageService, PromptType } from '../../services/data-storage.service';
import {
  SettingsDialogComponent,
  SettingsDialogData,
} from '../settings-dialog/settings-dialog.component';

@Component({
  selector: 'app-example-chips',
  imports: [MatChipsModule, MatIcon, MatIconButton],
  templateUrl: './example-chips.component.html',
  styleUrl: './example-chips.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExampleChipsComponent {
  private readonly dialog = inject(MatDialog);
  private readonly dataStorage = inject(DataStorageService);

  readonly label = input<string>('Example Prompt');
  readonly types = input<PromptType[]>();
  readonly exampleSelected = output<ExamplePrompt>();

  readonly examples = signal<ExamplePrompt[]>([]);

  constructor() {
    effect(() => {
      this.types();
      void this.loadExamples();
    });
  }

  onChipClick(example: ExamplePrompt): void {
    this.exampleSelected.emit(example);
  }

  openExampleSettings(): void {
    const dialogRef = this.dialog.open(SettingsDialogComponent, {
      width: '600px',
      maxWidth: '95vw',
      data: { section: 'examples' } satisfies SettingsDialogData,
    });
    dialogRef.afterClosed().subscribe(() => this.loadExamples());
  }

  private async loadExamples(): Promise<void> {
    const filterTypes = this.types();
    if (filterTypes?.length) {
      const results = await Promise.all(
        filterTypes.map((t) => this.dataStorage.getExamplePromptsByType(t)),
      );
      this.examples.set(results.flat());
    } else {
      this.examples.set(await this.dataStorage.getAllExamplePrompts());
    }
  }
}

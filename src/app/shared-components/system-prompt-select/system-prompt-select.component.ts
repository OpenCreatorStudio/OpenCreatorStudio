import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { MatFormField, MatLabel } from '@angular/material/input';
import { MatOption } from '@angular/material/core';
import { MatDialog } from '@angular/material/dialog';
import { MatSelect } from '@angular/material/select';
import { InstructionPrompt } from './instruction-prompt.model';
import { DataStorageService, PromptType } from '../../services/data-storage.service';
import { MatIcon } from '@angular/material/icon';
import {
  SettingsDialogComponent,
  SettingsDialogData,
} from '../settings-dialog/settings-dialog.component';

@Component({
  selector: 'app-system-prompt-select',
  imports: [MatFormField, MatLabel, MatOption, MatSelect, MatIcon],
  templateUrl: './system-prompt-select.component.html',
  styleUrl: './system-prompt-select.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SystemPromptSelectComponent {
  private readonly dialog = inject(MatDialog);
  private readonly dataStorage = inject(DataStorageService);
  readonly types = input<PromptType[]>();
  readonly instruction = input<InstructionPrompt>();
  readonly instructionSelected = output<InstructionPrompt>();

  private readonly storedInstructions = signal<InstructionPrompt[]>([]);
  private readonly customInstructions = signal<InstructionPrompt[]>([]);

  readonly instructions = computed(() => {
    const stored = this.storedInstructions();
    const custom = this.customInstructions();
    return [...stored, ...custom];
  });

  readonly selectedId = signal<string | undefined>(undefined);
  readonly promptPreviewExpanded = signal(false);
  readonly selectedInstruction = computed(() =>
    this.instructions().find((instruction) => instruction.id === this.selectedId()),
  );
  readonly hasLongPromptPreview = computed(
    () => (this.selectedInstruction()?.prompt.length ?? 0) > 180,
  );

  constructor() {
    effect(() => {
      this.types(); // track input
      void this.loadInstructions();
    });

    effect(() => {
      const incoming = this.instruction();
      if (incoming && incoming.id !== this.selectedId()) {
        const list = this.instructions();
        if (!list.some((i) => i.id === incoming.id)) {
          this.customInstructions.update((c) => [...c, incoming]);
        }
        this.selectedId.set(incoming.id);
        this.instructionSelected.emit(incoming);
        return;
      }

      const list = this.instructions();
      if (list.length > 0 && !this.selectedId()) {
        this.selectedId.set(list[0].id);
        this.instructionSelected.emit(list[0]);
      }
    });
  }

  onSelectionChange(id: string): void {
    this.selectedId.set(id);
    this.promptPreviewExpanded.set(false);
    const instruction = this.instructions().find((i) => i.id === id);
    if (instruction) {
      this.instructionSelected.emit(instruction);
    }
  }

  togglePromptPreview(): void {
    this.promptPreviewExpanded.update((expanded) => !expanded);
  }

  openInstructionSettings(): void {
    const dialogRef = this.dialog.open(SettingsDialogComponent, {
      width: '600px',
      maxWidth: '95vw',
      data: { section: 'instructions' } satisfies SettingsDialogData,
    });
    dialogRef.afterClosed().subscribe(() => this.loadInstructions());
  }

  private async loadInstructions(): Promise<void> {
    const filterTypes = this.types();
    if (filterTypes?.length) {
      const results = await Promise.all(
        filterTypes.map((t) => this.dataStorage.getInstructionPromptsByType(t)),
      );
      this.storedInstructions.set(results.flat());
    } else {
      this.storedInstructions.set(await this.dataStorage.getAllInstructionPrompts());
    }
  }
}

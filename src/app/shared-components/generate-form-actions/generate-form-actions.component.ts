import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { DecimalPipe } from '@angular/common';

@Component({
  selector: 'app-generate-form-actions',
  imports: [MatButton, MatProgressSpinner, DecimalPipe],
  templateUrl: './generate-form-actions.component.html',
  styleUrl: './generate-form-actions.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
})
export class GenerateFormActionsComponent {
  private readonly destroyRef = inject(DestroyRef);
  private intervalId: ReturnType<typeof setInterval> | null = null;
  private startTime = 0;

  readonly loading = input(false);
  readonly imageCount = input(0);
  readonly providerName = input('');
  readonly cost = input<number | undefined>();
  readonly generate = output();

  readonly elapsedSeconds = signal<number | null>(null);

  constructor() {
    effect(() => {
      if (this.loading()) {
        this.startTimer();
      } else {
        this.stopTimer();
      }
    });

    this.destroyRef.onDestroy(() => this.clearInterval());
  }

  resetTimer(): void {
    this.elapsedSeconds.set(null);
    this.clearInterval();
  }

  private startTimer(): void {
    this.startTime = performance.now();
    this.elapsedSeconds.set(0);
    this.clearInterval();
    this.intervalId = setInterval(() => {
      this.elapsedSeconds.set((performance.now() - this.startTime) / 1000);
    }, 100);
  }

  private stopTimer(): void {
    this.clearInterval();
  }

  private clearInterval(): void {
    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }
}

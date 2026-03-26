import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { GalleryItem } from '../create.component';

const PAGE_SIZE = 20;

@Component({
  selector: 'app-gallery-history',
  imports: [MatButton],
  templateUrl: './gallery-history.component.html',
  styleUrl: './gallery-history.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GalleryHistoryComponent {
  readonly items = input.required<GalleryItem[]>();
  readonly itemSelected = output<GalleryItem>();

  readonly visibleCount = signal(PAGE_SIZE);
  readonly visibleItems = computed(() => this.items().slice(0, this.visibleCount()));
  readonly hasMore = computed(() => this.items().length > this.visibleCount());

  loadMore() {
    this.visibleCount.update((count) => count + PAGE_SIZE);
  }
}

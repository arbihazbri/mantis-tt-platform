import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-pagination',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (totalPages > 1) {
      <div class="flex flex-col sm:flex-row items-center justify-between gap-3 py-3">
        <div class="text-sm text-slate-600">
          Affichage <b>{{ start + 1 }}</b> – <b>{{ end }}</b> sur <b>{{ totalElements }}</b>
        </div>
        <div class="flex items-center gap-1">
          <button (click)="change(0)" [disabled]="page === 0"
                  class="px-2.5 py-1.5 rounded-md border border-slate-300 text-slate-700 disabled:opacity-40 hover:bg-slate-50 text-sm">
            «
          </button>
          <button (click)="change(page - 1)" [disabled]="page === 0"
                  class="px-3 py-1.5 rounded-md border border-slate-300 text-slate-700 disabled:opacity-40 hover:bg-slate-50 text-sm">
            Précédent
          </button>
          @for (p of visiblePages; track p) {
            @if (p === '...') {
              <span class="px-1 text-slate-400">…</span>
            } @else {
              <button (click)="change(pageIndex(p))"
                      [class]="pageIndex(p) === page ? activeButtonClass : inactiveButtonClass">
                {{ p }}
              </button>
            }
          }
          <button (click)="change(page + 1)" [disabled]="page + 1 >= totalPages"
                  class="px-3 py-1.5 rounded-md border border-slate-300 text-slate-700 disabled:opacity-40 hover:bg-slate-50 text-sm">
            Suivant
          </button>
          <button (click)="change(totalPages - 1)" [disabled]="page + 1 >= totalPages"
                  class="px-2.5 py-1.5 rounded-md border border-slate-300 text-slate-700 disabled:opacity-40 hover:bg-slate-50 text-sm">
            »
          </button>
        </div>
      </div>
    }
  `
})
export class PaginationComponent {
  @Input() page = 0;
  @Input() size = 10;
  @Input() totalElements = 0;
  @Output() pageChange = new EventEmitter<number>();
  readonly activeButtonClass = 'min-w-[36px] px-2.5 py-1.5 rounded-md border text-sm transition bg-indigo-600 text-white border-indigo-600';
  readonly inactiveButtonClass = 'min-w-[36px] px-2.5 py-1.5 rounded-md border text-sm transition border-slate-300 text-slate-700 hover:bg-slate-50';

  get totalPages(): number { return Math.max(1, Math.ceil(this.totalElements / this.size)); }
  get start(): number { return this.page * this.size; }
  get end(): number   { return Math.min(this.start + this.size, this.totalElements); }

  get visiblePages(): (number | string)[] {
    const tp = this.totalPages;
    const cur = this.page + 1;
    const set = new Set<number>();
    set.add(1); set.add(tp); set.add(cur);
    for (let i = -2; i <= 2; i++) { const n = cur + i; if (n > 0 && n <= tp) set.add(n); }
    const arr = [...set].sort((a, b) => a - b);
    const out: (number | string)[] = [];
    for (let i = 0; i < arr.length; i++) {
      if (i > 0 && arr[i] - arr[i - 1] > 1) out.push('...');
      out.push(arr[i]);
    }
    return out;
  }

  pageIndex(p: number | string): number {
    return typeof p === 'number' ? p - 1 : 0;
  }

  change(next: number) {
    if (next < 0 || next >= this.totalPages || next === this.page) return;
    this.pageChange.emit(next);
  }
}

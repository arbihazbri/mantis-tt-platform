import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-modal',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (open) {
      <div class="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div class="absolute inset-0 bg-slate-900/40" (click)="onClose()"></div>
        <div class="relative bg-white rounded-2xl shadow-2xl border border-slate-200 w-full overflow-hidden flex flex-col max-h-[90vh]"
             [style.max-width]="maxWidth" (click)="$event.stopPropagation()">
          @if (title || closable) {
            <div class="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50/50">
              <h2 class="text-lg font-semibold text-slate-900">{{ title }}</h2>
              @if (closable) {
                <button (click)="onClose()" class="text-slate-400 hover:text-slate-600 p-1 rounded-md hover:bg-slate-100">
                  <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
                </button>
              }
            </div>
          }
          <div class="p-6 overflow-y-auto flex-1">
            <ng-content></ng-content>
          </div>
        </div>
      </div>
    }
  `
})
export class ModalComponent {
  @Input() open = false;
  @Input() title = '';
  @Input() closable = true;
  @Input() maxWidth = '560px';
  @Output() openChange = new EventEmitter<boolean>();
  @Output() closed = new EventEmitter<void>();

  onClose() {
    this.openChange.emit(false);
    this.closed.emit();
  }
}

import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ConfirmDialogService } from '../services/confirm-dialog.service';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (svc.open()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center">
        <div class="absolute inset-0 bg-slate-900/40" (click)="svc.resolve(false)"></div>
        <div class="relative bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-md mx-4 overflow-hidden animate-pop">
          <div class="p-6">
            <div class="flex items-start gap-4">
              <div class="flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center"
                   [class.bg-red-100]="opts?.danger"
                   [class.bg-amber-100]="!opts?.danger">
                <svg [class.text-red-600]="opts?.danger" [class.text-amber-600]="!opts?.danger"
                     class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/>
                </svg>
              </div>
              <div class="flex-1">
                <h3 class="text-lg font-semibold text-slate-900">{{ opts?.title }}</h3>
                <p class="mt-2 text-sm text-slate-600 whitespace-pre-wrap">{{ opts?.message }}</p>
              </div>
            </div>
          </div>
          <div class="bg-slate-50 px-6 py-4 flex justify-end gap-3">
            <button (click)="svc.resolve(false)"
                    class="px-4 py-2 rounded-lg text-sm font-medium border border-slate-300 text-slate-700 hover:bg-white transition">
              {{ opts?.cancelText }}
            </button>
            <button (click)="svc.resolve(true)"
                    class="px-4 py-2 rounded-lg text-sm font-medium text-white shadow-sm transition"
                    [class.bg-red-600]="opts?.danger"
                    [class.hover:bg-red-500]="opts?.danger"
                    [class.bg-indigo-600]="!opts?.danger"
                    [class.hover:bg-indigo-500]="!opts?.danger">
              {{ opts?.confirmText }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    @keyframes pop {
      from { opacity: 0; transform: scale(0.95); }
      to   { opacity: 1; transform: scale(1); }
    }
    .animate-pop { animation: pop 0.18s ease-out; }
  `]
})
export class ConfirmDialogComponent {
  svc = inject(ConfirmDialogService);
  get opts() { return this.svc.options(); }
}

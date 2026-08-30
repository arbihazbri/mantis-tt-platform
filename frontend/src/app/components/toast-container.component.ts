import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ToastService } from '../services/toast.service';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="fixed top-4 right-4 z-50 flex flex-col gap-2 w-full max-w-sm">
      @for (t of toastService.toasts(); track t.id) {
        <div class="pointer-events-auto shadow-lg rounded-lg border p-4 flex items-start gap-3 animate-fade-in"
             [class.bg-white]="t.type !== 'error' && t.type !== 'warning'"
             [class.border-slate-200]="t.type !== 'error' && t.type !== 'warning'"
             [class.bg-red-50]="t.type === 'error'"
             [class.border-red-200]="t.type === 'error'"
             [class.bg-amber-50]="t.type === 'warning'"
             [class.border-amber-200]="t.type === 'warning'">
          <div class="flex-shrink-0 mt-0.5">
            @switch (t.type) {
              @case ('success') {
                <svg class="w-5 h-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/></svg>
              }
              @case ('error') {
                <svg class="w-5 h-5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
              }
              @case ('warning') {
                <svg class="w-5 h-5 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/></svg>
              }
              @default {
                <svg class="w-5 h-5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
              }
            }
          </div>
          <div class="flex-1 min-w-0">
            <p class="text-sm font-semibold text-slate-900">{{ t.title }}</p>
            @if (t.message) { <p class="text-sm text-slate-600 mt-0.5 break-words">{{ t.message }}</p> }
          </div>
          <button (click)="toastService.dismiss(t.id)" class="text-slate-400 hover:text-slate-600">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
          </button>
        </div>
      }
    </div>
  `,
  styles: [`
    @keyframes fadeIn {
      from { opacity: 0; transform: translateX(20px); }
      to   { opacity: 1; transform: translateX(0); }
    }
    .animate-fade-in { animation: fadeIn 0.25s ease-out; }
  `]
})
export class ToastContainerComponent {
  toastService = inject(ToastService);
}

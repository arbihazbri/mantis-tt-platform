import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-empty-state',
  standalone: true,
  template: `
    <div class="flex flex-col items-center justify-center py-14 text-center px-6 rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/60">
      <div class="w-16 h-16 rounded-full bg-white shadow-sm flex items-center justify-center text-slate-400 border border-slate-200 mb-4">
        <svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"
                d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"/>
        </svg>
      </div>
      <h3 class="text-base font-semibold text-slate-800">{{ title }}</h3>
      @if (description) {
        <p class="mt-1.5 text-sm text-slate-500 max-w-md">{{ description }}</p>
      }
    </div>
  `
})
export class EmptyStateComponent {
  @Input() title = 'Aucun résultat';
  @Input() description = '';
}

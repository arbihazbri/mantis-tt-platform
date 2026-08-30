import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-section-card',
  standalone: true,
  template: `
    <section class="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      @if (title) {
        <header class="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
          <div class="flex items-center gap-3 min-w-0">
            @if (icon) {
              <div class="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-600 border border-indigo-100 flex items-center justify-center flex-shrink-0">
                <svg class="w-5 h-5" [innerHTML]="icon" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"></svg>
              </div>
            }
            <h3 class="font-semibold text-slate-900 truncate">{{ title }}</h3>
          </div>
          <div class="flex items-center gap-2 flex-shrink-0" #header>
            <ng-content select="[headerActions]"></ng-content>
          </div>
        </header>
      }
      <div class="p-5">
        <ng-content></ng-content>
      </div>
    </section>
  `
})
export class SectionCardComponent {
  @Input() title = '';
  @Input() icon = '';
}

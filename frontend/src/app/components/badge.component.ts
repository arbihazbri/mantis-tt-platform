import { Component, Input } from '@angular/core';

export type BadgeKind = 'status' | 'priority' | 'severity' | 'type' | 'custom';

const STATUS_MAP: Record<string, string> = {
  NEW:         'bg-sky-100 text-sky-800 border-sky-200',
  ASSIGNED:    'bg-violet-100 text-violet-800 border-violet-200',
  IN_PROGRESS: 'bg-amber-100 text-amber-800 border-amber-200',
  RESOLVED:    'bg-emerald-100 text-emerald-800 border-emerald-200',
  CLOSED:      'bg-slate-200 text-slate-800 border-slate-300',
  REOPENED:    'bg-rose-100 text-rose-800 border-rose-200',
  ACTIVE:      'bg-emerald-100 text-emerald-800 border-emerald-200',
  INACTIVE:    'bg-slate-200 text-slate-700 border-slate-300',
  ARCHIVED:    'bg-slate-300 text-slate-800 border-slate-400',
  PLANNED:     'bg-sky-100 text-sky-800 border-sky-200',
  RELEASED:    'bg-emerald-100 text-emerald-800 border-emerald-200',
};

const PRIORITY_MAP: Record<string, string> = {
  LOW:      'bg-slate-100 text-slate-700 border-slate-200',
  NORMAL:   'bg-blue-100 text-blue-800 border-blue-200',
  MEDIUM:   'bg-blue-100 text-blue-800 border-blue-200',
  HIGH:     'bg-orange-100 text-orange-800 border-orange-200',
  CRITICAL: 'bg-red-100 text-red-800 border-red-200',
};

const SEVERITY_MAP: Record<string, string> = {
  MINOR:   'bg-slate-100 text-slate-700 border-slate-200',
  NORMAL:  'bg-blue-100 text-blue-800 border-blue-200',
  MAJOR:   'bg-orange-100 text-orange-800 border-orange-200',
  BLOCKER: 'bg-red-100 text-red-800 border-red-200',
};

const TYPE_MAP: Record<string, string> = {
  BUG:              'bg-red-50 text-red-700 border-red-200',
  INCIDENT:         'bg-rose-50 text-rose-700 border-rose-200',
  FEATURE:          'bg-indigo-50 text-indigo-700 border-indigo-200',
  ENHANCEMENT:      'bg-purple-50 text-purple-700 border-purple-200',
  TASK:             'bg-blue-50 text-blue-700 border-blue-200',
  SERVICE_REQUEST:  'bg-cyan-50 text-cyan-700 border-cyan-200',
  QUESTION:         'bg-amber-50 text-amber-700 border-amber-200',
};

@Component({
  selector: 'app-badge',
  standalone: true,
  template: `
    <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-xs font-medium whitespace-nowrap
                 {{ computedClasses }}">{{ label }}</span>
  `
})
export class BadgeComponent {
  @Input() kind: BadgeKind = 'status';
  @Input() value = '';
  @Input() label = '';
  @Input() customClasses = '';

  get computedClasses(): string {
    if (this.kind === 'custom') return this.customClasses;
    const map = this.kind === 'priority' ? PRIORITY_MAP
              : this.kind === 'severity' ? SEVERITY_MAP
              : this.kind === 'type'     ? TYPE_MAP
              : STATUS_MAP;
    return map[this.value] ?? 'bg-slate-100 text-slate-700 border-slate-200';
  }
}

import { Injectable, signal } from '@angular/core';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface Toast {
  id: number;
  type: ToastType;
  title: string;
  message?: string;
  duration?: number;
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  private _idSeq = 0;
  readonly toasts = signal<Toast[]>([]);

  private _push(type: ToastType, title: string, message?: string, duration = 4000) {
    const t: Toast = { id: ++this._idSeq, type, title, message, duration };
    this.toasts.update(arr => [...arr, t]);
    if (duration > 0) setTimeout(() => this.dismiss(t.id), duration);
    return t;
  }

  success(title: string, message?: string) { return this._push('success', title, message); }
  error(title: string, message?: string) { return this._push('error', title, message, 7000); }
  warning(title: string, message?: string) { return this._push('warning', title, message); }
  info(title: string, message?: string) { return this._push('info', title, message); }

  dismiss(id: number) {
    this.toasts.update(arr => arr.filter(t => t.id !== id));
  }
  clear() { this.toasts.set([]); }
}

import { Injectable, signal } from '@angular/core';

export interface ConfirmOptions {
  title?: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  danger?: boolean;
}

@Injectable({ providedIn: 'root' })
export class ConfirmDialogService {
  readonly open = signal(false);
  readonly options = signal<ConfirmOptions | null>(null);
  private _resolver: ((v: boolean) => void) | null = null;

  ask(opts: ConfirmOptions): Promise<boolean> {
    this.options.set({
      title: opts.title ?? 'Confirmer l\'action',
      message: opts.message,
      confirmText: opts.confirmText ?? 'Confirmer',
      cancelText: opts.cancelText ?? 'Annuler',
      danger: opts.danger ?? false,
    });
    this.open.set(true);
    return new Promise<boolean>(res => this._resolver = res);
  }

  resolve(value: boolean) {
    this.open.set(false);
    const r = this._resolver;
    this._resolver = null;
    this.options.set(null);
    if (r) setTimeout(() => r(value), 0);
  }
}

import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class LoadingService {
  private _count = 0;
  readonly loading = signal(false);

  start() {
    this._count++;
    this.loading.set(this._count > 0);
  }

  stop() {
    this._count = Math.max(0, this._count - 1);
    this.loading.set(this._count > 0);
  }

  reset() {
    this._count = 0;
    this.loading.set(false);
  }
}

import { Component, inject } from '@angular/core';
import { LoadingService } from '../services/loading.service';

@Component({
  selector: 'app-global-spinner',
  standalone: true,
  template: `
    @if (svc.loading()) {
      <div class="fixed top-0 left-0 right-0 z-[70] h-1 bg-slate-100 overflow-hidden">
        <div class="h-full gradient-bg animate-slide"></div>
      </div>
    }
  `,
  styles: [`
    @keyframes slide {
      0%   { transform: translateX(-100%); width: 40%; }
      50%  { transform: translateX(50%);  width: 60%; }
      100% { transform: translateX(200%); width: 40%; }
    }
    .animate-slide { animation: slide 1.1s ease-in-out infinite; }
  `]
})
export class GlobalSpinnerComponent {
  svc = inject(LoadingService);
}

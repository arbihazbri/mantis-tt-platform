import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { ToastService } from './toast.service';
import { LoadingService } from './loading.service';
import { AuthService } from './auth.service';

export const httpErrorInterceptor: HttpInterceptorFn = (req, next) => {
  const toast = inject(ToastService);
  const router = inject(Router);
  const loading = inject(LoadingService);
  const authService = inject(AuthService);

  return next(req).pipe(
    catchError((err: HttpErrorResponse) => {
      loading.stop();
      const status = err.status;
      const body = err.error;
      const message =
        (body && (body.message || body.error)) ||
        (typeof body === 'string' ? body : null) ||
        err.statusText ||
        'Erreur inconnue';
      const details = body?.details && Array.isArray(body.details)
        ? body.details.map((d: any) => `${d.field || d.propertyPath || ''}: ${d.message}`).join(' | ')
        : undefined;

      if (status === 401) {
        toast.error('Session expirée', 'Veuillez vous reconnecter');
        authService.logout();
        router.navigate(['/login']);
      } else if (status === 403) {
        toast.error('Accès refusé', details || message);
      } else if (status === 404) {
        toast.warning('Ressource introuvable', message);
      } else if (status === 400) {
        toast.error('Données invalides', details || message);
      } else if (status >= 500) {
        toast.error('Erreur serveur', message);
      } else if (status === 0) {
        toast.error('Aucune connexion', 'Impossible de contacter le serveur');
      } else {
        toast.error('Erreur', details || message);
      }
      return throwError(() => err);
    })
  );
};

import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideAnimations } from '@angular/platform-browser/animations';
import { AppComponent } from './app/app.component';
import { routes } from './app/app.routes';
import { jwtInterceptor } from './app/services/jwt.interceptor';
import { loadingInterceptor } from './app/services/loading.interceptor';
import { httpErrorInterceptor } from './app/services/http-error.interceptor';

bootstrapApplication(AppComponent, {
  providers: [
    provideRouter(routes),
    provideHttpClient(withInterceptors([jwtInterceptor, loadingInterceptor, httpErrorInterceptor])),
    provideAnimations(),
  ],
}).catch(err => console.error(err));

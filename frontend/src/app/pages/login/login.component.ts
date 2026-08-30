import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="min-h-screen flex items-stretch">
      <!-- Left illustration -->
      <!-- Left illustration -->
      <div class="hidden lg:flex lg:w-1/2 text-white p-12 xl:p-20 flex-col relative overflow-hidden bg-cover bg-center"
           style="background-image: url('/images/login-bg.jpeg'); background-position: center 30%;">
        <!-- Overlay dégradé pour la lisibilité du texte -->
        <div class="absolute inset-0 bg-gradient-to-br from-indigo-900/55 via-violet-700/50 to-purple-800/55"></div>

        <div class="absolute -top-24 -left-24 w-80 h-80 rounded-full bg-white/10 blur-3xl"></div>
        <div class="absolute -bottom-24 -right-24 w-96 h-96 rounded-full bg-white/10 blur-3xl"></div>

        <div class="relative z-10 flex-1 flex flex-col">

          <!-- Branding -->
          <div class="flex items-center gap-4 mb-auto">

            <!-- Logo Mantis TT -->
            <div class="flex items-center gap-3">
              <img
                  src="/images/mantis_logo.png"
                  alt="Mantis TT"
                  class="w-16 h-16 object-contain"
              />

              <div>
                <p class="font-bold text-xl tracking-tight">Mantis TT</p>
                <p class="text-xs text-white/70 -mt-0.5">
                  Tunisie Telecom Platform
                </p>
              </div>
            </div>

            <!-- Séparateur -->
            <div class="h-10 w-px bg-white/30"></div>

            <!-- Logo Tunisie Telecom -->
            <img
                src="/images/tt.png"
                alt="Tunisie Telecom"
                class="h-14 w-auto object-contain"
            />

          </div>

          <div class="my-12 space-y-6">
            <h2 class="text-4xl xl:text-5xl font-bold leading-tight tracking-tight">
              Gérez vos incidents,<br>livrez la qualité.
            </h2>

            <p class="text-white/80 max-w-md text-lg leading-relaxed">
              Suivez chaque ticket, priorisez les urgences, collaborez en équipe — livrez des solutions plus vite, pour Tunisie Telecom.
            </p>

            <div class="grid grid-cols-3 gap-4 pt-6 max-w-md">
              <div class="rounded-xl bg-white/10 backdrop-blur border border-white/20 p-4">
                <i class="fa-solid fa-ticket text-2xl mb-2 opacity-90"></i>
                <p class="font-bold text-2xl">{{ dashboardMock.tickets }}+</p>
                <p class="text-xs text-white/70">Tickets</p>
              </div>

              <div class="rounded-xl bg-white/10 backdrop-blur border border-white/20 p-4">
                <i class="fa-solid fa-layer-group text-2xl mb-2 opacity-90"></i>
                <p class="font-bold text-2xl">{{ dashboardMock.projects }}+</p>
                <p class="text-xs text-white/70">Projets</p>
              </div>

              <div class="rounded-xl bg-white/10 backdrop-blur border border-white/20 p-4">
                <i class="fa-solid fa-users text-2xl mb-2 opacity-90"></i>
                <p class="font-bold text-2xl">{{ dashboardMock.users }}+</p>
                <p class="text-xs text-white/70">Utilisateurs</p>
              </div>
            </div>
          </div>

          <div class="flex items-center gap-6 text-xs text-white/70">
            <div class="flex -space-x-2">
              <div class="w-8 h-8 rounded-full bg-white/30 border-2 border-white/60 flex items-center justify-center text-[11px] font-bold">
                R
              </div>

              <div class="w-8 h-8 rounded-full bg-white/40 border-2 border-white/60 flex items-center justify-center text-[11px] font-bold">
                S
              </div>

              <div class="w-8 h-8 rounded-full bg-white/50 border-2 border-white/60 flex items-center justify-center text-[11px] font-bold">
                A
              </div>
            </div>

            <span>Des équipes projet utilisent déjà Mantis TT</span>
          </div>

        </div>
      </div>

      <!-- Right form -->
      <div class="flex-1 flex items-center justify-center px-4 sm:px-8 py-12 bg-slate-50">
        <div class="w-full max-w-md">

          <!-- Mobile branding -->
          <div class="flex items-center gap-4 mb-10 lg:hidden">

            <!-- Logo Mantis -->
            <div class="flex items-center gap-3">
              <img
                  src="/images/mantis_logo.png"
                  alt="Mantis TT"
                  class="w-10 h-10 object-contain"
              />

              <div>
                <p class="font-bold text-slate-900">
                  Mantis TT
                </p>

                <p class="text-xs text-slate-500 -mt-0.5">
                  Gestion de tickets
                </p>
              </div>
            </div>

            <!-- Séparateur -->
            <div class="h-8 w-px bg-slate-300"></div>

            <!-- Logo Tunisie Telecom -->
            <img
                src="/images/tt.png"
                alt="Tunisie Telecom"
                class="h-8 w-auto object-contain"
            />

          </div>

          <h1 class="text-3xl font-bold text-slate-900 tracking-tight mb-1.5">
            Bienvenue 👋
          </h1>

          <p class="text-slate-500 mb-8">
            Connectez-vous pour accéder à votre tableau de bord.
          </p>

          <form (ngSubmit)="onSubmit()" class="space-y-5">

            <div>
              <label class="text-sm font-semibold text-slate-700 mb-1.5 block">
                Nom d'utilisateur
              </label>

              <div class="relative">
                <i class="fa-solid fa-user absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400 text-sm"></i>

                <input
                    type="text"
                    [(ngModel)]="username"
                    name="username"
                    required
                    autocomplete="username"
                    class="w-full pl-11 pr-3.5 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition bg-white"
                    placeholder="Votre identifiant"
                />
              </div>
            </div>

            <div>
              <div class="flex items-center justify-between mb-1.5">
                <label class="text-sm font-semibold text-slate-700 block">
                  Mot de passe
                </label>

                <a
                    href="#"
                    class="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                >
                  Mot de passe oublié ?
                </a>
              </div>

              <div class="relative">
                <i class="fa-solid fa-lock absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400 text-sm"></i>

                <input
                    [type]="showPwd ? 'text' : 'password'"
                    [(ngModel)]="password"
                    name="password"
                    required
                    autocomplete="current-password"
                    class="w-full pl-11 pr-11 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition bg-white"
                    placeholder="••••••••"
                />

                <button
                    type="button"
                    (click)="showPwd = !showPwd"
                    class="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 text-sm"
                >
                  <i [class]="showPwd ? 'fa-solid fa-eye-slash' : 'fa-solid fa-eye'"></i>
                </button>
              </div>
            </div>

            <label class="flex items-center gap-2 text-sm text-slate-600 select-none cursor-pointer">
              <input
                  type="checkbox"
                  [(ngModel)]="remember"
                  name="remember"
                  class="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              >

              Se souvenir de moi
            </label>

            <div
                *ngIf="error"
                role="alert"
                class="p-3.5 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2.5 text-sm"
            >
              <i class="fa-solid fa-circle-exclamation text-red-500 mt-0.5 flex-shrink-0"></i>

              <span class="text-red-700">
                {{ error }}
              </span>
            </div>

            <button
                type="submit"
                [disabled]="loading"
                class="w-full py-2.5 gradient-bg text-white font-semibold rounded-lg hover:opacity-95 transition disabled:opacity-60 disabled:cursor-not-allowed shadow-md shadow-indigo-500/20 flex items-center justify-center gap-2"
            >
              <i
                  *ngIf="loading"
                  class="fa-solid fa-circle-notch fa-spin"
              ></i>

              {{ loading ? 'Connexion...' : 'Se connecter' }}
            </button>

          </form>

          <!--
            Compte de démonstration supprimé volontairement.
            Aucun identifiant ou mot de passe de démonstration
            n'est affiché dans l'interface.
          -->

          <p class="mt-8 text-center text-xs text-slate-400">
            © {{ currentYear }} Mantis TT Platform · Tous droits réservés.
          </p>

        </div>
      </div>
    </div>
  `,
})
export class LoginComponent implements OnInit {
  private auth = inject(AuthService);
  private router = inject(Router);
  private toast = inject(ToastService);

  username = '';
  password = '';
  remember = true;
  showPwd = false;
  loading = false;
  error: string | null = null;

  dashboardMock = { tickets: 120, projects: 12, users: 40 };
  readonly currentYear = new Date().getFullYear();

  ngOnInit(): void {
    if (this.auth.isAuthenticated()) {
      this.router.navigate(['/dashboard']);
    }
  }

  onSubmit(): void {
    if (!this.username || !this.password) return;

    this.loading = true;
    this.error = null;

    this.auth.login(this.username, this.password).subscribe({
      next: () => {
        this.toast.success(
            'Bienvenue, ' + (this.auth.user()?.username || ' ') + ' !'
        );

        this.router.navigate(['/dashboard']);
      },

      error: (e) => {
        this.error =
            typeof e === 'string'
                ? e
                : 'Identifiants invalides. Vérifiez votre login/mot de passe.';

        this.loading = false;
      },
    });
  }
}
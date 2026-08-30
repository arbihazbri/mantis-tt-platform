import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService, UserDTO } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';
import { ToastService } from '../../services/toast.service';
import { SectionCardComponent } from '../../components/section-card.component';
import { BadgeComponent } from '../../components/badge.component';
import { EmptyStateComponent } from '../../components/empty-state.component';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, SectionCardComponent, BadgeComponent, EmptyStateComponent],
  template: `
    <div class="space-y-5 max-w-5xl">
      <div>
        <h1 class="text-2xl font-bold text-slate-900">Mon profil</h1>
        <p class="text-sm text-slate-500 mt-0.5">Gérez vos informations personnelles, votre mot de passe et vos préférences.</p>
      </div>

      @if (me(); as m) {
        <div class="grid grid-cols-1 md:grid-cols-3 gap-5">
          <!-- Identity card -->
          <div class="md:col-span-1">
            <app-section-card title="Identité" icon="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z">
              <div class="text-center">
                <div class="mx-auto w-20 h-20 rounded-full gradient-bg text-white text-3xl font-bold flex items-center justify-center shadow-lg mb-3">
                  {{ initials(m) }}
                </div>
                <h3 class="font-bold text-slate-900 text-lg">{{ fullName(m) }}</h3>
                <p class="text-sm text-slate-500">@{{ m.username }}</p>
                <div class="flex flex-wrap justify-center gap-1.5 mt-3">
                  @for (r of m.roles; track r.id) {
                    <span class="px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wide
                                 {{ r.name === 'ADMIN' ? 'bg-purple-100 text-purple-700'
                                    : r.name === 'PROJECT_MANAGER' ? 'bg-amber-100 text-amber-700'
                                    : r.name === 'DEVELOPER' ? 'bg-indigo-100 text-indigo-700'
                                    : r.name === 'REPORTER' ? 'bg-emerald-100 text-emerald-700'
                                    : 'bg-slate-100 text-slate-700' }}">
                      {{ r.name.replace('_',' ') }}
                    </span>
                  }
                </div>
              </div>
              <div class="mt-6 pt-5 border-t border-slate-100 space-y-2 text-sm">
                <div class="flex justify-between"><span class="text-slate-500">Compte créé</span><span class="font-medium">{{ formatDate(m.createdAt) }}</span></div>
                <div class="flex justify-between"><span class="text-slate-500">Dernière connexion</span><span class="font-medium">{{ m.lastLogin ? formatDate(m.lastLogin) : 'Jamais' }}</span></div>
                <div class="flex justify-between"><span class="text-slate-500">Statut</span><span><app-badge kind="status" [value]="m.status" [label]="m.status"></app-badge></span></div>
              </div>
            </app-section-card>
          </div>

          <!-- Forms -->
          <div class="md:col-span-2 space-y-5">
            <app-section-card title="Informations personnelles" icon="M13 10V3L4 14h7v7l9-11h-7z">
              <form (ngSubmit)="updateProfile()" class="space-y-4">
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label class="text-sm font-medium text-slate-700 mb-1 block">Identifiant</label>
                    <input [value]="m.username" disabled class="w-full rounded-lg border-slate-300 px-4 py-2.5 border bg-slate-100 text-slate-500">
                  </div>
                  <div>
                    <label class="text-sm font-medium text-slate-700 mb-1 block">Email</label>
                    <input [(ngModel)]="form.email" name="pe" type="email" class="w-full rounded-lg border-slate-300 px-4 py-2.5 border">
                  </div>
                  <div>
                    <label class="text-sm font-medium text-slate-700 mb-1 block">Prénom</label>
                    <input [(ngModel)]="form.firstName" name="pfn" class="w-full rounded-lg border-slate-300 px-4 py-2.5 border">
                  </div>
                  <div>
                    <label class="text-sm font-medium text-slate-700 mb-1 block">Nom</label>
                    <input [(ngModel)]="form.lastName" name="pln" class="w-full rounded-lg border-slate-300 px-4 py-2.5 border">
                  </div>
                </div>
                <div class="flex justify-end gap-2 pt-2">
                  <button type="submit" class="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium shadow-sm hover:bg-indigo-500">
                    Enregistrer les modifications
                  </button>
                </div>
              </form>
            </app-section-card>

            <app-section-card title="Changer de mot de passe" icon="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z">
              <form (ngSubmit)="changePwd()" class="space-y-4 max-w-md">
                <div>
                  <label class="text-sm font-medium text-slate-700 mb-1 block">Mot de passe actuel</label>
                  <input [(ngModel)]="pwd.old" name="old" type="password" class="w-full rounded-lg border-slate-300 px-4 py-2.5 border">
                </div>
                <div>
                  <label class="text-sm font-medium text-slate-700 mb-1 block">Nouveau mot de passe</label>
                  <input [(ngModel)]="pwd.new" name="new" type="password" class="w-full rounded-lg border-slate-300 px-4 py-2.5 border">
                  <p class="mt-1 text-xs text-slate-500">Minimum 8 caractères</p>
                </div>
                <div>
                  <label class="text-sm font-medium text-slate-700 mb-1 block">Confirmer</label>
                  <input [(ngModel)]="pwd.confirm" name="conf" type="password" class="w-full rounded-lg border-slate-300 px-4 py-2.5 border">
                </div>
                <div class="flex justify-end">
                  <button type="submit" [disabled]="!canPwd()"
                          class="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium shadow-sm hover:bg-indigo-500 disabled:opacity-40">
                    Changer le mot de passe
                  </button>
                </div>
              </form>
            </app-section-card>

            <app-section-card title="Préférences de notifications" icon="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9">
              <div class="space-y-3">
                @for (n of notifPrefs; track n.key) {
                  <label class="flex items-center justify-between gap-4 p-3 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer">
                    <div class="flex-1 min-w-0">
                      <p class="text-sm font-medium text-slate-900">{{ n.label }}</p>
                      <p class="text-xs text-slate-500">{{ n.desc }}</p>
                    </div>
                    <input type="checkbox" [(ngModel)]="n.enabled"
                           class="w-5 h-5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500">
                  </label>
                }
                <p class="text-xs text-slate-400 italic pt-1"><i class="fa-solid fa-circle-info mr-1"></i>Les préférences seront bientôt sauvegardées côté serveur.</p>
              </div>
            </app-section-card>
          </div>
        </div>
      } @else {
        <app-empty-state title="Chargement du profil..."></app-empty-state>
      }
    </div>
  `
})
export class ProfileComponent implements OnInit {
  private api = inject(ApiService);
  private toast = inject(ToastService);
  readonly auth = inject(AuthService);

  readonly me = signal<UserDTO | null>(null);
  form = { email: '', firstName: '', lastName: '' };
  pwd = { old: '', new: '', confirm: '' };
  notifPrefs = [
    { key: 'ticketAssigned', label: 'Ticket qui m\'est assigné', desc: 'Quand un ticket m\'est assigné ou réassigné', enabled: true },
    { key: 'ticketCreated', label: 'Nouveau ticket dans mes projets', desc: 'Création d\'un ticket dans un projet dont je suis membre', enabled: true },
    { key: 'ticketStatus', label: 'Changement de statut', desc: 'Changement de statut d\'un ticket dont je suis l\'auteur ou l\'assigné', enabled: true },
    { key: 'newComment', label: 'Nouveau commentaire', desc: 'Un utilisateur commente un ticket auquel je participe', enabled: true },
    { key: 'mention', label: 'Je suis mentionné dans un commentaire', desc: '@mention dans un commentaire', enabled: true },
    { key: 'newsletter', label: 'Communiqués produit', desc: 'Annonces, nouveautés, maintenance', enabled: false },
  ];

  ngOnInit(): void {
    this.api.getMe().subscribe(u => {
      this.me.set(u);
      this.form = { email: u.email, firstName: u.firstName || '', lastName: u.lastName || '' };
    });
  }

  initials(u: UserDTO) {
    const f = (u.firstName || '').trim().charAt(0);
    const l = (u.lastName || '').trim().charAt(0);
    return (f || l || u.username.charAt(0)).toUpperCase();
  }
  fullName(u: UserDTO) { return [u.firstName, u.lastName].filter(Boolean).join(' ') || u.username; }
  formatDate(d: string) { return new Date(d).toLocaleDateString('fr-FR'); }

  updateProfile() {
    this.api.updateMyProfile(this.form).subscribe(u => {
      this.me.set(u);
      this.toast.success('Profil mis à jour');
    });
  }

  canPwd() { return this.pwd.old && this.pwd.new.length >= 8 && this.pwd.confirm === this.pwd.new; }
  changePwd() {
    if (!this.canPwd()) { this.toast.error('Veuillez saisir un mot de passe valide (≥ 8 caractères)'); return; }
    this.api.changeMyPassword(this.pwd.old, this.pwd.new).subscribe(() => {
      this.toast.success('Mot de passe modifié');
      this.pwd = { old: '', new: '', confirm: '' };
    });
  }
}

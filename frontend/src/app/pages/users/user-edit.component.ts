import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService, UserDTO, RoleDTO } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';
import { ToastService } from '../../services/toast.service';
import { SectionCardComponent } from '../../components/section-card.component';

@Component({
  selector: 'app-user-edit',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, SectionCardComponent],
  template: `
    <div class="space-y-5 max-w-4xl">
      <div class="flex items-center justify-between gap-3">
        <div>
          <button routerLink="/users" class="text-sm text-slate-500 hover:text-indigo-600 mb-1 inline-flex items-center gap-1">
            <i class="fa-solid fa-chevron-left text-xs"></i> Retour
          </button>
          <h1 class="text-2xl font-bold text-slate-900">{{ isEdit ? 'Modifier l\\'utilisateur' : 'Nouvel utilisateur' }}</h1>
        </div>
      </div>

      <form (ngSubmit)="submit()" class="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div class="md:col-span-2">
          <app-section-card [title]="isEdit ? 'Informations' : 'Création du compte'" icon="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z">
            <div class="space-y-4">
              <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label class="text-sm font-medium text-slate-700 mb-1 block">Identifiant <span class="text-red-500">*</span></label>
                  <input [(ngModel)]="form.username" name="un"
                         [disabled]="isEdit"
                         class="w-full rounded-lg border-slate-300 px-4 py-2.5 border disabled:bg-slate-100">
                </div>
                <div>
                  <label class="text-sm font-medium text-slate-700 mb-1 block">Email <span class="text-red-500">*</span></label>
                  <input [(ngModel)]="form.email" type="email" name="em" class="w-full rounded-lg border-slate-300 px-4 py-2.5 border">
                </div>
                <div>
                  <label class="text-sm font-medium text-slate-700 mb-1 block">Prénom</label>
                  <input [(ngModel)]="form.firstName" name="fn" class="w-full rounded-lg border-slate-300 px-4 py-2.5 border">
                </div>
                <div>
                  <label class="text-sm font-medium text-slate-700 mb-1 block">Nom</label>
                  <input [(ngModel)]="form.lastName" name="ln" class="w-full rounded-lg border-slate-300 px-4 py-2.5 border">
                </div>
                <div *ngIf="!isEdit">
                  <label class="text-sm font-medium text-slate-700 mb-1 block">Mot de passe <span class="text-red-500">*</span></label>
                  <input [(ngModel)]="form.password" type="password" name="pw" class="w-full rounded-lg border-slate-300 px-4 py-2.5 border">
                </div>
                <div *ngIf="isEdit">
                  <label class="text-sm font-medium text-slate-700 mb-1 block">Statut</label>
                  <select [(ngModel)]="form.status" name="st" class="w-full rounded-lg border-slate-300 px-4 py-2.5 border">
                    <option value="ACTIVE">Actif</option>
                    <option value="INACTIVE">Inactif</option>
                  </select>
                </div>
              </div>
            </div>
          </app-section-card>

          <app-section-card title="Rôles" icon="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z">
            <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
              @for (r of roles(); track r.id) {
                <label class="flex items-center gap-3 p-3 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer transition">
                  <input type="checkbox"
                         [checked]="form.roles.includes(r.name)"
                         (change)="toggleFormRole(r.name)"
                         class="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500">
                  <div class="flex-1 min-w-0">
                    <p class="font-semibold text-slate-900 text-sm">{{ r.name.replace('_',' ') }}</p>
                    @if (r.description) { <p class="text-xs text-slate-500 line-clamp-2">{{ r.description }}</p> }
                  </div>
                </label>
              }
            </div>
          </app-section-card>
        </div>

        <div>
          <app-section-card title="Résumé" icon="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z">
            <div class="space-y-4 text-sm">
              <div class="flex items-center gap-3 p-4 rounded-lg bg-slate-50 border border-slate-100">
                <div class="w-14 h-14 rounded-full gradient-bg text-white text-xl font-bold flex items-center justify-center flex-shrink-0">
                  {{ avatarInitials }}
                </div>
                <div class="min-w-0 flex-1">
                  <p class="font-semibold text-slate-900 truncate">{{ fullNamePreview }}</p>
                  <p class="text-xs text-slate-500 truncate">{{ form.username || '—' }}</p>
                </div>
              </div>
              <div>
                <p class="text-xs font-semibold uppercase text-slate-500 mb-1">Rôles sélectionnés</p>
                @if (form.roles.length === 0) {
                  <p class="text-xs text-slate-400 italic">Aucun rôle sélectionné</p>
                } @else {
                  <div class="flex flex-wrap gap-1.5">
                    @for (r of form.roles; track r) {
                      <span class="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 text-[11px] font-semibold uppercase">{{ r.replace('_',' ') }}</span>
                    }
                  </div>
                }
              </div>
              <div class="flex flex-col gap-2 pt-2">
                <button type="submit" [disabled]="!canSubmit()"
                        class="w-full px-4 py-2.5 rounded-lg bg-indigo-600 text-white font-medium shadow-sm hover:bg-indigo-500 disabled:opacity-40 transition">
                  <i class="fa-solid fa-check mr-2"></i>{{ isEdit ? 'Enregistrer' : 'Créer l\\'utilisateur' }}
                </button>
                <button type="button" (click)="cancel()"
                        class="w-full px-4 py-2.5 rounded-lg border border-slate-300 text-slate-700 font-medium hover:bg-slate-50 transition">
                  Annuler
                </button>
              </div>
            </div>
          </app-section-card>
        </div>
      </form>
    </div>
  `
})
export class UserEditComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private api = inject(ApiService);
  private toast = inject(ToastService);
  readonly auth = inject(AuthService);

  isEdit = false;
  userId = 0;
  form: {
    username: string; email: string; firstName: string; lastName: string;
    password: string; status: string; roles: string[];
  } = { username: '', email: '', firstName: '', lastName: '', password: '', status: 'ACTIVE', roles: [] };

  readonly roles = signal<RoleDTO[]>([]);

  ngOnInit(): void {
    this.api.getRoles().subscribe(r => this.roles.set(r));
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (id > 0) {
      this.isEdit = true;
      this.userId = id;
      this.api.getUser(id).subscribe(u => {
        this.form = {
          username: u.username, email: u.email,
          firstName: u.firstName || '', lastName: u.lastName || '',
          password: '', status: u.status,
          roles: u.roles.map(r => r.name),
        };
      });
    }
  }

  toggleFormRole(name: string) {
    const set = new Set(this.form.roles);
    if (set.has(name)) set.delete(name);
    else set.add(name);
    this.form.roles = [...set];
  }

  get avatarInitials(): string {
    const f = (this.form.firstName || this.form.username || '?').charAt(0);
    const l = this.form.lastName?.charAt(0) || '';
    return (f + l).toUpperCase();
  }
  get fullNamePreview(): string {
    return [this.form.firstName, this.form.lastName].filter(Boolean).join(' ') || this.form.username || '—';
  }

  canSubmit() {
    const base = this.form.username.trim() && /.+@.+\..+/.test(this.form.email || '');
    return this.isEdit ? base : base && this.form.password.length >= 4;
  }

  submit() {
    if (!this.canSubmit()) {
      this.toast.error('Formulaire incomplet'); return;
    }
    const body: any = { ...this.form };
    if (this.isEdit) {
      delete body.password;
      this.api.updateUser(this.userId, body).subscribe(u => {
        this.toast.success('Utilisateur mis à jour');
        this.router.navigate(['/users']);
      });
    } else {
      this.api.createUser(body).subscribe(u => {
        this.toast.success('Utilisateur créé');
        this.router.navigate(['/users']);
      });
    }
  }

  cancel() { this.router.navigate(['/users']); }
}

import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService, UserDTO, RoleDTO } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';
import { ToastService } from '../../services/toast.service';
import { ConfirmDialogService } from '../../services/confirm-dialog.service';
import { SectionCardComponent } from '../../components/section-card.component';
import { BadgeComponent } from '../../components/badge.component';
import { PaginationComponent } from '../../components/pagination.component';
import { EmptyStateComponent } from '../../components/empty-state.component';
import { ModalComponent } from '../../components/modal.component';

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, SectionCardComponent, BadgeComponent, PaginationComponent, EmptyStateComponent, ModalComponent],
  template: `
    <div class="space-y-5">
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 class="text-2xl font-bold text-slate-900">Gestion des utilisateurs</h1>
          <p class="text-sm text-slate-500 mt-0.5">{{ totalUsers }} utilisateur(s) • {{ activeCount }} actif(s) • {{ admins() }} admin(s)</p>
        </div>
        <div class="flex items-center gap-2">
          <div class="relative">
            <span class="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400"><i class="fa-solid fa-magnifying-glass"></i></span>
            <input [(ngModel)]="search" type="search" placeholder="Rechercher..."
                   class="pl-10 pr-4 py-2 rounded-lg border-slate-300 border text-sm focus:ring-indigo-500 focus:border-indigo-500 w-full sm:w-64">
          </div>
          <button (click)="router.navigate(['/users/new'])"
                  class="px-3.5 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium shadow-sm hover:bg-indigo-500 transition flex items-center gap-2">
            <i class="fa-solid fa-plus"></i> Nouvel utilisateur
          </button>
        </div>
      </div>

      <app-section-card title="Liste des utilisateurs" icon="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z">
        <div class="overflow-x-auto rounded-lg border border-slate-200">
          <table class="w-full text-sm">
            <thead class="bg-slate-50 text-slate-600">
              <tr>
                <th class="text-left font-semibold px-4 py-3">Utilisateur</th>
                <th class="text-left font-semibold px-4 py-3">Email</th>
                <th class="text-left font-semibold px-4 py-3">Statut</th>
                <th class="text-left font-semibold px-4 py-3">Rôles</th>
                <th class="text-left font-semibold px-4 py-3">Dernière connexion</th>
                <th class="text-right font-semibold px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              @for (u of pagedUsers(); track u.id) {
                <tr class="hover:bg-slate-50 transition">
                  <td class="px-4 py-3">
                    <div class="flex items-center gap-3">
                      <div class="w-9 h-9 rounded-full gradient-bg text-white text-xs font-bold flex items-center justify-center flex-shrink-0">
                        {{ initials(u) }}
                      </div>
                      <div class="min-w-0">
                        <p class="font-medium text-slate-900 line-clamp-1">{{ fullName(u) }}</p>
                        <p class="text-xs text-slate-500">{{ u.username }}</p>
                      </div>
                    </div>
                  </td>
                  <td class="px-4 py-3 text-slate-600">{{ u.email }}</td>
                  <td class="px-4 py-3">
                    <app-badge kind="status" [value]="u.status" [label]="u.status"></app-badge>
                  </td>
                  <td class="px-4 py-3">
                    <div class="flex flex-wrap gap-1">
                      @for (r of u.roles; track r.id) {
                        <span class="px-2 py-0.5 rounded-full text-[11px] font-semibold uppercase tracking-wide
                                     {{ r.name === 'ADMIN' ? 'bg-purple-100 text-purple-700'
                                        : r.name === 'PROJECT_MANAGER' ? 'bg-amber-100 text-amber-700'
                                        : r.name === 'DEVELOPER' ? 'bg-indigo-100 text-indigo-700'
                                        : r.name === 'REPORTER' ? 'bg-emerald-100 text-emerald-700'
                                        : 'bg-slate-100 text-slate-700' }}">
                          {{ r.name.replace('_', ' ') }}
                        </span>
                      }
                      @empty { <span class="text-xs text-slate-400">Aucun</span> }
                    </div>
                  </td>
                  <td class="px-4 py-3 text-slate-500 text-xs">{{ u.lastLogin ? formatDate(u.lastLogin) : 'Jamais' }}</td>
                  <td class="px-4 py-3">
                    <div class="flex items-center justify-end gap-1.5">
                      <button [routerLink]="['/users', u.id, 'edit']"
                              class="px-3 py-1.5 rounded-md text-xs border border-slate-300 text-slate-700 hover:bg-slate-50">
                        <i class="fa-solid fa-pen mr-1"></i>Modifier
                      </button>
                      <button (click)="openRoleModal(u)"
                              class="px-3 py-1.5 rounded-md text-xs border border-indigo-200 text-indigo-700 hover:bg-indigo-50">
                        <i class="fa-solid fa-user-gear mr-1"></i>Rôles
                      </button>
                      <button *ngIf="u.status === 'ACTIVE'" (click)="askToggle(u, false)"
                              class="px-3 py-1.5 rounded-md text-xs border border-amber-200 text-amber-700 hover:bg-amber-50">
                        <i class="fa-solid fa-toggle-on mr-1"></i>Désactiver
                      </button>
                      <button *ngIf="u.status !== 'ACTIVE'" (click)="askToggle(u, true)"
                              class="px-3 py-1.5 rounded-md text-xs border border-emerald-200 text-emerald-700 hover:bg-emerald-50">
                        <i class="fa-solid fa-toggle-off mr-1"></i>Activer
                      </button>
                    </div>
                  </td>
                </tr>
              }
              @empty {
                <tr><td colspan="6"><app-empty-state title="Aucun utilisateur trouvé"></app-empty-state></td></tr>
              }
            </tbody>
          </table>
        </div>
        <app-pagination [page]="page" [size]="size" [totalElements]="filteredUsers().length"
                        (pageChange)="page = $event"></app-pagination>
      </app-section-card>

      <!-- Modal rôles -->
      <app-modal [(open)]="roleModalOpen" title="Gestion des rôles" maxWidth="420px">
        @if (roleUser(); as u) {
          <div class="mb-4 p-3 rounded-lg bg-slate-50 border border-slate-200 text-sm">
            <span class="font-semibold text-slate-800">{{ fullName(u) }}</span>
            <span class="text-slate-500 ml-2">• {{ u.username }}</span>
          </div>
          <div class="space-y-2">
            @for (r of allRoles(); track r.id) {
              <label class="flex items-center gap-3 p-3 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer">
                <input type="checkbox"
                       [checked]="hasRole(u, r.name)"
                       (change)="toggleRole(u, r.name)"
                       class="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500">
                <div class="flex-1 min-w-0">
                  <p class="font-medium text-slate-900 text-sm">{{ r.name.replace('_', ' ') }}</p>
                  @if (r.description) { <p class="text-xs text-slate-500">{{ r.description }}</p> }
                </div>
              </label>
            }
          </div>
          <div class="flex justify-end gap-2 pt-4 mt-4 border-t border-slate-100">
            <button type="button" (click)="roleModalOpen = false" class="px-4 py-2 rounded-lg border border-slate-300 text-sm text-slate-700 hover:bg-slate-50">Fermer</button>
          </div>
        }
      </app-modal>
    </div>
  `
})
export class UsersComponent implements OnInit {
  readonly router = inject(Router);
  private api = inject(ApiService);
  private toast = inject(ToastService);
  private confirm = inject(ConfirmDialogService);
  readonly auth = inject(AuthService);

  readonly allUsers = signal<UserDTO[]>([]);
  readonly allRoles = signal<RoleDTO[]>([]);
  search = '';
  page = 0;
  size = 10;

  roleModalOpen = false;
  roleUser = signal<UserDTO | null>(null);

  ngOnInit(): void {
    this.refresh();
  }

  private refresh() {
    this.api.getUsers().subscribe(u => this.allUsers.set(u));
    this.api.getRoles().subscribe(r => this.allRoles.set(r));
  }

  filteredUsers() {
    const s = this.search.trim().toLowerCase();
    if (!s) return this.allUsers();
    return this.allUsers().filter(u =>
      u.username.toLowerCase().includes(s) ||
      u.email.toLowerCase().includes(s) ||
      (u.firstName || '').toLowerCase().includes(s) ||
      (u.lastName || '').toLowerCase().includes(s)
    );
  }

  pagedUsers() {
    const arr = this.filteredUsers();
    return arr.slice(this.page * this.size, (this.page + 1) * this.size);
  }

  get totalUsers() { return this.allUsers().length; }
  get activeCount() { return this.allUsers().filter(u => u.status === 'ACTIVE').length; }
  admins() { return this.allUsers().filter(u => u.roles?.some(r => r.name === 'ADMIN')).length; }

  initials(u: UserDTO) {
    const f = (u.firstName || '').trim().charAt(0);
    const l = (u.lastName || '').trim().charAt(0);
    return (f || l || u.username.charAt(0)).toUpperCase();
  }
  fullName(u: UserDTO) { return [u.firstName, u.lastName].filter(Boolean).join(' ') || u.username; }
  formatDate(d: string) { return new Date(d).toLocaleDateString('fr-FR'); }

  hasRole(u: UserDTO, roleName: string) {
    return u.roles?.some(r => r.name === roleName) ?? false;
  }
  openRoleModal(u: UserDTO) {
    this.roleUser.set(u);
    this.roleModalOpen = true;
  }
  toggleRole(u: UserDTO, roleName: string) {
    const has = this.hasRole(u, roleName);
    const obs = has ? this.api.removeRole(u.id, roleName) : this.api.assignRole(u.id, roleName);
    obs.subscribe({
      next: () => {
        this.toast.success(has ? 'Rôle retiré' : 'Rôle attribué');
        this.refresh();
        if (this.roleUser()?.id === u.id) {
          const updated = this.allUsers().find(x => x.id === u.id);
          if (updated) this.roleUser.set(updated);
        }
      }
    });
  }

  async askToggle(u: UserDTO, active: boolean) {
    const ok = await this.confirm.ask({
      title: active ? 'Activer le compte ?' : 'Désactiver le compte ?',
      message: `${this.fullName(u)} ne ${active ? 'pourra plus' : 'pourra à nouveau'} se connecter.`,
      danger: !active,
    });
    if (ok) this.api.activateUser(u.id, active).subscribe(() => {
      this.toast.success(active ? 'Compte activé' : 'Compte désactivé');
      this.refresh();
    });
  }
}

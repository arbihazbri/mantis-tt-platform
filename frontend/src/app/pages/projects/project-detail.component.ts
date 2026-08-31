import { Component, OnInit, Input, CUSTOM_ELEMENTS_SCHEMA, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  ApiService,
  Project,
  ProjectMemberDTO,
  CategoryDTO,
  VersionDTO,
  Ticket,
  DashboardStats,
  UserDTO,
  RoleDTO
} from '../../services/api.service';
import { AuthService } from '../../services/auth.service';
import { ToastService } from '../../services/toast.service';
import { ConfirmDialogService } from '../../services/confirm-dialog.service';
import { BadgeComponent } from '../../components/badge.component';
import { EmptyStateComponent } from '../../components/empty-state.component';
import { SectionCardComponent } from '../../components/section-card.component';
import { PaginationComponent } from '../../components/pagination.component';
import { ModalComponent } from '../../components/modal.component';

type Tab = 'overview' | 'tickets' | 'members' | 'categories' | 'versions' | 'settings';


@Component({
  selector: 'kpi-card',
  standalone: true,
  template: `
    <div class="p-4 rounded-xl border border-slate-200 bg-white shadow-sm">
      <div class="flex items-center gap-3 mb-2">
        <div class="w-10 h-10 rounded-lg flex items-center justify-center text-white shadow-sm"
             [class]="colorClasses()">
          <i class="fa-solid" [class]="icon"></i>
        </div>
        <span class="text-xs font-semibold uppercase tracking-wide text-slate-500">{{ label }}</span>
      </div>
      <p class="text-2xl font-bold text-slate-900">{{ value }}</p>
    </div>
  `
})
export class KpiCardComponent {
  @Input() color: 'indigo' | 'amber' | 'emerald' | 'rose' | 'violet' = 'indigo';
  @Input() value: number | string = 0;
  @Input() label = '';
  @Input() icon = 'fa-ticket';
  colorClasses() {
    return ({
      indigo: 'bg-indigo-500', amber: 'bg-amber-500', emerald: 'bg-emerald-500',
      rose: 'bg-rose-500', violet: 'bg-violet-500'
    } as const)[this.color];
  }
}

@Component({
  selector: 'bar-chart',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (entries().length === 0) {
      <p class="text-xs text-slate-400 italic text-center py-6">Aucune donnée disponible</p>
    } @else {
      <ul class="space-y-3">
        @for (e of entries(); track e.key) {
          <li>
            <div class="flex items-center justify-between text-xs mb-1.5">
              <span class="font-semibold text-slate-700 uppercase tracking-wide">{{ e.key.replaceAll('_',' ') }}</span>
              <span class="text-slate-500 font-bold">{{ e.value }}</span>
            </div>
            <div class="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
              <div class="h-full rounded-full transition-all"
                   [class]="colorClass"
                   [style.width]="pct(e.value) + '%'"></div>
            </div>
          </li>
        }
      </ul>
    }
  `
})
export class BarChartComponent {
  @Input() data: Record<string, number> = {};
  @Input() colorClass = 'bg-indigo-500';
  entries() { return Object.entries(this.data || {}).slice(0, 6).map(([key, value]) => ({ key, value })); }
  private get total() { return this.entries().reduce((s, e) => s + (e.value || 0), 0); }
  pct(v: number) { return this.total === 0 ? 0 : Math.round((v * 100) / this.total); }
}

@Component({
  selector: 'recent-tickets-table',
  standalone: true,
  imports: [CommonModule, RouterLink, BadgeComponent],
  template: `
    <div class="overflow-x-auto rounded-lg border border-slate-200">
      <table class="w-full text-sm">
        <thead class="bg-slate-50 text-slate-600">
          <tr>
            <th class="text-left font-semibold px-3 py-2.5">#</th>
            <th class="text-left font-semibold px-3 py-2.5">Titre</th>
            <th class="text-left font-semibold px-3 py-2.5">Statut</th>
            <th class="text-left font-semibold px-3 py-2.5">Priorité</th>
            <th class="text-left font-semibold px-3 py-2.5">Date</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          @for (t of tickets; track t.id) {
            <tr class="hover:bg-slate-50 cursor-pointer" [routerLink]="['/tickets', t.id]">
              <td class="px-3 py-2.5 font-mono text-xs font-bold text-indigo-600">#{{ t.id }}</td>
              <td class="px-3 py-2.5 text-slate-800 font-medium line-clamp-1">{{ t.title }}</td>
              <td class="px-3 py-2.5"><app-badge kind="status" [value]="t.status" [label]="t.status.replaceAll('_',' ')"></app-badge></td>
              <td class="px-3 py-2.5"><app-badge kind="priority" [value]="t.priority" [label]="t.priority.replaceAll('_',' ')"></app-badge></td>
              <td class="px-3 py-2.5 text-xs text-slate-500">{{ formatDate(t.createdAt) }}</td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `
})
export class RecentTicketsTableComponent {
  @Input() tickets: Ticket[] = [];
  formatDate(iso: string | null) { return iso ? new Date(iso).toLocaleDateString('fr-FR') : '—'; }
}

// @ts-ignore
@Component({
  selector: 'app-project-detail',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, BadgeComponent, EmptyStateComponent, SectionCardComponent, PaginationComponent, ModalComponent, KpiCardComponent, BarChartComponent, RecentTicketsTableComponent],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    @if (project(); as p) {
      <div class="space-y-5">
        <!-- Header -->
        <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <nav class="text-sm text-slate-500 mb-1">
              <a routerLink="/projects" class="hover:text-indigo-600">Projets</a>
              <span class="mx-2">/</span>
              <span class="text-slate-800 font-medium">{{ p.name }}</span>
            </nav>
            <div class="flex items-center gap-3 flex-wrap">
              <div class="w-12 h-12 rounded-xl gradient-bg text-white flex items-center justify-center font-bold text-xl shadow-sm">
                {{ (p.name || '?').charAt(0).toUpperCase() }}
              </div>
              <div>
                <h1 class="text-2xl font-bold text-slate-900">{{ p.name }}</h1>
                <p class="text-sm text-slate-500">Identifiant : <b>{{ p.identifier }}</b> • Créé le {{ formatDate(p.createdAt) }}</p>
              </div>
              <app-badge kind="status" [value]="p.status" [label]="p.status.replace('_', ' ')"></app-badge>
            </div>
          </div>
          <div class="flex flex-wrap gap-2">
            <a [routerLink]="['/tickets/new']" [queryParams]="{ projectId: p.id }"
                    class="px-3.5 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium shadow-sm hover:bg-indigo-500 transition flex items-center gap-2">
              <i class="fa-solid fa-plus text-xs"></i> Nouveau ticket
            </a>
            <a [routerLink]="['/tickets']" [queryParams]="{ projectId: p.id }"
               class="px-3.5 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-white text-sm font-medium transition flex items-center gap-2">
              <i class="fa-solid fa-list"></i> Tous les tickets
            </a>
            <button *ngIf="canEdit()" (click)="router.navigate(['/projects', p.id, 'edit'])"
                    class="px-3.5 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-white text-sm font-medium transition flex items-center gap-2">
              <i class="fa-solid fa-pen"></i> Modifier
            </button>
            <button *ngIf="auth.hasRole('ADMIN')" (click)="askDelete()"
                    class="px-3.5 py-2 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 text-sm font-medium transition">
              <i class="fa-solid fa-trash"></i>
            </button>
          </div>
        </div>

        @if (p.description) {
          <div class="p-4 rounded-xl bg-indigo-50/40 border border-indigo-100 text-sm text-slate-700 whitespace-pre-wrap">
            {{ p.description }}
          </div>
        }

        <!-- Tabs -->
        <div class="bg-white rounded-xl border border-slate-200 shadow-sm">
          <div class="border-b border-slate-200 overflow-x-auto">
            <nav class="flex min-w-max">
              @for (tab of tabs; track tab.key) {
                <button (click)="activeTab.set(tab.key)"
                        class="px-5 py-3.5 text-sm font-medium border-b-2 whitespace-nowrap transition"
                        [class.border-indigo-600]="activeTab() === tab.key"
                        [class.text-indigo-600]="activeTab() === tab.key"
                        [class.border-transparent]="activeTab() !== tab.key"
                        [class.text-slate-600]="activeTab() !== tab.key">
                  <i class="fa-solid mr-2" [class]="tab.icon"></i>{{ tab.label }}
                </button>
              }
            </nav>
          </div>
          <div class="p-5">

            <!-- OVERVIEW -->
            @if (activeTab() === 'overview') {
              @if (stats(); as s) {
                <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                  <kpi-card color="indigo" [value]="s.totalTickets" label="Tickets" icon="fa-ticket"></kpi-card>
                  <kpi-card color="amber" [value]="s.openTickets" label="Ouverts" icon="fa-clock"></kpi-card>
                  <kpi-card color="emerald" [value]="(s.closedTickets ?? 0) + (s.resolvedTickets ?? 0)" label="Fermés/Résolus" icon="fa-circle-check"></kpi-card>
                  <kpi-card color="rose" [value]="s.overdueTickets" label="En retard" icon="fa-calendar-xmark"></kpi-card>
                </div>

                <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <app-section-card title="Répartition par statut" icon="M13 10V3L4 14h7v7l9-11h-7z">
                    <bar-chart [data]="s.ticketsByStatus" colorClass="bg-indigo-500"></bar-chart>
                  </app-section-card>
                  <app-section-card title="Répartition par priorité" icon="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z">
                    <bar-chart [data]="s.ticketsByPriority" colorClass="bg-amber-500"></bar-chart>
                  </app-section-card>
                  <app-section-card title="Répartition par type" icon="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2">
                    <bar-chart [data]="s.ticketsByType" colorClass="bg-purple-500"></bar-chart>
                  </app-section-card>
                  <app-section-card title="Assignations" icon="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z">
                    <bar-chart [data]="s.ticketsByAssignee || {}" colorClass="bg-cyan-500"></bar-chart>
                  </app-section-card>
                </div>

                @if (s.recentTickets?.length) {
                  <div class="mt-6">
                    <h3 class="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
                      <i class="fa-regular fa-clock text-indigo-600"></i>
                      Tickets récents
                    </h3>
                    <recent-tickets-table [tickets]="s.recentTickets"></recent-tickets-table>
                  </div>
                }
              }
            }

            <!-- TICKETS -->
            @if (activeTab() === 'tickets') {
              <div class="mb-4">
                <button (click)="router.navigate(['/tickets/new'], { queryParams: { projectId: p.id } })"
                        class="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium shadow-sm hover:bg-indigo-500 transition">
                  <i class="fa-solid fa-plus mr-2"></i>Créer un ticket
                </button>
              </div>
              <div class="overflow-x-auto rounded-lg border border-slate-200">
                <table class="w-full text-sm">
                  <thead class="bg-slate-50 text-slate-600">
                    <tr>
                      <th class="text-left font-semibold px-4 py-3">#</th>
                      <th class="text-left font-semibold px-4 py-3">Titre</th>
                      <th class="text-left font-semibold px-4 py-3">Statut</th>
                      <th class="text-left font-semibold px-4 py-3">Priorité</th>
                      <th class="text-left font-semibold px-4 py-3">Assigné</th>
                      <th class="text-left font-semibold px-4 py-3">Catégorie</th>
                      <th class="text-left font-semibold px-4 py-3">Date</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-slate-100">
                    @for (t of ticketsPage.content || []; track t.id) {
                      <tr class="hover:bg-slate-50 cursor-pointer transition" [routerLink]="['/tickets', t.id]">
                        <td class="px-4 py-3 font-mono text-indigo-600 font-semibold">#{{ t.id }}</td>
                        <td class="px-4 py-3 font-medium text-slate-800 line-clamp-1">{{ t.title }}</td>
                        <td class="px-4 py-3"><app-badge kind="status" [value]="t.status" [label]="t.status.replace('_',' ')"></app-badge></td>
                        <td class="px-4 py-3"><app-badge kind="priority" [value]="t.priority" [label]="t.priority.replace('_',' ')"></app-badge></td>
                        <td class="px-4 py-3 text-slate-600">{{ t.assigneeName || '—' }}</td>
                        <td class="px-4 py-3 text-slate-600">{{ t.categoryName || '—' }}</td>
                        <td class="px-4 py-3 text-slate-500 text-xs">{{ formatDate(t.createdAt) }}</td>
                      </tr>
                    }
                    @empty {
                      <tr><td colspan="7"><app-empty-state title="Aucun ticket pour ce projet"></app-empty-state></td></tr>
                    }
                  </tbody>
                </table>
              </div>
              <app-pagination [page]="ticketsPage.number" [size]="ticketsPage.size || 10"
                              [totalElements]="ticketsPage.totalElements || 0"
                              (pageChange)="onTicketPageChange($event)"></app-pagination>
            }

            <!-- MEMBERS -->
            @if (activeTab() === 'members') {
              <div class="mb-4 flex flex-wrap gap-2 items-center justify-between">
                <h3 class="text-sm font-semibold text-slate-700">{{ members().length }} membre(s) du projet</h3>
                <button *ngIf="canEdit()" (click)="addMemberOpen = true"
                        class="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-500 shadow-sm transition">
                  <i class="fa-solid fa-user-plus mr-2"></i>Ajouter un membre
                </button>
              </div>
              <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                @for (m of members(); track m.userId) {
                  <div class="flex items-center gap-3 p-3 rounded-lg border border-slate-200 hover:bg-slate-50 transition">
                    <div class="w-10 h-10 rounded-full gradient-bg flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
                      {{ (m.fullName || m.username || '?').charAt(0).toUpperCase() }}
                    </div>
                    <div class="flex-1 min-w-0">
                      <p class="font-medium text-slate-900">{{ m.fullName || m.username }}</p>
                      <p class="text-xs text-slate-500 truncate">{{ m.email }} • rejoint le {{ formatDate(m.joinedAt) }}</p>
                    </div>
                    <span *ngIf="m.roleName"
                          class="px-2 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">{{ m.roleName }}</span>
                    <button *ngIf="canEdit()" (click)="askRemoveMember(m)"
                            class="p-2 rounded-md text-red-600 hover:bg-red-50 border border-red-200">
                      <i class="fa-solid fa-user-minus text-xs"></i>
                    </button>
                  </div>
                }
                @empty { <app-empty-state title="Aucun membre" description="Commencez par ajouter les membres qui travailleront sur ce projet."></app-empty-state> }
              </div>

              <!-- Add member modal -->
              <app-modal [(open)]="addMemberOpen" title="Ajouter un membre au projet">
                <form (ngSubmit)="submitAddMember()" class="space-y-4">
                  <div>
                    <label class="text-sm font-medium text-slate-700 mb-1 block">Utilisateur</label>
                    <select [(ngModel)]="addMemberUserId" name="u" class="w-full rounded-lg border-slate-300 px-4 py-2.5 border">
                      <option [ngValue]="0">-- Choisir un utilisateur --</option>
                      @for (u of nonMembers(); track u.id) {
                        <option [ngValue]="u.id">{{ u.username }} — {{ [u.firstName, u.lastName].filter(Boolean).join(' ') || u.username }}</option>
                      }
                    </select>
                  </div>
                  <div>
                    <label class="text-sm font-medium text-slate-700 mb-1 block">Rôle dans le projet</label>
                    <select [(ngModel)]="addMemberRoleId" name="r" class="w-full rounded-lg border-slate-300 px-4 py-2.5 border">
                      <option [ngValue]="0">-- Choisir un rôle --</option>
                      @for (r of allRoles(); track r.id) {
                        <option [ngValue]="r.id">{{ r.name }}</option>
                      }
                    </select>
                  </div>
                  <div class="flex justify-end gap-2 pt-2">
                    <button type="button" (click)="addMemberOpen = false" class="px-4 py-2 rounded-lg border border-slate-300 text-sm text-slate-700 hover:bg-slate-50">Annuler</button>
                    <button type="submit" class="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-500">Ajouter</button>
                  </div>
                </form>
              </app-modal>
            }

            <!-- CATEGORIES -->
            @if (activeTab() === 'categories') {
              <div class="mb-4 flex flex-wrap gap-2 items-center justify-between">
                <h3 class="text-sm font-semibold text-slate-700">Catégories du projet</h3>
                <button *ngIf="canEdit()" (click)="openCategoryModal()"
                        class="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-500 shadow-sm transition">
                  <i class="fa-solid fa-plus mr-2"></i>Nouvelle catégorie
                </button>
              </div>
              <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                @for (c of categories(); track c.id) {
                  <div class="p-4 rounded-lg border border-slate-200 hover:shadow-sm transition">
                    <div class="flex items-start justify-between mb-1.5">
                      <h4 class="font-semibold text-slate-900">{{ c.name }}</h4>
                      <app-badge kind="status" [value]="c.status" [label]="c.status"></app-badge>
                    </div>
                    <p class="text-xs text-slate-500 line-clamp-2 min-h-[2rem]">{{ c.description || 'Aucune description' }}</p>
                    <p class="text-xs text-slate-500 mt-2">
                      <i class="fa-solid fa-user-check mr-1"></i>
                      Assigné par défaut : <b>{{ c.defaultAssigneeName || 'Aucun' }}</b>
                    </p>
                    @if (canEdit()) {
                      <div class="flex gap-1.5 mt-3">
                        <button (click)="openCategoryModal(c)"
                                class="flex-1 px-3 py-1.5 text-xs rounded-md border border-slate-300 text-slate-700 hover:bg-slate-50">Modifier</button>
                        <button (click)="askDeleteCategory(c)"
                                class="px-3 py-1.5 text-xs rounded-md border border-red-200 text-red-700 hover:bg-red-50">Supprimer</button>
                      </div>
                    }
                  </div>
                }
                @empty { <app-empty-state title="Aucune catégorie"></app-empty-state> }
              </div>

              <app-modal [(open)]="categoryModalOpen" title="Catégorie">
                <form (ngSubmit)="submitCategory()" class="space-y-4">
                  <div>
                    <label class="text-sm font-medium text-slate-700 mb-1 block">Nom <span class="text-red-500">*</span></label>
                    <input [(ngModel)]="catForm.name" name="n" class="w-full rounded-lg border-slate-300 px-4 py-2.5 border">
                  </div>
                  <div>
                    <label class="text-sm font-medium text-slate-700 mb-1 block">Description</label>
                    <textarea rows="3" [(ngModel)]="catForm.description" name="d" class="w-full rounded-lg border-slate-300 px-4 py-2.5 border"></textarea>
                  </div>
                  <div>
                    <label class="text-sm font-medium text-slate-700 mb-1 block">Assigné par défaut</label>
                    <select [(ngModel)]="catForm.defaultAssigneeId" name="a" class="w-full rounded-lg border-slate-300 px-4 py-2.5 border">
                      <option [ngValue]="0">-- Aucun --</option>
                      @for (u of membersUsers(); track u.id) {
                        <option [ngValue]="u.id">{{ u.username }}</option>
                      }
                    </select>
                  </div>
                  <div>
                    <label class="text-sm font-medium text-slate-700 mb-1 block">Statut</label>
                    <select [(ngModel)]="catForm.status" name="s" class="w-full rounded-lg border-slate-300 px-4 py-2.5 border">
                      <option value="ACTIVE">Active</option>
                      <option value="INACTIVE">Inactive</option>
                    </select>
                  </div>
                  <div class="flex justify-end gap-2 pt-2">
                    <button type="button" (click)="categoryModalOpen = false" class="px-4 py-2 rounded-lg border border-slate-300 text-sm text-slate-700 hover:bg-slate-50">Annuler</button>
                    <button type="submit" class="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-500">Enregistrer</button>
                  </div>
                </form>
              </app-modal>
            }

            <!-- VERSIONS -->
            @if (activeTab() === 'versions') {
              <div class="mb-4 flex flex-wrap gap-2 items-center justify-between">
                <h3 class="text-sm font-semibold text-slate-700">Versions / Releases</h3>
                <button *ngIf="canEdit()" (click)="openVersionModal()"
                        class="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-500 shadow-sm transition">
                  <i class="fa-solid fa-plus mr-2"></i>Nouvelle version
                </button>
              </div>
              <div class="space-y-3">
                @for (v of versions(); track v.id) {
                  <div class="p-4 rounded-lg border border-slate-200">
                    <div class="flex items-start justify-between gap-4 mb-3">
                      <div class="flex-1 min-w-0">
                        <div class="flex items-center gap-2 flex-wrap mb-1">
                          <h4 class="font-semibold text-slate-900">{{ v.name }}</h4>
                          <span class="px-2 py-0.5 rounded-full text-xs bg-indigo-100 text-indigo-700 font-bold">{{ v.versionNumber }}</span>
                          <app-badge kind="status" [value]="v.status" [label]="v.status.replace('_',' ')"></app-badge>
                        </div>
                        @if (v.description) {
                          <p class="text-sm text-slate-600 line-clamp-2">{{ v.description }}</p>
                        }
                      </div>
                      @if (canEdit()) {
                        <div class="flex gap-1.5 flex-shrink-0">
                          <button (click)="openVersionModal(v)" class="px-3 py-1.5 text-xs rounded-md border border-slate-300 text-slate-700 hover:bg-slate-50">Modifier</button>
                          <button (click)="askDeleteVersion(v)" class="px-3 py-1.5 text-xs rounded-md border border-red-200 text-red-700 hover:bg-red-50">Supprimer</button>
                        </div>
                      }
                    </div>
                    <div class="grid grid-cols-2 md:grid-cols-5 gap-3 text-sm">
                      <div>
                        <p class="text-xs text-slate-500 mb-0.5">Date prévue</p>
                        <p class="font-medium">{{ v.plannedDate ? formatDate(v.plannedDate) : '—' }}</p>
                      </div>
                      <div>
                        <p class="text-xs text-slate-500 mb-0.5">Date de release</p>
                        <p class="font-medium">{{ v.releaseDate ? formatDate(v.releaseDate) : '—' }}</p>
                      </div>
                      <div>
                        <p class="text-xs text-slate-500 mb-0.5">Tickets</p>
                        <p class="font-medium">{{ v.ticketCount || 0 }}</p>
                      </div>
                      <div>
                        <p class="text-xs text-slate-500 mb-0.5">Résolus</p>
                        <p class="font-medium text-emerald-600">{{ v.resolvedTicketCount || 0 }}</p>
                      </div>
                      <div>
                        <p class="text-xs text-slate-500 mb-0.5">Avancement</p>
                        <div class="w-full bg-slate-100 rounded-full h-2 mt-1 overflow-hidden">
                          <div class="h-full gradient-bg rounded-full" [style.width]="(v.completionPercent || 0) + '%'"></div>
                        </div>
                        <p class="text-xs text-slate-500 mt-0.5">{{ v.completionPercent || 0 }}% • {{ v.blockerTicketCount || 0 }} blocker</p>
                      </div>
                    </div>
                  </div>
                }
                @empty { <app-empty-state title="Aucune version"></app-empty-state> }
              </div>

              <app-modal [(open)]="versionModalOpen" title="Version">
                <form (ngSubmit)="submitVersion()" class="space-y-4">
                  <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label class="text-sm font-medium text-slate-700 mb-1 block">Nom <span class="text-red-500">*</span></label>
                      <input [(ngModel)]="vForm.name" name="n" class="w-full rounded-lg border-slate-300 px-4 py-2.5 border" placeholder="Version 1.0">
                    </div>
                    <div>
                      <label class="text-sm font-medium text-slate-700 mb-1 block">Numéro <span class="text-red-500">*</span></label>
                      <input [(ngModel)]="vForm.versionNumber" name="vn" class="w-full rounded-lg border-slate-300 px-4 py-2.5 border font-mono" placeholder="1.0.0">
                    </div>
                  </div>
                  <div>
                    <label class="text-sm font-medium text-slate-700 mb-1 block">Description</label>
                    <textarea rows="3" [(ngModel)]="vForm.description" name="vd" class="w-full rounded-lg border-slate-300 px-4 py-2.5 border"></textarea>
                  </div>
                  <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label class="text-sm font-medium text-slate-700 mb-1 block">Statut</label>
                      <select [(ngModel)]="vForm.status" name="vs" class="w-full rounded-lg border-slate-300 px-4 py-2.5 border">
                        <option value="PLANNED">Planifiée</option>
                        <option value="IN_PROGRESS">En cours</option>
                        <option value="RELEASED">Publiée</option>
                        <option value="ARCHIVED">Archivée</option>
                      </select>
                    </div>
                    <div>
                      <label class="text-sm font-medium text-slate-700 mb-1 block">Date prévue</label>
                      <input type="datetime-local" [(ngModel)]="vForm.plannedDateStr" name="vp" class="w-full rounded-lg border-slate-300 px-4 py-2.5 border">
                    </div>
                    <div>
                      <label class="text-sm font-medium text-slate-700 mb-1 block">Date de release</label>
                      <input type="datetime-local" [(ngModel)]="vForm.releaseDateStr" name="vr" class="w-full rounded-lg border-slate-300 px-4 py-2.5 border">
                    </div>
                  </div>
                  <div class="flex justify-end gap-2 pt-2">
                    <button type="button" (click)="versionModalOpen = false" class="px-4 py-2 rounded-lg border border-slate-300 text-sm text-slate-700 hover:bg-slate-50">Annuler</button>
                    <button type="submit" class="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-500">Enregistrer</button>
                  </div>
                </form>
              </app-modal>
            }

            <!-- SETTINGS -->
            @if (activeTab() === 'settings') {
              @if (canEdit()) {
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <app-section-card title="Informations" icon="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z">
                    <dl class="space-y-2 text-sm">
                      <div><dt class="text-slate-500 inline">ID : </dt><dd class="inline font-mono">#{{ p.id }}</dd></div>
                      <div><dt class="text-slate-500 inline">Créateur : </dt><dd class="inline font-medium">{{ p.createdBy?.fullName || p.createdBy?.username || '—' }}</dd></div>
                      <div><dt class="text-slate-500 inline">Dernière mise à jour : </dt><dd class="inline font-medium">{{ formatDateTime(p.updatedAt) }}</dd></div>
                    </dl>
                    <div class="mt-4 flex gap-2">
                      <button (click)="router.navigate(['/projects', p.id, 'edit'])" class="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-500">
                        Modifier le projet
                      </button>
                    </div>
                  </app-section-card>
                  <app-section-card title="Danger" icon="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z">
                    <p class="text-sm text-slate-600 mb-3">La suppression d'un projet est irréversible. Les tickets, commentaires et pièces jointes associés seront perdus.</p>
                    <button (click)="askDelete()" class="px-4 py-2 rounded-lg bg-red-600 text-white text-sm font-medium hover:bg-red-500 shadow-sm">
                      <i class="fa-solid fa-trash mr-2"></i>Supprimer définitivement
                    </button>
                  </app-section-card>
                </div>
              } @else {
                <app-empty-state title="Accès restreint" description="Seuls les administrateurs et chefs de projet peuvent modifier les paramètres."></app-empty-state>
              }
            }

          </div>
        </div>
      </div>
    } @else {
      <div class="py-20 flex items-center justify-center text-slate-500">
        <i class="fa-solid fa-spinner fa-spin text-2xl mr-3"></i>
        Chargement du projet...
      </div>
    }
  `
})
export class ProjectDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  readonly router = inject(Router);
  readonly api = inject(ApiService);
  readonly auth = inject(AuthService);
  private toast = inject(ToastService);
  private confirm = inject(ConfirmDialogService);

  readonly project = signal<Project | null>(null);
  readonly stats = signal<DashboardStats | null>(null);
  readonly members = signal<ProjectMemberDTO[]>([]);
  readonly categories = signal<CategoryDTO[]>([]);
  readonly versions = signal<VersionDTO[]>([]);
  readonly membersUsers = signal<UserDTO[]>([]);
  readonly allUsers = signal<UserDTO[]>([]);
   ticketsPage: { content?: Ticket[]; number: number; size: number; totalElements: number } = { content: [], number: 0, size: 10, totalElements: 0 };

  readonly Boolean = Boolean;
  readonly activeTab = signal<Tab>('overview');
  readonly tabs: { key: Tab; label: string; icon: string }[] = [
    { key: 'overview', label: 'Aperçu', icon: 'fa-chart-line' },
    { key: 'tickets', label: 'Tickets', icon: 'fa-list-check' },
    { key: 'members', label: 'Membres', icon: 'fa-users' },
    { key: 'categories', label: 'Catégories', icon: 'fa-tags' },
    { key: 'versions', label: 'Versions', icon: 'fa-code-branch' },
    { key: 'settings', label: 'Paramètres', icon: 'fa-gear' },
  ];

  addMemberOpen = false;
  addMemberUserId = 0;
  addMemberRoleId = 0;
  readonly allRoles = signal<RoleDTO[]>([]);

  categoryModalOpen = false;
  catForm: { id?: number; name: string; description: string; status: string; defaultAssigneeId: number }
    = { name: '', description: '', status: 'ACTIVE', defaultAssigneeId: 0 };

  versionModalOpen = false;
  vForm: { id?: number; name: string; versionNumber: string; description: string; status: string; plannedDateStr: string; releaseDateStr: string }
    = { name: '', versionNumber: '', description: '', status: 'PLANNED', plannedDateStr: '', releaseDateStr: '' };

  ngOnInit(): void {
    this.route.params.subscribe(p => {
      const id = Number(p['id']);
      if (id) this.load(id);
    });
    this.api.getUsers().subscribe(u => this.allUsers.set(u));
    this.api.getRoles().subscribe(r => this.allRoles.set(r));
  }

  load(id: number) {
    this.api.getProject(id).subscribe(p => {
      this.project.set(p);
      this.loadProjectData(id);
    });
  }

  private loadProjectData(id: number) {
    this.api.getProjectDashboard(id).subscribe(s => this.stats.set(s));
    this.api.getProjectMembers(id).subscribe({
      next: m => {
        this.members.set(m);
        const ids = new Set(m.map(x => x.userId));
        const users = this.allUsers().filter(u => ids.has(u.id));
        this.membersUsers.set(users);
      },
      error: () => this.members.set([]),
    });
    this.api.getCategories(id, false).subscribe(c => this.categories.set(c));
    this.api.getVersions(id, false).subscribe(v => this.versions.set(v));
    this.onTicketPageChange(0);
  }

  nonMembers() {
    const ids = new Set(this.members().map(x => x.userId));
    if (this.project()?.createdBy?.id) ids.add(this.project()!.createdBy!.id);
    return this.allUsers().filter(u => !ids.has(u.id));
  }

  onTicketPageChange(page: number) {
    const pid = this.project()?.id;
    if (!pid) return;
    this.api.searchTickets({ projectId: pid, page, size: 10 }).subscribe(pg => {
      this.ticketsPage = {
        content: pg.content,
        number: pg.number,
        size: pg.size,
        totalElements: pg.totalElements,
      };
    });
  }

  // Members
  submitAddMember() {
    const pid = this.project()?.id;
    if (!pid || !this.addMemberUserId || !this.addMemberRoleId) return;
    this.api.addProjectMember(pid, this.addMemberUserId, this.addMemberRoleId).subscribe({
      next: () => {
        this.addMemberOpen = false;
        this.addMemberUserId = 0;
        this.addMemberRoleId = 0;
        this.toast.success('Membre ajouté');
        this.loadProjectData(pid);
      }
    });
  }
  async askRemoveMember(m: ProjectMemberDTO) {
    const pid = this.project()?.id;
    if (!pid) return;
    const ok = await this.confirm.ask({ title: 'Retirer ce membre ?', message: `${m.fullName || m.username} ne pourra plus accéder au projet.`, danger: true });
    if (ok) this.api.removeProjectMember(pid, m.userId).subscribe(() => {
      this.toast.success('Membre retiré');
      this.loadProjectData(pid);
    });
  }

  // Categories
  openCategoryModal(c?: CategoryDTO) {
    this.categoryModalOpen = true;
    this.catForm = c ? {
      id: c.id, name: c.name, description: c.description || '', status: c.status,
      defaultAssigneeId: c.defaultAssigneeId || 0,
    } : { name: '', description: '', status: 'ACTIVE', defaultAssigneeId: 0 };
  }
  submitCategory() {
    const pid = this.project()?.id;
    if (!pid || !this.catForm.name.trim()) return;
    const data: any = {
      projectId: pid,
      name: this.catForm.name,
      description: this.catForm.description,
      status: this.catForm.status,
      defaultAssigneeId: this.catForm.defaultAssigneeId || null,
    };
    const obs = this.catForm.id
      ? this.api.updateCategory(this.catForm.id, data)
      : this.api.createCategory(data);
    obs.subscribe(() => {
      this.categoryModalOpen = false;
      this.toast.success('Catégorie enregistrée');
      this.api.getCategories(pid, false).subscribe(c => this.categories.set(c));
    });
  }
  async askDeleteCategory(c: CategoryDTO) {
    const ok = await this.confirm.ask({ title: 'Supprimer cette catégorie ?', message: c.name, danger: true });
    if (ok) this.api.deleteCategory(c.id).subscribe(() => {
      this.toast.success('Catégorie supprimée');
      this.categories.update(arr => arr.filter(x => x.id !== c.id));
    });
  }

  // Versions
  openVersionModal(v?: VersionDTO) {
    const toLocal = (iso: string | null) => {
      if (!iso) return '';
      const d = new Date(iso);
      const pad = (n: number) => String(n).padStart(2, '0');
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    };
    this.versionModalOpen = true;
    this.vForm = v ? {
      id: v.id,
      name: v.name,
      versionNumber: v.versionNumber,
      description: v.description || '',
      status: v.status,
      plannedDateStr: toLocal(v.plannedDate),
      releaseDateStr: toLocal(v.releaseDate),
    } : { name: '', versionNumber: '', description: '', status: 'PLANNED', plannedDateStr: '', releaseDateStr: '' };
  }
  submitVersion() {
    const pid = this.project()?.id;
    if (!pid || !this.vForm.name.trim() || !this.vForm.versionNumber.trim()) return;
    const data: any = {
      projectId: pid,
      name: this.vForm.name,
      versionNumber: this.vForm.versionNumber,
      description: this.vForm.description,
      status: this.vForm.status,
      plannedDate: this.vForm.plannedDateStr ? new Date(this.vForm.plannedDateStr).toISOString() : null,
      releaseDate: this.vForm.releaseDateStr ? new Date(this.vForm.releaseDateStr).toISOString() : null,
    };
    const obs = this.vForm.id
      ? this.api.updateVersion(this.vForm.id, data)
      : this.api.createVersion(data);
    obs.subscribe(() => {
      this.versionModalOpen = false;
      this.toast.success('Version enregistrée');
      this.api.getVersions(pid, false).subscribe(v => this.versions.set(v));
    });
  }
  async askDeleteVersion(v: VersionDTO) {
    const ok = await this.confirm.ask({ title: 'Supprimer cette version ?', message: `${v.name} ${v.versionNumber}\n(${v.ticketCount} tickets liés)`, danger: true });
    if (ok) this.api.deleteVersion(v.id).subscribe({
      next: () => {
        this.toast.success('Version supprimée');
        this.versions.update(arr => arr.filter(x => x.id !== v.id));
      }
    });
  }

  async askDelete() {
    const p = this.project(); if (!p) return;
    const ok = await this.confirm.ask({ title: 'Supprimer le projet ?', message: `Toutes les données associées à "${p.name}" seront définitivement perdues.`, danger: true });
    if (ok) this.api.deleteProject(p.id).subscribe(() => {
      this.toast.success('Projet supprimé');
      this.router.navigate(['/projects']);
    });
  }

  canEdit(): boolean {
    const p = this.project();
    return !!(this.auth.hasRole('ADMIN') || this.auth.hasRole('PROJECT_MANAGER')
      || (p?.createdBy?.id && p.createdBy.id === this.auth.currentUser()?.userId));
  }

  formatDate = (iso: string | null) => iso ? new Date(iso).toLocaleDateString('fr-FR') : '—';
  formatDateTime = (iso: string | null) => iso ? new Date(iso).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }) : '—';
}

/* ===== Sous-composants inline (petits helpers) ===== */



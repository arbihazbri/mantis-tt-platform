import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService, Ticket, ApiPage, Project } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';
import { SectionCardComponent } from '../../components/section-card.component';
import { BadgeComponent } from '../../components/badge.component';
import { PaginationComponent } from '../../components/pagination.component';
import { EmptyStateComponent } from '../../components/empty-state.component';

@Component({
  selector: 'app-tickets',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, SectionCardComponent, BadgeComponent, PaginationComponent, EmptyStateComponent],
  template: `
    <div class="space-y-5">
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 class="text-2xl font-bold text-slate-900">Tickets</h1>
          <p class="text-sm text-slate-500 mt-0.5">Rechercher, filtrer et gérer l'ensemble des tickets.</p>
        </div>
        <button routerLink="/tickets/new"
                class="px-3.5 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium shadow-sm hover:bg-indigo-500 transition flex items-center gap-2">
          <i class="fa-solid fa-plus"></i> Nouveau ticket
        </button>
      </div>

      <!-- Filtres -->
      <app-section-card title="Filtres avancés" icon="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z">
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div class="lg:col-span-2">
            <label class="text-xs font-semibold uppercase text-slate-500 mb-1.5 block">Mot-clé</label>
            <div class="relative">
              <i class="fa-solid fa-magnifying-glass absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 text-xs"></i>
              <input [(ngModel)]="f.keyword" (keydown.enter)="apply()" type="search" placeholder="Rechercher dans le titre, description, ID..."
                     class="w-full pl-9 pr-3 py-2.5 rounded-lg border-slate-300 border text-sm focus:ring-indigo-500 focus:border-indigo-500">
            </div>
          </div>
          <div>
            <label class="text-xs font-semibold uppercase text-slate-500 mb-1.5 block">Projet</label>
            <select [(ngModel)]="f.projectId" (change)="apply()" class="w-full rounded-lg border-slate-300 border px-3 py-2.5 text-sm bg-white">
              <option [value]="''">Tous les projets</option>
              @for (p of projects(); track p.id) {
                <option [value]="p.id">{{ p.name }} ({{ p.identifier }})</option>
              }
            </select>
          </div>
          <div>
            <label class="text-xs font-semibold uppercase text-slate-500 mb-1.5 block">Assigné à</label>
            <select [(ngModel)]="f.assigneeId" (change)="apply()" class="w-full rounded-lg border-slate-300 border px-3 py-2.5 text-sm bg-white">
              <option [value]="''">Tous</option>
              <option value="me">Qui me sont assignés</option>
              <option value="unassigned">Non assignés</option>
            </select>
          </div>
          <div>
            <label class="text-xs font-semibold uppercase text-slate-500 mb-1.5 block">Statut</label>
            <select [(ngModel)]="f.status" (change)="apply()" class="w-full rounded-lg border-slate-300 border px-3 py-2.5 text-sm bg-white">
              <option [value]="''">Tous</option>
              @for (s of STATUS; track s) { <option [value]="s">{{ statusLabels[s] }}</option> }
            </select>
          </div>
          <div>
            <label class="text-xs font-semibold uppercase text-slate-500 mb-1.5 block">Priorité</label>
            <select [(ngModel)]="f.priority" (change)="apply()" class="w-full rounded-lg border-slate-300 border px-3 py-2.5 text-sm bg-white">
              <option [value]="''">Toutes</option>
              @for (p of PRIORITY; track p) { <option [value]="p">{{ priorityLabels[p] }}</option> }
            </select>
          </div>
          <div>
            <label class="text-xs font-semibold uppercase text-slate-500 mb-1.5 block">Type</label>
            <select [(ngModel)]="f.type" (change)="apply()" class="w-full rounded-lg border-slate-300 border px-3 py-2.5 text-sm bg-white">
              <option [value]="''">Tous</option>
              @for (t of TYPES; track t) { <option [value]="t">{{ typeLabels[t] }}</option> }
            </select>
          </div>
          <div>
            <label class="text-xs font-semibold uppercase text-slate-500 mb-1.5 block">Sévérité</label>
            <select [(ngModel)]="f.severity" (change)="apply()" class="w-full rounded-lg border-slate-300 border px-3 py-2.5 text-sm bg-white">
              <option [value]="''">Toutes</option>
              @for (s of SEVERITY; track s) { <option [value]="s">{{ severityLabels[s] }}</option> }
            </select>
          </div>
          <div>
            <label class="text-xs font-semibold uppercase text-slate-500 mb-1.5 block">Tri</label>
            <select [(ngModel)]="f.sort" (change)="apply()" class="w-full rounded-lg border-slate-300 border px-3 py-2.5 text-sm bg-white">
              <option value="createdAt,desc">Plus récents d'abord</option>
              <option value="createdAt,asc">Plus anciens d'abord</option>
              <option value="priority,desc">Priorité haute d'abord</option>
              <option value="status,asc">Par statut</option>
              <option value="dueDate,asc">Échéance proche</option>
            </select>
          </div>
        </div>
        <div class="flex items-center justify-between mt-5 pt-4 border-t border-slate-100 gap-2">
          <button type="button" (click)="reset()" class="px-3.5 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 transition flex items-center gap-1.5">
            <i class="fa-solid fa-rotate-left"></i> Réinitialiser
          </button>
          <button type="button" (click)="apply()" class="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium shadow-sm hover:bg-indigo-500 transition">
            Appliquer
          </button>
        </div>
      </app-section-card>

      <!-- Résultats -->
      <app-section-card [title]="'Tickets • ' + (page().totalElements ?? 0) + ' résultat(s)'" icon="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2">
        <div class="overflow-x-auto rounded-lg border border-slate-200 -mx-5 -mt-5">
          <table class="w-full text-sm">
            <thead class="bg-slate-50 text-slate-600">
              <tr>
                <th class="text-left px-5 py-3 font-semibold whitespace-nowrap">ID</th>
                <th class="text-left px-5 py-3 font-semibold whitespace-nowrap">Titre</th>
                <th class="text-left px-5 py-3 font-semibold whitespace-nowrap">Projet</th>
                <th class="text-left px-5 py-3 font-semibold whitespace-nowrap">Type</th>
                <th class="text-left px-5 py-3 font-semibold whitespace-nowrap">Statut</th>
                <th class="text-left px-5 py-3 font-semibold whitespace-nowrap">Priorité</th>
                <th class="text-left px-5 py-3 font-semibold whitespace-nowrap">Assigné</th>
                <th class="text-left px-5 py-3 font-semibold whitespace-nowrap">Échéance</th>
                <th class="text-right px-5 py-3 font-semibold whitespace-nowrap"></th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              @for (t of page().content || []; track t.id) {
                <tr class="hover:bg-slate-50 transition cursor-pointer"
                    [routerLink]="['/tickets', t.id]">
                  <td class="px-5 py-3"><span class="font-mono text-xs font-bold text-indigo-600">#{{ t.id }}</span></td>
                  <td class="px-5 py-3">
                    <p class="font-semibold text-slate-900 max-w-sm truncate">{{ t.title }}</p>
                    @if (t.categoryName) { <span class="text-[11px] text-slate-500">{{ t.categoryName }}</span> }
                  </td>
                  <td class="px-5 py-3 text-slate-600 text-xs font-medium">{{ t.projectName }}</td>
                  <td class="px-5 py-3"><app-badge kind="type" [value]="t.type" [label]="t.type"></app-badge></td>
                  <td class="px-5 py-3"><app-badge kind="status" [value]="t.status" [label]="t.status"></app-badge></td>
                  <td class="px-5 py-3"><app-badge kind="priority" [value]="t.priority" [label]="t.priority"></app-badge></td>
                  <td class="px-5 py-3">
                    @if (t.assigneeName) {
                      <div class="flex items-center gap-2">
                        <div class="w-6 h-6 rounded-full gradient-bg text-white text-[10px] font-bold flex items-center justify-center">
                          {{ t.assigneeName.charAt(0).toUpperCase() }}
                        </div>
                        <span class="text-xs text-slate-600 truncate max-w-[100px]">{{ t.assigneeName }}</span>
                      </div>
                    } @else { <span class="text-xs text-slate-400 italic">—</span> }
                  </td>
                  <td class="px-5 py-3 text-xs" [class.text-red-600 font-semibold]="isOverdue(t)">
                    {{ t.dueDate ? formatDate(t.dueDate) : '-' }}
                  </td>
                  <td class="px-5 py-3 text-right whitespace-nowrap">
                    <a (click)="$event.stopPropagation()" [routerLink]="['/tickets', t.id, 'edit']"
                       class="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-indigo-600 px-2 py-1 rounded hover:bg-slate-100">
                      <i class="fa-solid fa-pen text-[10px]"></i>
                    </a>
                  </td>
                </tr>
              }
              @empty {
                <tr>
                  <td colspan="9" class="px-5 py-12">
                    <app-empty-state title="Aucun ticket" description="Essayez d'élargir vos filtres pour afficher plus de résultats."></app-empty-state>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <div class="-mx-5 -mb-5 mt-4">
          <app-pagination [page]="page().number" [size]="page().size || f.size"
                          [totalElements]="page().totalElements || 0"
                          (pageChange)="onPage($event)"></app-pagination>
        </div>
      </app-section-card>
    </div>
  `
})
export class TicketsComponent implements OnInit {
  private api = inject(ApiService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  readonly auth = inject(AuthService);

  readonly STATUS = ['NEW', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED', 'REOPENED'];
  readonly PRIORITY = ['LOW', 'NORMAL', 'HIGH', 'CRITICAL'];
  readonly TYPES = ['BUG', 'FEATURE', 'TASK', 'INCIDENT', 'SERVICE_REQUEST', 'QUESTION', 'ENHANCEMENT'];
  readonly SEVERITY = ['MINOR', 'MAJOR', 'CRITICAL', 'BLOCKER'];
  readonly statusLabels: Record<string, string> = { NEW: 'Nouveau', ASSIGNED: 'Assigné', IN_PROGRESS: 'En cours', RESOLVED: 'Résolu', CLOSED: 'Fermé', REOPENED: 'Réouvert' };
  readonly priorityLabels: Record<string, string> = { LOW: 'Basse', NORMAL: 'Normale', HIGH: 'Haute', CRITICAL: 'Critique' };
  readonly typeLabels: Record<string, string> = { BUG: 'Bug', FEATURE: 'Fonctionnalité', TASK: 'Tâche', INCIDENT: 'Incident', SERVICE_REQUEST: 'Demande service', QUESTION: 'Question', ENHANCEMENT: 'Amélioration' };
  readonly severityLabels: Record<string, string> = { MINOR: 'Mineure', MAJOR: 'Majeure', CRITICAL: 'Critique', BLOCKER: 'Bloquant' };

  readonly page = signal<ApiPage<Ticket>>({
    content: [], totalElements: 0, totalPages: 0, size: 15, number: 0, first: true, last: true, empty: true,
  });
  readonly projects = signal<Project[]>([]);

  f = {
    keyword: '',
    projectId: '' as string | number,
    assigneeId: '' as string,
    status: '',
    priority: '',
    severity: '',
    type: '',
    sort: 'createdAt,desc',
    page: 0,
    size: 15,
  };

  ngOnInit(): void {
    this.api.getProjects().subscribe(p => this.projects.set(p));
    const qp = this.route.snapshot.queryParamMap;
    if (qp.get('keyword')) this.f.keyword = qp.get('keyword') || '';
    if (qp.get('projectId')) this.f.projectId = Number(qp.get('projectId'));
    this.load();
  }

  reset() {
    this.f = { keyword: '', projectId: '', assigneeId: '', status: '', priority: '', severity: '', type: '', sort: 'createdAt,desc', page: 0, size: 15 };
    this.apply();
  }

  apply() { this.f.page = 0; this.load(); }
  onPage(p: number) { this.f.page = p; this.load(); }

  private load() {
    const params: any = { page: this.f.page, size: this.f.size, sort: this.f.sort };
    if (this.f.keyword) params.keyword = this.f.keyword;
    if (this.f.projectId) params.projectId = Number(this.f.projectId);
    if (this.f.status) params.status = this.f.status;
    if (this.f.priority) params.priority = this.f.priority;
    if (this.f.severity) params.severity = this.f.severity;
    if (this.f.type) params.type = this.f.type;
    if (this.f.assigneeId === 'me') {
      const u = this.auth.user();
      if (u) params.assigneeId = u.userId;
    } else if (this.f.assigneeId && this.f.assigneeId !== 'unassigned') {
      params.assigneeId = Number(this.f.assigneeId);
    }
    this.api.searchTickets(params).subscribe(pg => {
      if (this.f.assigneeId === 'unassigned') {
        const filtered = (pg.content || []).filter(t => !t.assigneeId);
        pg = { ...pg, content: filtered, totalElements: filtered.length, totalPages: Math.ceil(filtered.length / pg.size) };
      }
      this.page.set(pg);
    });
  }

  isOverdue(t: Ticket) {
    if (!t.dueDate) return false;
    const d = new Date(t.dueDate).getTime();
    return !['CLOSED', 'RESOLVED'].includes(t.status) && d < Date.now();
  }
  formatDate(d: string) { return new Date(d).toLocaleDateString('fr-FR'); }
}

export { TicketsComponent as TicketsListComponent };

import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiService, Project } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';
import { SectionCardComponent } from '../../components/section-card.component';
import { BadgeComponent } from '../../components/badge.component';
import { EmptyStateComponent } from '../../components/empty-state.component';

@Component({
  selector: 'app-projects',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, SectionCardComponent, BadgeComponent, EmptyStateComponent],
  template: `
    <div class="space-y-5">
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 class="text-2xl font-bold text-slate-900">Projets</h1>
          <p class="text-sm text-slate-500 mt-0.5">{{ projects().length }} projet(s) • {{ activeCount() }} actif(s)</p>
        </div>
        <div class="flex items-center gap-2">
          <div class="relative">
            <i class="fa-solid fa-magnifying-glass absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 text-xs"></i>
            <input [(ngModel)]="search" type="search" placeholder="Rechercher..."
                   class="pl-9 pr-3 py-2 rounded-lg border-slate-300 border text-sm focus:ring-indigo-500 focus:border-indigo-500 w-full sm:w-56">
          </div>
          <button *ngIf="auth.isAdminOrPM()"
                  routerLink="/projects/new"
                  class="px-3.5 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium shadow-sm hover:bg-indigo-500 transition flex items-center gap-2">
            <i class="fa-solid fa-plus"></i> Nouveau projet
          </button>
        </div>
      </div>

      @if (filteredProjects().length === 0 && !loading) {
        <app-empty-state
          title="Aucun projet"
          [description]="auth.isAdminOrPM() ? 'Créez votre premier projet pour démarrer.' : 'Aucun projet ne vous est accessible pour le moment.'"></app-empty-state>
      }

      @if (filteredProjects().length > 0) {
        <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          @for (p of filteredProjects(); track p.id) {
            <div [routerLink]="['/projects', p.id]"
                 class="group bg-white rounded-xl border border-slate-200 shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all cursor-pointer overflow-hidden">
              <!-- header -->
              <div class="p-5 pb-3">
                <div class="flex items-start justify-between mb-4">
                  <div class="flex items-center gap-3">
                    <div class="w-12 h-12 rounded-xl gradient-bg text-white font-bold text-sm flex items-center justify-center shadow-md">
                      {{ (p.identifier || 'P').slice(0, 2).toUpperCase() }}
                    </div>
                    <div class="min-w-0">
                      <h3 class="font-bold text-slate-900 group-hover:text-indigo-700 transition line-clamp-1">{{ p.name }}</h3>
                      <p class="text-xs font-mono text-slate-400">{{ p.identifier }}</p>
                    </div>
                  </div>
                  <app-badge kind="status" [value]="p.status" [label]="p.status"></app-badge>
                </div>
                <p class="text-sm text-slate-600 line-clamp-2 h-10">
                  {{ p.description || 'Aucune description fournie pour ce projet.' }}
                </p>
              </div>

              <!-- Stats -->
              <div class="grid grid-cols-3 divide-x divide-slate-100 border-t border-slate-100 text-center text-xs">
                <div class="py-3">
                  <p class="font-bold text-lg text-slate-900">{{ p.ticketCount ?? 0 }}</p>
                  <p class="text-slate-500 uppercase tracking-wide mt-0.5">Tickets</p>
                </div>
                <div class="py-3">
                  <p class="font-bold text-lg text-amber-600">{{ p.openTicketCount ?? 0 }}</p>
                  <p class="text-slate-500 uppercase tracking-wide mt-0.5">Ouverts</p>
                </div>
                <div class="py-3">
                  <p class="font-bold text-lg text-indigo-600">{{ p.memberCount ?? 0 }}</p>
                  <p class="text-slate-500 uppercase tracking-wide mt-0.5">Membres</p>
                </div>
              </div>

              <!-- Progress -->
              <div class="px-5 pb-4 pt-3 bg-slate-50/60 border-t border-slate-100">
                <div class="flex items-center justify-between mb-1.5 text-xs">
                  <span class="text-slate-600 font-medium">Progression</span>
                  <span class="font-bold text-slate-800">{{ progress(p) }}%</span>
                </div>
                <div class="h-1.5 bg-white rounded-full overflow-hidden border border-slate-200">
                  <div class="h-full rounded-full gradient-bg transition-all duration-500" [style.width.%]="progress(p)"></div>
                </div>
                <p class="text-[11px] text-slate-400 mt-2">Créé le {{ formatDate(p.createdAt) }}</p>
              </div>
            </div>
          }
        </div>
      }
    </div>
  `
})
export class ProjectsComponent implements OnInit {
  private api = inject(ApiService);
  readonly auth = inject(AuthService);
  readonly projects = signal<Project[]>([]);
  loading = true;
  search = '';

  ngOnInit(): void {
    this.api.getProjects().subscribe(p => { this.projects.set(p); this.loading = false; });
  }

  activeCount() { return this.projects().filter(p => p.status === 'ACTIVE').length; }

  filteredProjects() {
    const s = this.search.trim().toLowerCase();
    if (!s) return this.projects();
    return this.projects().filter(p =>
      p.name.toLowerCase().includes(s) ||
      (p.identifier || '').toLowerCase().includes(s) ||
      (p.description || '').toLowerCase().includes(s)
    );
  }

  progress(p: Project) {
    const total = p.ticketCount ?? 0;
    if (!total) return 0;
    const open = p.openTicketCount ?? 0;
    return Math.min(100, Math.max(0, Math.round(((total - open) / total) * 100)));
  }
  formatDate(d: string) { return new Date(d).toLocaleDateString('fr-FR'); }
}

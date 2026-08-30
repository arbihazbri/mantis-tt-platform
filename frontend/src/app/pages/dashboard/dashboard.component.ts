import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, Router } from '@angular/router';

import { ApiService, DashboardStats } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';

import { SectionCardComponent } from '../../components/section-card.component';
import { BadgeComponent } from '../../components/badge.component';
import { EmptyStateComponent } from '../../components/empty-state.component';
import { ElementRef, ViewChild, AfterViewInit, OnDestroy, Input, SimpleChanges, OnChanges } from '@angular/core';
import { Chart, registerables } from 'chart.js';
Chart.register(...registerables);

@Component({
  selector: 'trend-chart',
  standalone: true,
  template: `<canvas #canvasRef></canvas>`,
})
export class TrendChartComponent implements AfterViewInit, OnChanges, OnDestroy {
  @Input() data: { date: string; created: number; resolved: number }[] = [];
  @ViewChild('canvasRef') canvasRef!: ElementRef<HTMLCanvasElement>;
  private chart?: Chart;

  ngAfterViewInit(): void {
    this.render();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['data'] && this.canvasRef) {
      this.render();
    }
  }

  ngOnDestroy(): void {
    this.chart?.destroy();
  }

  private render() {
    if (!this.canvasRef) return;
    this.chart?.destroy();

    const labels = this.data.map(d => new Date(d.date).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' }));

    this.chart = new Chart(this.canvasRef.nativeElement, {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'Créés',
            data: this.data.map(d => d.created),
            borderColor: '#6366F1',
            backgroundColor: 'rgba(99, 102, 241, 0.1)',
            tension: 0.35,
            fill: true,
            pointRadius: 0,
            borderWidth: 2,
          },
          {
            label: 'Résolus',
            data: this.data.map(d => d.resolved),
            borderColor: '#10B981',
            backgroundColor: 'rgba(16, 185, 129, 0.1)',
            tension: 0.35,
            fill: true,
            pointRadius: 0,
            borderWidth: 2,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { position: 'top', labels: { boxWidth: 10, font: { size: 11 } } },
        },
        scales: {
          x: { grid: { display: false }, ticks: { maxRotation: 0, autoSkip: true, maxTicksLimit: 8, font: { size: 10 } } },
          y: { beginAtZero: true, ticks: { precision: 0, font: { size: 10 } } },
        },
      },
    });
  }
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    SectionCardComponent,
    BadgeComponent,
    EmptyStateComponent,
    TrendChartComponent
  ],

  template: `
    <div class="space-y-6">

      <!-- ================================================= -->
      <!-- HEADER -->
      <!-- ================================================= -->

      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">

        <div class="flex items-center gap-3">

          <!-- Dashboard icon -->
          <div
            class="w-11 h-11 rounded-xl
                   bg-gradient-to-br from-indigo-600 to-violet-600
                   text-white flex items-center justify-center
                   shadow-lg shadow-indigo-500/20 flex-shrink-0"
          >
            <i class="fa-solid fa-chart-line"></i>
          </div>

          <div>
            <h1 class="text-2xl font-bold text-slate-900 tracking-tight">
              Tableau de bord
            </h1>

            <p class="text-sm text-slate-500 mt-0.5">
              Bonjour
              <span class="font-medium text-slate-700">
                {{ auth.user()?.firstName || auth.user()?.username }}
              </span>
              👋

              <span class="hidden sm:inline">
                Voici un aperçu de votre activité.
              </span>
            </p>
          </div>

        </div>


        <!-- New ticket -->
        <div class="flex items-center gap-2">

          <button
            (click)="router.navigate(['/tickets/new'])"
            class="px-4 py-2.5 rounded-xl
                   bg-gradient-to-r from-indigo-600 to-violet-600
                   text-white text-sm font-semibold
                   shadow-lg shadow-indigo-500/20
                   hover:shadow-indigo-500/30
                   hover:-translate-y-0.5
                   transition-all duration-200
                   flex items-center gap-2"
          >
            <i class="fa-solid fa-plus"></i>

            Nouveau ticket
          </button>

        </div>

      </div>


      <!-- ================================================= -->
      <!-- DASHBOARD DATA -->
      <!-- ================================================= -->

      @if (stats(); as s) {

        <!-- ================================================= -->
        <!-- KPI CARDS -->
        <!-- ================================================= -->

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">

          <!-- ================= PROJECTS ================= -->

          <div
            class="bg-gradient-to-br from-indigo-50/90 via-white to-white
                   rounded-2xl p-5
                   border border-indigo-100
                   shadow-sm
                   hover:shadow-lg hover:shadow-indigo-500/10
                   hover:-translate-y-1
                   hover:border-indigo-200
                   transition-all duration-300"
          >

            <div class="flex items-start justify-between mb-3">

              <div
                class="w-11 h-11 rounded-xl
                       bg-indigo-100 text-indigo-600
                       flex items-center justify-center"
              >
                <i class="fa-solid fa-layer-group"></i>
              </div>

              <span
                class="text-[11px] font-semibold text-indigo-600
                       bg-indigo-50 border border-indigo-100
                       px-2 py-1 rounded-lg"
              >
                Total
              </span>

            </div>

            <p class="mt-1 text-3xl font-bold text-slate-900">
              {{ s.totalProjects }}
            </p>

            <p class="text-xs font-medium text-slate-500 mt-1">
              projets actifs
            </p>

          </div>


          <!-- ================= TICKETS ================= -->

          <div
            class="bg-gradient-to-br from-amber-50/90 via-white to-white
                   rounded-2xl p-5
                   border border-amber-100
                   shadow-sm
                   hover:shadow-lg hover:shadow-amber-500/10
                   hover:-translate-y-1
                   hover:border-amber-200
                   transition-all duration-300"
          >

            <div class="flex items-start justify-between mb-3">

              <div
                class="w-11 h-11 rounded-xl
                       bg-amber-100 text-amber-600
                       flex items-center justify-center"
              >
                <i class="fa-solid fa-ticket"></i>
              </div>

              <span
                class="text-[11px] font-semibold text-amber-700
                       bg-amber-50 border border-amber-100
                       px-2 py-1 rounded-lg"
              >
                Total
              </span>

            </div>

            <p class="mt-1 text-3xl font-bold text-slate-900">
              {{ s.totalTickets }}
            </p>

            <p class="text-xs font-medium text-slate-500 mt-1">
              tickets enregistrés
            </p>

          </div>


          <!-- ================= OPEN TICKETS ================= -->

          <div
            class="bg-gradient-to-br from-red-50/90 via-white to-white
                   rounded-2xl p-5
                   border border-red-100
                   shadow-sm
                   hover:shadow-lg hover:shadow-red-500/10
                   hover:-translate-y-1
                   hover:border-red-200
                   transition-all duration-300"
          >

            <div class="flex items-start justify-between mb-3">

              <div
                class="w-11 h-11 rounded-xl
                       bg-red-100 text-red-600
                       flex items-center justify-center"
              >
                <i class="fa-solid fa-triangle-exclamation"></i>
              </div>

              <span
                class="text-[11px] font-semibold text-red-600
                       bg-red-50 border border-red-100
                       px-2 py-1 rounded-lg"
              >
                À traiter
              </span>

            </div>

            <p class="mt-1 text-3xl font-bold text-red-600">
              {{ s.openTickets }}
            </p>

            <p class="text-xs font-medium text-slate-500 mt-1">
              tickets ouverts
            </p>

          </div>


          <!-- ================= PERFORMANCE ================= -->

          <div
            class="bg-gradient-to-br from-emerald-50/90 via-white to-white
                   rounded-2xl p-5
                   border border-emerald-100
                   shadow-sm
                   hover:shadow-lg hover:shadow-emerald-500/10
                   hover:-translate-y-1
                   hover:border-emerald-200
                   transition-all duration-300"
          >

            <div class="flex items-start justify-between mb-3">

              <div
                class="w-11 h-11 rounded-xl
                       bg-emerald-100 text-emerald-600
                       flex items-center justify-center"
              >
                <i class="fa-solid fa-chart-line"></i>
              </div>

              <span
                class="text-[11px] font-semibold text-emerald-700
                       bg-emerald-50 border border-emerald-100
                       px-2 py-1 rounded-lg"
              >
                Performance
              </span>

            </div>

            <p class="mt-1 text-3xl font-bold text-slate-900">

              {{ s.avgResolutionDays ?? '—' }}

              <span class="text-sm font-medium text-slate-500 ml-1">
                j
              </span>

            </p>

            <p class="text-xs font-medium text-slate-500 mt-1">
              délai moyen de résolution
            </p>

          </div>


          <!-- ================================================= -->
          <!-- COMPLETION RATE -->
          <!-- ================================================= -->

          @if (s.completionRate != null) {

            <div
              class="col-span-full
                     flex items-center gap-5
                     p-5 sm:p-6
                     rounded-2xl
                     bg-gradient-to-r
                     from-indigo-50
                     via-violet-50
                     to-purple-50
                     border border-indigo-100
                     shadow-sm"
            >

              <div
                class="w-14 h-14 sm:w-16 sm:h-16
                       rounded-2xl
                       bg-gradient-to-br from-indigo-600 to-violet-600
                       text-white
                       flex items-center justify-center
                       text-xl
                       shadow-lg shadow-indigo-500/20
                       flex-shrink-0"
              >
                <i class="fa-solid fa-bullseye"></i>
              </div>

              <div class="flex-1 min-w-0">

                <div class="flex items-center justify-between mb-2">

                  <div>

                    <p class="text-sm font-semibold text-slate-800">
                      Taux de résolution globale
                    </p>

                    <p class="text-xs text-slate-500 mt-0.5 hidden sm:block">
                      Progression globale des tickets traités
                    </p>

                  </div>

                  <span
                    class="text-lg font-bold text-indigo-700
                           bg-white/70
                           border border-indigo-100
                           px-3 py-1 rounded-xl"
                  >
                    {{ Math.round(s.completionRate) }}%
                  </span>

                </div>

                <div
                  class="w-full h-3
                         bg-white
                         rounded-full
                         overflow-hidden
                         border border-white
                         shadow-inner"
                >

                  <div
                    class="h-full rounded-full
                           bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-600
                           transition-all duration-700"
                    [style.width.%]="Math.min(100, s.completionRate)"
                  >
                  </div>

                </div>

              </div>

            </div>

          }

        </div>

        <!-- ================================================= -->
            <!-- TREND CHART -->
            <!-- ================================================= -->

        @if (s.dailyTrend?.length) {
          <app-section-card
              title="Évolution des tickets (30 derniers jours)"
              icon="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
          >
            <div style="height: 260px;">
              <trend-chart [data]="s.dailyTrend || []"></trend-chart>
            </div>
          </app-section-card>
        }


        <!-- ================================================= -->
        <!-- CHARTS GRID -->
        <!-- ================================================= -->

        <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">

          <!-- STATUS -->

          <app-section-card
            title="Répartition par statut"
            icon="M9 17V5a2 2 0 114 0v12m-4 0a2 2 0 11-4 0m8 0a2 2 0 114 0m-8 0a2 2 0 114 0m-4 0a2 2 0 11-4 0m8 0a2 2 0 114 0M3 3v18"
          >

            <div class="space-y-3">

              @for (st of statusOrder; track st) {

                <div>

                  <div class="flex items-center justify-between mb-1.5">

                    <span class="text-sm font-medium text-slate-700">
                      {{ statusLabels[st] }}
                    </span>

                    <span class="text-sm font-bold text-slate-800">
                      {{ s.ticketsByStatus?.[st] ?? 0 }}
                    </span>

                  </div>

                  <div class="h-2 bg-slate-100 rounded-full overflow-hidden">

                    <div
                      class="h-full rounded-full transition-all duration-500"
                      [class]="statusColors[st]"
                      [style.width.%]="pct(
                        s.ticketsByStatus?.[st],
                        s.totalTickets
                      )"
                    >
                    </div>

                  </div>

                </div>

              }

            </div>

          </app-section-card>


          <!-- PRIORITY -->

          <app-section-card
            title="Répartition par priorité"
            icon="M13 10V3L4 14h7v7l9-11h-7z"
          >

            <div class="space-y-3">

              @for (p of priorityOrder; track p) {

                <div>

                  <div class="flex items-center justify-between mb-1.5">

                    <span class="text-sm font-medium text-slate-700">
                      {{ priorityLabels[p] }}
                    </span>

                    <span class="text-sm font-bold text-slate-800">
                      {{ s.ticketsByPriority?.[p] ?? 0 }}
                    </span>

                  </div>

                  <div class="h-2 bg-slate-100 rounded-full overflow-hidden">

                    <div
                      class="h-full rounded-full transition-all duration-500"
                      [class]="priorityColors[p]"
                      [style.width.%]="pct(
                        s.ticketsByPriority?.[p],
                        s.totalTickets
                      )"
                    >
                    </div>

                  </div>

                </div>

              }

            </div>

          </app-section-card>


          <!-- TYPE -->

          <app-section-card
            title="Répartition par type"
            icon="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"
          >

            <div class="flex items-center gap-3 flex-wrap">

              @if (entriesEmpty(s.ticketsByType)) {

                <app-empty-state
                  title="Aucune donnée">
                </app-empty-state>

              }

              @for (
                entry of Object.entries(s.ticketsByType || {});
                track entry[0]
              ) {

                <div
                  class="flex-1 min-w-[140px]
                         p-4
                         rounded-xl
                         border border-indigo-100
                         bg-gradient-to-br from-indigo-50/60 to-white
                         text-center
                         hover:border-indigo-200
                         hover:shadow-sm
                         transition"
                >

                  <p class="text-xs text-slate-500">
                    {{ typeLabels[entry[0]] || entry[0] }}
                  </p>

                  <p class="text-2xl font-bold text-slate-900 mt-1">
                    {{ entry[1] }}
                  </p>

                </div>

              }

            </div>

          </app-section-card>


          <!-- TOP ASSIGNEES -->

          <app-section-card
            title="Top assignations"
            icon="M17 20h5v-2a4 4 0 00-3-3.87M9 20H4v-2a4 4 0 013-3.87m6-5.13a4 4 0 11-8 0 4 4 0 018 0zm6 0a4 4 0 11-8 0 4 4 0 018 0z"
          >

            <ul class="divide-y divide-slate-100 -mx-5 -mt-5">

              @if (entriesEmpty(s.ticketsByAssignee)) {

                <li class="px-5 py-6">

                  <app-empty-state
                    title="Aucune assignation">
                  </app-empty-state>

                </li>

              }

              @for (
                entry of topAssignees(s.ticketsByAssignee);
                track entry[0]
              ) {

                <li
                  class="px-5 py-3
                         flex items-center justify-between gap-3
                         hover:bg-indigo-50/30
                         transition"
                >

                  <div class="flex items-center gap-3 min-w-0">

                    <div
                      class="w-9 h-9 rounded-xl
                             bg-gradient-to-br from-indigo-600 to-violet-600
                             text-white text-xs font-bold
                             flex items-center justify-center
                             flex-shrink-0
                             shadow-sm"
                    >
                      {{ (entry[0] || '?').charAt(0).toUpperCase() }}
                    </div>

                    <span class="text-sm text-slate-700 truncate">
                      {{ entry[0] || 'Non assigné' }}
                    </span>

                  </div>

                  <span
                    class="px-2.5 py-1 rounded-lg
                           bg-indigo-50 text-indigo-700
                           border border-indigo-100
                           text-xs font-bold"
                  >
                    {{ entry[1] }}
                  </span>

                </li>

              }

            </ul>

          </app-section-card>

        </div>


        <!-- ================================================= -->
        <!-- RECENT TICKETS -->
        <!-- ================================================= -->

        <app-section-card
          title="Derniers tickets"
          icon="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"
        >

          <div
            class="overflow-x-auto
                   rounded-xl
                   border border-slate-200
                   -mx-5 -mt-5"
          >

            <table class="w-full text-sm">

              <thead
                class="bg-gradient-to-r
                       from-slate-50
                       to-indigo-50/40
                       text-slate-600"
              >

                <tr>
                  <th class="text-left px-5 py-3 font-semibold">
                    ID
                  </th>

                  <th class="text-left px-5 py-3 font-semibold">
                    Titre
                  </th>

                  <th class="text-left px-5 py-3 font-semibold">
                    Projet
                  </th>

                  <th class="text-left px-5 py-3 font-semibold">
                    Statut
                  </th>

                  <th class="text-left px-5 py-3 font-semibold">
                    Priorité
                  </th>

                  <th class="text-left px-5 py-3 font-semibold">
                    Assigné
                  </th>

                  <th class="text-right px-5 py-3 font-semibold">
                  </th>
                </tr>

              </thead>


              <tbody class="divide-y divide-slate-100">

                @for (t of s.recentTickets || []; track t.id) {

                  <tr
                    class="hover:bg-indigo-50/30
                           transition-colors duration-150"
                  >

                    <td class="px-5 py-3">

                      <span
                        class="font-mono text-xs font-semibold
                               text-indigo-600
                               bg-indigo-50
                               px-2 py-1 rounded-lg"
                      >
                        #{{ t.id }}
                      </span>

                    </td>

                    <td
                      class="px-5 py-3
                             font-medium text-slate-900
                             max-w-xs truncate"
                    >
                      {{ t.title }}
                    </td>

                    <td class="px-5 py-3 text-slate-600">
                      {{ t.projectName }}
                    </td>

                    <td class="px-5 py-3">

                      <app-badge
                        kind="status"
                        [value]="t.status"
                        [label]="t.status">
                      </app-badge>

                    </td>

                    <td class="px-5 py-3">

                      <app-badge
                        kind="priority"
                        [value]="t.priority"
                        [label]="t.priority">
                      </app-badge>

                    </td>

                    <td class="px-5 py-3 text-slate-600 text-xs">
                      {{ t.assigneeName || '-' }}
                    </td>

                    <td class="px-5 py-3 text-right">

                      <a
                        [routerLink]="['/tickets', t.id]"
                        class="inline-flex items-center gap-1
                               text-xs font-semibold text-indigo-600
                               hover:text-violet-600 transition"
                      >
                        Voir

                        <i
                          class="fa-solid fa-arrow-right text-[10px]">
                        </i>

                      </a>

                    </td>

                  </tr>

                }

                @empty {

                  <tr>

                    <td colspan="7" class="px-5 py-10">

                      <app-empty-state
                        title="Aucun ticket récent">
                      </app-empty-state>

                    </td>

                  </tr>

                }

              </tbody>

            </table>

          </div>

        </app-section-card>

      


      <!-- ================================================= -->
      <!-- LOADING -->
      <!-- ================================================= -->

      }@else if (loading()) {

        <div class="space-y-5 animate-pulse">


          <!-- KPI Skeleton -->

          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">

            @for (item of [1, 2, 3, 4]; track item) {

              <div
                class="bg-white/80 rounded-2xl p-5
                       border border-slate-200 shadow-sm"
              >

                <div class="flex items-start justify-between mb-4">

                  <div class="w-11 h-11 rounded-xl bg-slate-200">
                  </div>

                  <div class="w-12 h-3 rounded bg-slate-200">
                  </div>

                </div>

                <div class="w-16 h-8 rounded bg-slate-200 mb-2">
                </div>

                <div class="w-28 h-3 rounded bg-slate-200">
                </div>

              </div>

            }

          </div>


          <!-- Charts Skeleton -->

          <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">

            @for (item of [1, 2, 3, 4]; track item) {

              <div
                class="bg-white/80 rounded-2xl
                       border border-slate-200
                       shadow-sm p-5"
              >

                <div class="w-44 h-5 bg-slate-200 rounded mb-6">
                </div>

                <div class="space-y-5">

                  @for (line of [1, 2, 3, 4]; track line) {

                    <div>

                      <div class="flex justify-between mb-2">

                        <div class="w-24 h-3 bg-slate-200 rounded">
                        </div>

                        <div class="w-8 h-3 bg-slate-200 rounded">
                        </div>

                      </div>

                      <div class="w-full h-2 bg-slate-200 rounded-full">
                      </div>

                    </div>

                  }

                </div>

              </div>

            }

          </div>


          <!-- Recent Ticket Skeleton -->

          <div
            class="bg-white/80 rounded-2xl
                   border border-slate-200 shadow-sm p-5"
          >

            <div class="w-40 h-5 bg-slate-200 rounded mb-6">
            </div>

            <div class="space-y-4">

              @for (row of [1, 2, 3, 4, 5]; track row) {

                <div class="flex items-center gap-4">

                  <div class="w-10 h-4 bg-slate-200 rounded">
                  </div>

                  <div class="flex-1 h-4 bg-slate-200 rounded">
                  </div>

                  <div class="w-24 h-4 bg-slate-200 rounded">
                  </div>

                  <div class="w-16 h-6 bg-slate-200 rounded-full">
                  </div>

                </div>

              }

            </div>

          </div>

        </div>

      


      <!-- ================================================= -->
      <!-- ERROR -->
      <!-- ================================================= -->

      }@else if (error()) {

        <div
          class="bg-white/90
                 border border-red-200
                 rounded-2xl shadow-sm
                 p-8 text-center"
        >

          <div
            class="w-14 h-14 mx-auto
                   rounded-2xl
                   bg-red-50 text-red-500
                   flex items-center justify-center
                   mb-4"
          >
            <i class="fa-solid fa-triangle-exclamation text-xl"></i>
          </div>

          <h2 class="text-lg font-bold text-slate-900 mb-2">
            Impossible de charger le tableau de bord
          </h2>

          <p class="text-sm text-slate-500 max-w-md mx-auto mb-5">
            {{ error() }}
          </p>

          <button
            type="button"
            (click)="loadDashboard()"
            class="inline-flex items-center gap-2
                   px-4 py-2.5 rounded-xl
                   bg-gradient-to-r
                   from-indigo-600 to-violet-600
                   text-white text-sm font-semibold
                   shadow-md shadow-indigo-500/20
                   hover:-translate-y-0.5
                   transition-all"
          >

            <i class="fa-solid fa-rotate-right"></i>

            Réessayer

          </button>

        </div>

      


      <!-- ================================================= -->
      <!-- EMPTY -->
      <!-- ================================================= -->

      }@else {

        <app-empty-state
          title="Aucune donnée disponible"
          description="Le tableau de bord ne contient actuellement aucune statistique.">
        </app-empty-state>

      }

    </div>
  `
})

export class DashboardComponent implements OnInit {

  private api = inject(ApiService);

  readonly auth = inject(AuthService);

  protected router = inject(Router);


  readonly stats = signal<DashboardStats | null>(null);

  readonly loading = signal(true);

  readonly error = signal<string | null>(null);


  readonly Object = Object;

  readonly Math = Math;


  // =================================================
  // STATUS
  // =================================================

  statusOrder = [
    'NEW',
    'ASSIGNED',
    'IN_PROGRESS',
    'RESOLVED',
    'CLOSED',
    'REOPENED'
  ];


  statusLabels: Record<string, string> = {

    NEW: 'Nouveau',

    ASSIGNED: 'Assigné',

    IN_PROGRESS: 'En cours',

    RESOLVED: 'Résolu',

    CLOSED: 'Fermé',

    REOPENED: 'Réouvert'

  };


  statusColors: Record<string, string> = {

    NEW: 'bg-slate-400',

    ASSIGNED: 'bg-sky-500',

    IN_PROGRESS: 'bg-indigo-500',

    RESOLVED: 'bg-emerald-500',

    CLOSED: 'bg-slate-600',

    REOPENED: 'bg-amber-500'

  };


  // =================================================
  // PRIORITIES
  // =================================================

  priorityOrder = [
    'LOW',
    'NORMAL',
    'HIGH',
    'CRITICAL'
  ];


  priorityLabels: Record<string, string> = {

    LOW: 'Basse',

    NORMAL: 'Normale',

    HIGH: 'Haute',

    CRITICAL: 'Critique'

  };


  priorityColors: Record<string, string> = {

    LOW: 'bg-emerald-500',

    NORMAL: 'bg-sky-500',

    HIGH: 'bg-orange-500',

    CRITICAL: 'bg-red-600'

  };


  // =================================================
  // TYPES
  // =================================================

  typeLabels: Record<string, string> = {

    BUG: 'Bug',

    FEATURE: 'Fonctionnalité',

    TASK: 'Tâche',

    INCIDENT: 'Incident',

    SERVICE_REQUEST: 'Demande service',

    QUESTION: 'Question',

    ENHANCEMENT: 'Amélioration'

  };


  // =================================================
  // INIT
  // =================================================

  ngOnInit(): void {
    this.loadDashboard();
  }


  // =================================================
  // LOAD DASHBOARD
  // =================================================

  loadDashboard(): void {

    this.loading.set(true);

    this.error.set(null);


    this.api.getGlobalDashboard().subscribe({

      next: (data) => {

        this.stats.set(data);

        this.loading.set(false);

      },


      error: () => {

        this.stats.set(null);

        this.error.set(
            'Impossible de charger les statistiques du tableau de bord.'
        );

        this.loading.set(false);

      }

    });

  }


  // =================================================
  // HELPERS
  // =================================================

  pct(
      value: number | undefined,
      total: number
  ): number {

    if (!value || !total) {
      return 0;
    }

    return Math.min(
        100,
        Math.round(
            (value / total) * 100
        )
    );

  }


  entriesEmpty(
      obj: Record<string, number> | null | undefined
  ): boolean {

    return !obj ||
        Object.keys(obj).length === 0;

  }


  topAssignees(
      obj: Record<string, number> | null | undefined
  ): [string, number][] {

    if (!obj) {
      return [];
    }

    return Object.entries(obj)
        .sort(
            (a, b) => b[1] - a[1]
        )
        .slice(0, 5);

  }

}
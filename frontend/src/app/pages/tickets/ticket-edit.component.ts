import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService, Ticket, Project, UserDTO, CategoryDTO, VersionDTO,  ProjectMemberDTO } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';
import { ToastService } from '../../services/toast.service';
import { SectionCardComponent } from '../../components/section-card.component';
import { BadgeComponent } from '../../components/badge.component';

@Component({
  selector: 'app-ticket-edit',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, SectionCardComponent, BadgeComponent],
  template: `
    <div class="space-y-5">
      <div class="flex items-center justify-between gap-3">
        <div>
          <button routerLink="/tickets" class="text-sm text-slate-500 hover:text-indigo-600 mb-1 inline-flex items-center gap-1">
            <i class="fa-solid fa-chevron-left text-xs"></i> Retour aux tickets
          </button>
          <h1 class="text-2xl font-bold text-slate-900">{{ isEdit ? 'Modifier le ticket' : 'Créer un nouveau ticket' }}</h1>
          @if (project && projectId) {
            <p class="text-sm text-slate-500 mt-1">Projet : <b>{{ project?.name }}</b></p>
          }
        </div>
      </div>

      <form (ngSubmit)="submit()" class="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div class="lg:col-span-2 space-y-5">
          <app-section-card title="Informations générales" icon="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z">
            <div class="space-y-4">
              <div>
                <label class="text-sm font-medium text-slate-700 mb-1 block">Titre <span class="text-red-500">*</span></label>
                <input [(ngModel)]="ticket.title" name="title" required type="text"
                       class="w-full rounded-lg border-slate-300 px-4 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 border"
                       placeholder="Court résumé du problème ou de la demande">
              </div>
              <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label class="text-sm font-medium text-slate-700 mb-1 block">Projet <span class="text-red-500">*</span></label>
                  <select [(ngModel)]="ticket.projectId" name="pid" (change)="onProjectChange()"
                          [disabled]="isEdit"
                          class="w-full rounded-lg border-slate-300 px-4 py-2.5 disabled:bg-slate-100 border">
                    <option [ngValue]="0">-- Sélectionner un projet --</option>
                    @for (p of projects(); track p.id) {
                      <option [ngValue]="p.id">{{ p.name }} <span class="text-slate-400">({{ p.identifier }})</span></option>
                    }
                  </select>
                </div>
                <div>
                  <label class="text-sm font-medium text-slate-700 mb-1 block">Catégorie</label>
                  <select [(ngModel)]="ticket.categoryId" name="cat" class="w-full rounded-lg border-slate-300 px-4 py-2.5 border">
                    <option [ngValue]="0">-- Aucune --</option>
                    @for (c of categories(); track c.id) {
                      <option [ngValue]="c.id">{{ c.name }} <span *ngIf="c.defaultAssigneeName" class="text-slate-400">({{ c.defaultAssigneeName }})</span></option>
                    }
                  </select>
                </div>
                <div>
                  <label class="text-sm font-medium text-slate-700 mb-1 block">Type</label>
                  <select [(ngModel)]="ticket.type" name="type" class="w-full rounded-lg border-slate-300 px-4 py-2.5 border">
                    <option value="BUG">🐛 Bug</option>
                    <option value="INCIDENT">🚨 Incident</option>
                    <option value="FEATURE">✨ Nouvelle fonctionnalité</option>
                    <option value="ENHANCEMENT">💡 Amélioration</option>
                    <option value="TASK">✅ Tâche</option>
                    <option value="SERVICE_REQUEST">🛎️ Demande de service</option>
                    <option value="QUESTION">❓ Question</option>
                  </select>
                </div>
                
                <div>
                  <label class="text-sm font-medium text-slate-700 mb-1 block">Priorité</label>
                  <select [(ngModel)]="ticket.priority" name="prio" class="w-full rounded-lg border-slate-300 px-4 py-2.5 border">
                    <option value="LOW">Basse</option>
                    <option value="NORMAL">Normale</option>
                    <option value="HIGH">Haute</option>
                    <option value="CRITICAL">Critique</option>
                  </select>
                </div>
                <div>
                  <label class="text-sm font-medium text-slate-700 mb-1 block">Sévérité</label>
                  <select [(ngModel)]="ticket.severity" name="sev" class="w-full rounded-lg border-slate-300 px-4 py-2.5 border">
                    <option value="MINOR">Mineure</option>
                    <option value="NORMAL">Normale</option>
                    <option value="MAJOR">Majeure</option>
                    <option value="BLOCKER">Bloquante</option>
                  </select>
                </div>
                <div>
                  <label class="text-sm font-medium text-slate-700 mb-1 block">Version cible</label>
                  <select [(ngModel)]="ticket.targetVersionId" name="tv" class="w-full rounded-lg border-slate-300 px-4 py-2.5 border">
                    <option [ngValue]="0">-- Aucune --</option>
                    @for (v of versions(); track v.id) {
                      <option [ngValue]="v.id">{{ v.name }} — {{ v.versionNumber }}</option>
                    }
                  </select>
                </div>
                <div *ngIf="isEdit">
                  <label class="text-sm font-medium text-slate-700 mb-1 block">Version correctrice</label>
                  <select [(ngModel)]="ticket.fixVersionId" name="fv" class="w-full rounded-lg border-slate-300 px-4 py-2.5 border">
                    <option [ngValue]="0">-- Aucune --</option>
                    @for (v of versions(); track v.id) {
                      <option [ngValue]="v.id">{{ v.name }} — {{ v.versionNumber }}</option>
                    }
                  </select>
                </div>
                <div>
                  <label class="text-sm font-medium text-slate-700 mb-1 block">Échéance</label>
                  <input type="datetime-local" [(ngModel)]="dueDateStr" name="due"
                         class="w-full rounded-lg border-slate-300 px-4 py-2.5 border">
                </div>
                <div>
                  <label class="text-sm font-medium text-slate-700 mb-1 block">Assigné à</label>
                  <select [(ngModel)]="ticket.assigneeId" name="aid" class="w-full rounded-lg border-slate-300 px-4 py-2.5 border">
                    <option [ngValue]="0">-- Non assigné --</option>
                    @for (u of assignees(); track u.userId) {
                      <option [ngValue]="u.userId">{{ u.username }} ({{ u.fullName }})</option>
                    }
                  </select>
                </div>
                <div *ngIf="isEdit && (ticket.status === 'RESOLVED' || ticket.status === 'CLOSED')" class="md:col-span-2">
                  <label class="text-sm font-medium text-slate-700 mb-1 block">Résolution</label>
                  <select [(ngModel)]="ticket.resolution" name="res" class="w-full rounded-lg border-slate-300 px-4 py-2.5 border">
                    <option value="">-- Aucune --</option>
                    <option value="FIXED">Corrigé (FIXED)</option>
                    <option value="WONTFIX">Ne sera pas corrigé</option>
                    <option value="DUPLICATE">Doublon</option>
                    <option value="INVALID">Invalide</option>
                    <option value="CANNOT_REPRODUCE">Non reproductible</option>
                    <option value="NOT_A_BUG">Pas un bug</option>
                  </select>
                </div>
              </div>
              <div>
                <label class="text-sm font-medium text-slate-700 mb-1 block">Description détaillée</label>
                <textarea [(ngModel)]="ticket.description" name="desc" rows="10"
                          class="w-full rounded-lg border-slate-300 px-4 py-2.5 font-mono text-sm border"
                          placeholder="Décrivez le problème ou la demande avec précision: étapes pour reproduire, comportement attendu, captures d'écran..."></textarea>
              </div>
              @if (isEdit && ticket.resolution) {
                <div>
                  <label class="text-sm font-medium text-slate-700 mb-1 block">Note de résolution</label>
                  <textarea [(ngModel)]="ticket.resolutionDescription" name="resd" rows="4"
                            class="w-full rounded-lg border-slate-300 px-4 py-2.5 border"
                            placeholder="Explication de la résolution"></textarea>
                </div>
              }
            </div>
          </app-section-card>
        </div>

        <div class="space-y-5">
          <app-section-card title="Aperçu" icon="M15 12a3 3 0 11-6 0 3 3 0 016 0z">
            <div class="space-y-3 text-sm">
              <div class="flex flex-wrap gap-2">
                <app-badge kind="type" [value]="ticket.type || 'BUG'" [label]="(ticket.type || 'BUG').replace('_',' ')"></app-badge>
                <app-badge kind="status" [value]="ticket.status || 'NEW'" [label]="(ticket.status || 'NEW').replace('_',' ')"></app-badge>
              </div>
              <div class="flex flex-wrap gap-2">
                <app-badge kind="priority" [value]="ticket.priority || 'NORMAL'" [label]="(ticket.priority || 'NORMAL').replace('_',' ')"></app-badge>
                <app-badge kind="severity" [value]="ticket.severity || 'NORMAL'" [label]="(ticket.severity || 'NORMAL').replace('_',' ')"></app-badge>
              </div>
              <div *ngIf="project" class="pt-2 border-t border-slate-100">
                <p class="text-xs text-slate-500 uppercase tracking-wide font-semibold mb-1">Projet</p>
                <p class="font-medium text-slate-800">{{ project?.name }}</p>
              </div>
              @if (isEdit && ticket.createdAt) {
                <div class="pt-2 border-t border-slate-100">
                  <p class="text-xs text-slate-500 uppercase tracking-wide font-semibold mb-1">Créé le</p>
                  <p class="font-medium text-slate-800">{{ formatDate(ticket.createdAt) }}</p>
                </div>
              }
            </div>
          </app-section-card>

          <app-section-card title="Soumettre" icon="M5 13l4 4L19 7">
            <div class="space-y-3 text-sm text-slate-600">
              @if (!isEdit) {
                <p>Le ticket sera créé avec vous comme auteur et sera visible par les membres du projet sélectionné.</p>
              }
              <div class="flex flex-col gap-2 pt-2">
                <button type="submit" [disabled]="!canSubmit()"
                        class="w-full px-4 py-2.5 rounded-lg bg-indigo-600 text-white font-medium shadow-sm hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed transition">
                  <i class="fa-solid fa-check mr-2"></i>{{ isEdit ? 'Enregistrer les modifications' : 'Créer le ticket' }}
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
export class TicketEditComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private api = inject(ApiService);
  private toast = inject(ToastService);

  readonly auth = inject(AuthService);
  readonly Boolean = Boolean;

  isEdit = false;
  ticket: Partial<Ticket> & { projectId: number; title: string; description: string; status: string; type: string; priority: string; severity: string; } = {
    projectId: 0, title: '', description: '', status: 'NEW', type: 'BUG', priority: 'NORMAL', severity: 'NORMAL'
  };
  dueDateStr = '';

  projects = signal<Project[]>([]);
  categories = signal<CategoryDTO[]>([]);
  versions = signal<VersionDTO[]>([]);
  assignees = signal<ProjectMemberDTO[]>([]);
  project: Project | null = null;
  projectId = 0;

  ngOnInit(): void {
    this.api.getProjects().subscribe(p => this.projects.set(p));
    //this.api.getUsers().subscribe(u => this.assignees.set(u));

    const urlProj = Number(this.route.snapshot.paramMap.get('projectId'));
    const id = Number(this.route.snapshot.paramMap.get('id'));

    if (urlProj > 0) {
      this.ticket.projectId = urlProj;
      this.projectId = urlProj;
      this.onProjectChange();
    }
    if (id > 0) {
      this.isEdit = true;
      this.api.getTicket(id).subscribe(t => {
        this.ticket = { ...t };
        this.projectId = t.projectId;
        if (t.dueDate) {
          const d = new Date(t.dueDate);
          const pad = (n: number) => String(n).padStart(2, '0');
          this.dueDateStr = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
        }
        this.api.getProject(t.projectId).subscribe(p => this.project = p);
        this.refreshRelations(t.projectId);
      });
    } else if (urlProj > 0) {
      this.api.getProject(urlProj).subscribe(p => this.project = p);
    }
  }

  onProjectChange() {
    const pid = this.ticket.projectId;
    this.projectId = pid;
    if (pid > 0) {
      this.api.getProject(pid).subscribe(p => this.project = p);
      this.refreshRelations(pid);
    } else {
      this.project = null;
      this.categories.set([]);
      this.versions.set([]);
    }
  }

  private refreshRelations(pid: number) {
    this.api.getCategories(pid, true).subscribe(c => this.categories.set(c));
    this.api.getVersions(pid, false).subscribe(v => this.versions.set(v));
    this.api.getProjectMembers(pid).subscribe(m => this.assignees.set(m));
  }

  canSubmit() {
    return this.ticket.title.trim() && this.ticket.projectId > 0 && this.ticket.description.trim();
  }

  formatDate(iso?: string | null) {
    return iso ? new Date(iso).toLocaleDateString('fr-FR') : '—';
  }

  submit() {
    if (!this.canSubmit()) {
      this.toast.error('Formulaire incomplet', 'Veuillez renseigner au moins le projet, le titre et la description.');
      return;
    }
    const body: any = { ...this.ticket };
    if (this.dueDateStr) body.dueDate = new Date(this.dueDateStr).toISOString();
    else body.dueDate = null;
    if (!body.categoryId) delete body.categoryId;
    if (!body.targetVersionId) delete body.targetVersionId;
    if (!body.fixVersionId) delete body.fixVersionId;
    if (!body.assigneeId) delete body.assigneeId;

    if (this.isEdit) {
      this.api.updateTicket(this.ticket.id!, body).subscribe(t => {
        this.toast.success('Ticket mis à jour');
        this.router.navigate(['/tickets', t.id]);
      });
    } else {
      this.api.createTicket(body).subscribe(t => {
        this.toast.success('Ticket créé', `#${t.id} ${t.title}`);
        this.router.navigate(['/tickets', t.id]);
      });
    }
  }

  cancel() {
    if (this.isEdit && this.ticket.id) this.router.navigate(['/tickets', this.ticket.id]);
    else if (this.projectId) this.router.navigate(['/projects', this.projectId]);
    else this.router.navigate(['/tickets']);
  }
}

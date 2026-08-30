import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService, Project } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';
import { ToastService } from '../../services/toast.service';
import { SectionCardComponent } from '../../components/section-card.component';

@Component({
  selector: 'app-project-edit',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, SectionCardComponent],
  template: `
    <div class="space-y-5">
      <div class="flex items-center justify-between gap-3">
        <div>
          <button routerLink="/projects" class="text-sm text-slate-500 hover:text-indigo-600 mb-1 inline-flex items-center gap-1">
            <i class="fa-solid fa-chevron-left text-xs"></i> Retour aux projets
          </button>
          <h1 class="text-2xl font-bold text-slate-900">{{ isEdit ? 'Modifier le projet' : 'Créer un projet' }}</h1>
        </div>
      </div>

      <form (ngSubmit)="submit()" class="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div class="lg:col-span-2">
          <app-section-card title="Informations du projet" icon="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z">
            <div class="space-y-4">
              <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label class="text-sm font-medium text-slate-700 mb-1 block">Nom du projet <span class="text-red-500">*</span></label>
                  <input [(ngModel)]="project.name" name="pname" type="text"
                         class="w-full rounded-lg border-slate-300 px-4 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 border"
                         placeholder="Ex: Application mobile TT">
                </div>
                <div>
                  <label class="text-sm font-medium text-slate-700 mb-1 block">Identifiant <span class="text-red-500">*</span></label>
                  <input [(ngModel)]="project.identifier" name="pid" type="text"
                         [disabled]="isEdit"
                         class="w-full rounded-lg border-slate-300 px-4 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 border disabled:bg-slate-100 uppercase font-mono"
                         placeholder="Ex: APPMOB">
                </div>
              </div>

              <div>
                <label class="text-sm font-medium text-slate-700 mb-1 block">Statut</label>
                <select [(ngModel)]="project.status" name="st" class="w-full rounded-lg border-slate-300 px-4 py-2.5 border">
                  <option value="ACTIVE">Actif</option>
                  <option value="INACTIVE">Inactif</option>
                  <option value="ARCHIVED">Archivé</option>
                </select>
              </div>

              <div>
                <label class="text-sm font-medium text-slate-700 mb-1 block">Description</label>
                <textarea [(ngModel)]="project.description" name="pdesc" rows="10"
                          class="w-full rounded-lg border-slate-300 px-4 py-2.5 text-sm border"
                          placeholder="Objectif, contexte, équipes concernées..."></textarea>
              </div>
            </div>
          </app-section-card>
        </div>

        <div>
          <app-section-card title="Actions" icon="M5 13l4 4L19 7">
            <div class="space-y-4">
              <div class="p-4 bg-indigo-50/60 rounded-lg border border-indigo-100 text-xs text-indigo-700">
                <p class="font-semibold mb-1">💡 Bonnes pratiques</p>
                <ul class="space-y-1 list-disc list-inside">
                  <li>Un identifiant court et unique, lettres uniquement.</li>
                  <li>Une description claire aide les nouveaux arrivants.</li>
                  <li>Les projets archivés sont en lecture seule.</li>
                </ul>
              </div>

              <div class="flex flex-col gap-2">
                <button type="submit" [disabled]="!canSubmit()"
                        class="w-full px-4 py-2.5 rounded-lg bg-indigo-600 text-white font-medium shadow-sm hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed transition">
                  <i class="fa-solid fa-check mr-2"></i>{{ isEdit ? 'Enregistrer les modifications' : 'Créer le projet' }}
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
export class ProjectEditComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private api = inject(ApiService);
  private toast = inject(ToastService);
  readonly auth = inject(AuthService);

  isEdit = false;
  project: Partial<Project> & { name: string; identifier: string; status: string; description: string } = {
    name: '', identifier: '', status: 'ACTIVE', description: ''
  };

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (id > 0) {
      this.isEdit = true;
      this.api.getProject(id).subscribe(p => {
        this.project = {
          ...p,
          description: p.description || '',
          status: p.status || 'ACTIVE',
          identifier: p.identifier || '',
          name: p.name || '',
        };
      });
    }
  }

  canSubmit() {
    return this.project.name.trim() && /^[A-Za-z0-9_-]{2,}$/.test(this.project.identifier);
  }

  submit() {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    const body: any = {
      ...this.project,
      identifier: this.project.identifier.toUpperCase(),
      description: this.project.description || null,
    };
    if (this.isEdit) {
      this.api.updateProject(id, body).subscribe(p => {
        this.toast.success('Projet mis à jour');
        this.router.navigate(['/projects', p.id]);
      });
    } else {
      this.api.createProject(body).subscribe(p => {
        this.toast.success('Projet créé', p.name);
        this.router.navigate(['/projects', p.id]);
      });
    }
  }

  cancel() {
    if (this.isEdit) {
      const id = Number(this.route.snapshot.paramMap.get('id'));
      if (id > 0) this.router.navigate(['/projects', id]);
    } else this.router.navigate(['/projects']);
  }
}

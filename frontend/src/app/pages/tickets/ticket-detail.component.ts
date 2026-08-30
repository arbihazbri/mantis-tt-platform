import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService, Ticket, CommentDTO, AttachmentDTO, TicketHistoryDTO, TicketRelationDTO, UserDTO, VersionDTO, ProjectMemberDTO} from '../../services/api.service';
import { AuthService } from '../../services/auth.service';
import { ToastService } from '../../services/toast.service';
import { ConfirmDialogService } from '../../services/confirm-dialog.service';
import { BadgeComponent } from '../../components/badge.component';
import { EmptyStateComponent } from '../../components/empty-state.component';
import { SectionCardComponent } from '../../components/section-card.component';
import { ModalComponent } from '../../components/modal.component';

type Tab = 'details' | 'comments' | 'attachments' | 'history' | 'relations' | 'versions';
@Component({
  selector: 'app-ticket-detail',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, BadgeComponent, EmptyStateComponent, SectionCardComponent, ModalComponent],
  template: `
    @if (ticket(); as t) {
      <div class="space-y-5">
        <!-- Breadcrumb + actions -->
        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <nav class="text-sm text-slate-500 mb-1 flex items-center gap-2">
              <a [routerLink]="['/projects', t.projectId]" class="hover:text-indigo-600">{{ t.projectName }}</a>
              <span>/</span>
              <a routerLink="/tickets" class="hover:text-indigo-600">Tickets</a>
              <span>/</span>
              <span class="text-slate-700 font-medium">#{{ t.id }}</span>
            </nav>
            <h1 class="text-2xl font-bold text-slate-900">{{ t.title }}</h1>
          </div>
          <div class="flex flex-wrap gap-2">
            <button *ngIf="auth.hasRole('ADMIN') || auth.hasRole('PROJECT_MANAGER') || auth.hasRole('DEVELOPER')"
                    (click)="router.navigate(['/tickets', t.id, 'edit'])"
                    class="px-3.5 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-white text-sm font-medium flex items-center gap-2 transition">
              <i class="fa-solid fa-pen text-xs"></i> Modifier
            </button>
            <!-- Workflow buttons -->
            <ng-container *ngIf="auth.hasRole('ADMIN') || auth.hasRole('PROJECT_MANAGER') || auth.hasRole('DEVELOPER')">
              <button *ngIf="t.status === 'NEW' || t.status === 'REOPENED'"
                      (click)="openAssign()"
                      class="px-3.5 py-2 rounded-lg bg-violet-600 text-white text-sm font-medium hover:bg-violet-500 shadow-sm flex items-center gap-2 transition">
                <i class="fa-solid fa-user-plus"></i> Affecter
              </button>
              <button *ngIf="t.status === 'ASSIGNED'"
                      (click)="startProgress()"
                      class="px-3.5 py-2 rounded-lg bg-amber-600 text-white text-sm font-medium hover:bg-amber-500 shadow-sm flex items-center gap-2 transition">
                <i class="fa-solid fa-play"></i> Démarrer le travail
              </button>
              <button *ngIf="t.status === 'IN_PROGRESS'"
                      (click)="openResolve()"
                      class="px-3.5 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-500 shadow-sm flex items-center gap-2 transition">
                <i class="fa-solid fa-circle-check"></i> Résoudre
              </button>
              <button *ngIf="t.status === 'RESOLVED'"
                      (click)="closeTicket()"
                      class="px-3.5 py-2 rounded-lg bg-slate-800 text-white text-sm font-medium hover:bg-slate-700 shadow-sm flex items-center gap-2 transition">
                <i class="fa-solid fa-lock"></i> Clôturer
              </button>
              <button *ngIf="t.status === 'CLOSED' || t.status === 'RESOLVED'"
                      (click)="reopenTicket()"
                      class="px-3.5 py-2 rounded-lg bg-rose-600 text-white text-sm font-medium hover:bg-rose-500 shadow-sm flex items-center gap-2 transition">
                <i class="fa-solid fa-rotate-left"></i> Rouvrir
              </button>
            </ng-container>
            <button *ngIf="auth.hasRole('ADMIN')" (click)="askDelete()"
                    class="px-3.5 py-2 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 text-sm font-medium flex items-center gap-2 transition">
              <i class="fa-solid fa-trash"></i>
            </button>
          </div>
        </div>

        <!-- Summary info -->
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div class="lg:col-span-2 space-y-5">
            <app-section-card title="Résumé" icon="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z">
              <dl class="grid grid-cols-2 md:grid-cols-2 gap-x-6 gap-y-4 text-sm">
                <div>
                  <dt class="text-slate-500 mb-0.5">Statut</dt>
                  <dd><app-badge kind="status" [value]="t.status" [label]="t.status.replace('_', ' ')"></app-badge></dd>
                </div>
                <div>
                  <dt class="text-slate-500 mb-0.5">Type</dt>
                  <dd><app-badge kind="type" [value]="t.type" [label]="t.type.replace('_', ' ')"></app-badge></dd>
                </div>
                <div>
                  <dt class="text-slate-500 mb-0.5">Priorité</dt>
                  <dd><app-badge kind="priority" [value]="t.priority" [label]="t.priority.replace('_', ' ')"></app-badge></dd>
                </div>
                <div>
                  <dt class="text-slate-500 mb-0.5">Sévérité</dt>
                  <dd><app-badge kind="severity" [value]="t.severity" [label]="t.severity.replace('_', ' ')"></app-badge></dd>
                </div>
                <div>
                  <dt class="text-slate-500 mb-0.5">Créé par</dt>
                  <dd class="font-medium text-slate-800">{{ t.reporterName || '—' }}</dd>
                </div>
                <div>
                  <dt class="text-slate-500 mb-0.5">Assigné à</dt>
                  <dd class="font-medium text-slate-800">{{ t.assigneeName || 'Non assigné' }}</dd>
                </div>
                <div>
                  <dt class="text-slate-500 mb-0.5">Catégorie</dt>
                  <dd class="font-medium text-slate-800">{{ t.categoryName || '—' }}</dd>
                </div>
                <div>
                  <dt class="text-slate-500 mb-0.5">Version cible</dt>
                  <dd class="font-medium text-slate-800">{{ t.targetVersionName || '—' }}</dd>
                </div>
                <div *ngIf="t.status === 'RESOLVED' || t.status === 'CLOSED'">
                  <dt class="text-slate-500 mb-0.5">Résolution</dt>
                  <dd class="font-medium text-slate-800">{{ t.resolution || '—' }}</dd>
                </div>
                <div *ngIf="t.fixVersionName">
                  <dt class="text-slate-500 mb-0.5">Version correctrice</dt>
                  <dd class="font-medium text-slate-800">{{ t.fixVersionName }}</dd>
                </div>
                <div>
                  <dt class="text-slate-500 mb-0.5">Date échéance</dt>
                  <dd class="font-medium text-slate-800">{{ t.dueDate ? formatDate(t.dueDate) : '—' }}</dd>
                </div>
                <div>
                  <dt class="text-slate-500 mb-0.5">Créé le</dt>
                  <dd class="font-medium text-slate-800">{{ formatDateTime(t.createdAt) }}</dd>
                </div>
              </dl>

              <div *ngIf="t.resolutionDescription" class="mt-5 p-4 bg-slate-50 rounded-lg border border-slate-200">
                <p class="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Note de résolution</p>
                <p class="text-sm text-slate-700 whitespace-pre-wrap">{{ t.resolutionDescription }}</p>
              </div>

              <div class="mt-5">
                <p class="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Description</p>
                @if (t.description) {
                  <div class="prose prose-slate prose-sm max-w-none whitespace-pre-wrap text-slate-800 leading-relaxed bg-slate-50/50 border border-slate-100 rounded-lg p-4 min-h-[100px]">{{ t.description }}</div>
                } @else {
                  <div class="prose prose-slate prose-sm max-w-none text-slate-500 italic bg-slate-50/50 border border-slate-100 rounded-lg p-4 min-h-[100px] flex items-center">Aucune description</div>
                }
              </div>
            </app-section-card>

            <!-- Tabs -->
            <div class="bg-white rounded-xl border border-slate-200 shadow-sm">
              <div class="border-b border-slate-200 overflow-x-auto">
                <nav class="flex min-w-max">
                  @for (tab of tabs(); track tab.key) {
                    <button (click)="activeTab.set(tab.key)"
                            class="px-5 py-3.5 text-sm font-medium border-b-2 whitespace-nowrap transition"
                            [class.border-indigo-600]="activeTab() === tab.key"
                            [class.text-indigo-600]="activeTab() === tab.key"
                            [class.border-transparent]="activeTab() !== tab.key"
                            [class.text-slate-600]="activeTab() !== tab.key"
                            [class.hover:text-slate-800]="activeTab() !== tab.key">
                      <i class="fa-solid mr-2" [class]="tab.icon"></i>{{ tab.label }}
                      <span *ngIf="tab.count > 0" class="ml-2 inline-flex items-center justify-center rounded-full bg-slate-100 text-slate-700 text-xs px-2 py-0.5">{{ tab.count }}</span>
                    </button>
                  }
                </nav>
              </div>
              <div class="p-5">
                @switch (activeTab()) {
                  @case ('comments') {
                    <!-- Ajouter commentaire -->
                    <div class="mb-6">
                      <textarea
                        [(ngModel)]="newComment" rows="3"
                        placeholder="Écrire un commentaire..."
                        class="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"></textarea>
                      <div class="flex items-center justify-between mt-2">
                        <label class="flex items-center gap-2 text-xs text-slate-600">
                          <input type="checkbox" [(ngModel)]="commentInternal">
                          Commentaire interne
                        </label>
                        <button (click)="addComment()" [disabled]="!newComment.trim()"
                                class="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed shadow-sm transition">
                          Publier le commentaire
                        </button>
                      </div>
                    </div>

                    <div class="space-y-4">
                      @if (comments().length === 0) {
                        <app-empty-state title="Aucun commentaire" description="Soyez le premier à réagir sur ce ticket."></app-empty-state>
                      }
                      @for (c of comments(); track c.id) {
                        <div class="flex gap-3">
                          <div class="w-9 h-9 rounded-full gradient-bg flex-shrink-0 flex items-center justify-center text-white text-xs font-bold shadow-sm">
                            {{ (c.authorName || '?').charAt(0).toUpperCase() }}
                          </div>
                          <div class="flex-1 min-w-0">
                            <div class="rounded-lg border border-slate-200 p-4"
                                 [class.bg-amber-50]="c.isInternal">
                              <div class="flex flex-wrap items-center gap-2 text-xs mb-1">
                                <span class="font-semibold text-slate-900">{{ c.authorName }}</span>
                                <span class="text-slate-400">• {{ formatDateTime(c.createdAt) }}</span>
                                @if (c.isEdited) { <span class="text-slate-400">(édité)</span> }
                                @if (c.isInternal) { <span class="px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 font-semibold uppercase">Interne</span> }
                              </div>
                              <p class="text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">{{ c.content }}</p>
                            </div>
                            <div class="mt-1 flex gap-3 text-xs">
                              <button *ngIf="c.authorId === auth.currentUser()?.userId || auth.hasRole('ADMIN')"
                                      (click)="startEditComment(c)"
                                      class="text-slate-500 hover:text-indigo-600">Modifier</button>
                              <button *ngIf="c.authorId === auth.currentUser()?.userId || auth.hasRole('ADMIN')"
                                      (click)="askDeleteComment(c)"
                                      class="text-slate-500 hover:text-red-600">Supprimer</button>
                            </div>
                          </div>
                        </div>
                      }
                    </div>
                  }

                  @case ('attachments') {
                    <div class="mb-5 flex items-center gap-3">
                      <label class="flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-500 shadow-sm transition cursor-pointer">
                        <i class="fa-solid fa-cloud-arrow-up"></i>
                        Ajouter une pièce jointe
                        <input type="file" class="hidden" (change)="onFileChosen($event)">
                      </label>
                      <span class="text-xs text-slate-500">Max 25MB / fichier</span>
                    </div>
                    <div *ngIf="attachments().length === 0" class="py-6">
                      <app-empty-state title="Aucune pièce jointe"></app-empty-state>
                    </div>
                    <ul class="space-y-2">
                      @for (a of attachments(); track a.id) {
                        <li class="flex items-center gap-3 p-3 rounded-lg border border-slate-200 hover:bg-slate-50 transition">
                          <div class="w-10 h-10 rounded-lg bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center flex-shrink-0">
                            <i class="fa-solid fa-file"></i>
                          </div>
                          <div class="flex-1 min-w-0">
                            <p class="font-medium text-sm text-slate-900 truncate">{{ a.originalFileName }}</p>
                            <p class="text-xs text-slate-500">{{ formatBytes(a.fileSize) }} o • par {{ a.uploaderName }} • {{ formatDateTime(a.uploadedAt) }}</p>
                          </div>
                          <button (click)="api.downloadAttachment(t.id, a.id, a.originalFileName)"
                                  class="px-2.5 py-1.5 rounded-md text-sm font-medium text-slate-700 hover:bg-slate-100 border border-slate-300">
                            <i class="fa-solid fa-download mr-1"></i>Télécharger
                          </button>
                          <button *ngIf="a.uploaderId === auth.currentUser()?.userId || auth.hasRole('ADMIN')"
                                  (click)="askDeleteAttachment(a)"
                                  class="px-2.5 py-1.5 rounded-md text-sm font-medium text-red-600 hover:bg-red-50 border border-red-200">
                            <i class="fa-solid fa-trash"></i>
                          </button>
                        </li>
                      }
                    </ul>
                  }

                  @case ('history') {
                    @if (history().length === 0) {
                      <app-empty-state title="Aucun historique"></app-empty-state>
                    }
                    <ol class="relative border-s-2 border-slate-200 ms-3 space-y-6">
                      @for (h of history(); track h.id) {
                        <li class="ms-6">
                          <span class="absolute -start-3.5 flex items-center justify-center w-7 h-7 rounded-full bg-white border-2 border-indigo-500 text-indigo-600">
                            <i class="fa-solid fa-clock text-xs"></i>
                          </span>
                          <div class="p-4 bg-slate-50 border border-slate-200 rounded-lg">
                            <div class="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1.5">
                              <span class="font-semibold text-slate-900">{{ h.changedByName }}</span>
                              <span>• {{ formatDateTime(h.changedAt) }}</span>
                            </div>
                            <p class="text-sm text-slate-700">{{ h.description || (h.field + ' modifié') }}</p>
                            @if (h.oldValue || h.newValue) {
                              <div class="mt-2 flex flex-wrap gap-3 text-xs">
                                <span class="px-2 py-1 rounded bg-red-50 border border-red-200 text-red-700">
                                  Avant: <b>{{ h.oldValue || '—' }}</b>
                                </span>
                                <span class="px-2 py-1 rounded bg-emerald-50 border border-emerald-200 text-emerald-700">
                                  Après: <b>{{ h.newValue || '—' }}</b>
                                </span>
                              </div>
                            }
                          </div>
                        </li>
                      }
                    </ol>
                  }

                  @case ('relations') {
                    <div class="mb-5">
                      <button (click)="openAddRelation()"
                              class="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-500 shadow-sm transition">
                        <i class="fa-solid fa-link mr-2"></i>Ajouter une relation
                      </button>
                    </div>
                    <div *ngIf="relations().length === 0">
                      <app-empty-state title="Aucune relation" description="Ce ticket n'est lié à aucun autre."></app-empty-state>
                    </div>
                    <div class="space-y-2">
                      @for (r of relations(); track r.id) {
                        <div class="flex items-center gap-3 p-3 rounded-lg border border-slate-200 hover:bg-slate-50 transition">
                          <div class="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold uppercase tracking-wide">
                            {{ r.relationType.replace('_', ' ') }}
                          </div>
                          <div class="flex-1 min-w-0">
                            @if (r.sourceTicketId === t.id) {
                              <a [routerLink]="['/tickets', r.targetTicketId]"
                                 class="text-sm font-medium text-indigo-700 hover:underline line-clamp-1">
                                #{{ r.targetTicketId }} — {{ r.targetTicketTitle }}
                              </a>
                            } @else {
                              <a [routerLink]="['/tickets', r.sourceTicketId]"
                                 class="text-sm font-medium text-indigo-700 hover:underline line-clamp-1">
                                #{{ r.sourceTicketId }} — {{ r.sourceTicketTitle }}
                              </a>
                            }
                          </div>
                          <button (click)="askDeleteRelation(r)"
                                  class="px-2.5 py-1.5 rounded-md text-sm font-medium text-red-600 hover:bg-red-50 border border-red-200">
                            <i class="fa-solid fa-unlink"></i>
                          </button>
                        </div>
                      }
                    </div>
                  }

                  @case ('versions') {
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div class="p-4 rounded-lg border border-slate-200 bg-slate-50/50">
                        <p class="text-xs font-semibold uppercase text-slate-500 mb-1.5">Version cible</p>
                        <p class="text-sm font-semibold text-slate-900">{{ t.targetVersionName || 'Non définie' }}</p>
                        <p class="text-xs text-slate-500 mt-0.5">Version prévue pour résoudre ce ticket</p>
                      </div>
                      <div class="p-4 rounded-lg border border-slate-200 bg-emerald-50/40">
                        <p class="text-xs font-semibold uppercase text-slate-500 mb-1.5">Version correctrice</p>
                        <p class="text-sm font-semibold text-slate-900">{{ t.fixVersionName || 'Non définie' }}</p>
                        <p class="text-xs text-slate-500 mt-0.5">Version dans laquelle ce ticket a été résolu</p>
                      </div>
                    </div>
                    <p class="text-xs text-slate-500 mt-3"><i class="fa-solid fa-circle-info mr-1 text-indigo-500"></i>Les versions sont modifiables via le bouton "Modifier" du ticket.</p>
                  }
                }
              </div>
            </div>
          </div>

          <!-- Right column: people + quick info -->
          <aside class="space-y-5">
            <app-section-card title="Personnes" icon="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197">
              <div class="space-y-4">
                <div>
                  <p class="text-xs text-slate-500 uppercase mb-1">Signalé par</p>
                  <div class="flex items-center gap-2">
                    <div class="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center text-xs font-bold text-slate-700">
                      {{ (t.reporterName || '?').charAt(0).toUpperCase() }}
                    </div>
                    <span class="text-sm font-medium text-slate-800">{{ t.reporterName || '—' }}</span>
                  </div>
                </div>
                <div>
                  <p class="text-xs text-slate-500 uppercase mb-1">Assigné à</p>
                  <div class="flex items-center gap-2">
                    <div class="w-8 h-8 rounded-full gradient-bg flex items-center justify-center text-xs font-bold text-white">
                      {{ (t.assigneeName || '?').charAt(0).toUpperCase() }}
                    </div>
                    <span class="text-sm font-medium text-slate-800">{{ t.assigneeName || 'Non assigné' }}</span>
                  </div>
                  <button (click)="openAssign()"
                          class="mt-2 text-xs font-medium text-indigo-600 hover:underline">Changer l'assignation</button>
                </div>
              </div>
            </app-section-card>

            <app-section-card title="Dates" icon="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z">
              <dl class="space-y-2 text-sm">
                <div class="flex justify-between"><dt class="text-slate-500">Créé le</dt><dd class="font-medium">{{ formatDate(t.createdAt) }}</dd></div>
                <div class="flex justify-between"><dt class="text-slate-500">Mise à jour</dt><dd class="font-medium">{{ formatDate(t.updatedAt) }}</dd></div>
                <div *ngIf="t.resolvedAt" class="flex justify-between"><dt class="text-slate-500">Résolu le</dt><dd class="font-medium text-emerald-600">{{ formatDate(t.resolvedAt) }}</dd></div>
                <div *ngIf="t.closedAt" class="flex justify-between"><dt class="text-slate-500">Clôturé le</dt><dd class="font-medium text-slate-700">{{ formatDate(t.closedAt) }}</dd></div>
                <div *ngIf="t.dueDate" class="flex justify-between items-center">
                  <dt class="text-slate-500">Échéance</dt>
                  <dd class="font-medium" [class.text-red-600]="isOverdue(t.dueDate)">
                    <i class="fa-solid fa-calendar-xmark mr-1" *ngIf="isOverdue(t.dueDate) && t.status !== 'CLOSED'"></i>
                    {{ formatDate(t.dueDate) }}
                  </dd>
                </div>
              </dl>
            </app-section-card>
          </aside>
        </div>
      </div>

      <!-- Modals -->
      <app-modal [(open)]="assignOpen" title="Affecter le ticket" maxWidth="480px">
        <form (ngSubmit)="submitAssign()" class="space-y-4">
          <label>
            <span class="text-sm font-medium text-slate-700 mb-1 block">Utilisateur à qui assigner</span>
            <select [(ngModel)]="assignUser" name="u" class="w-full rounded-lg border-slate-300 px-4 py-2.5 text-sm focus:ring-indigo-500 focus:border-indigo-500">
              <option [ngValue]="0">-- Choisir un membre --</option>
              @for (u of projectUsers(); track u.userId) {
                <option [ngValue]="u.userId">{{ u.username }} — {{ u.fullName }}</option>
              }
            </select>
          </label>
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" (click)="assignOpen = false" class="px-4 py-2 rounded-lg border-slate-300 text-sm text-slate-700 hover:bg-slate-50 border">Annuler</button>
            <button type="submit" class="px-4 py-2 rounded-lg bg-violet-600 text-white text-sm font-medium hover:bg-violet-500">Affecter</button>
          </div>
        </form>
      </app-modal>

      <app-modal [(open)]="resolveOpen" title="Résoudre le ticket" maxWidth="560px">
        <form (ngSubmit)="submitResolve()" class="space-y-4">
          <label>
            <span class="text-sm font-medium text-slate-700 mb-1 block">Résolution</span>
            <select [(ngModel)]="resolutionChoice" name="r" class="w-full rounded-lg border-slate-300 px-4 py-2.5 text-sm">
              <option value="FIXED">Corrigé (FIXED)</option>
              <option value="WONTFIX">Ne sera pas corrigé (WONTFIX)</option>
              <option value="DUPLICATE">Doublon (DUPLICATE)</option>
              <option value="INVALID">Invalide (INVALID)</option>
              <option value="CANNOT_REPRODUCE">Non reproductible</option>
              <option value="NOT_A_BUG">Pas un bug</option>
            </select>
          </label>
          <label>
            <span class="text-sm font-medium text-slate-700 mb-1 block">Version correctrice (optionnel)</span>
            <select [(ngModel)]="fixVersionChoice" name="fv" class="w-full rounded-lg border-slate-300 px-4 py-2.5 text-sm">
              <option [ngValue]="0">-- Aucune --</option>
              @for (v of projectVersions(); track v.id) {
                <option [ngValue]="v.id">{{ v.name }} ({{ v.versionNumber }})</option>
              }
            </select>
          </label>
          <label>
            <span class="text-sm font-medium text-slate-700 mb-1 block">Commentaire de résolution</span>
            <textarea rows="4" [(ngModel)]="resolutionDesc" name="d"
                      class="w-full rounded-lg border-slate-300 px-4 py-2.5 text-sm focus:ring-indigo-500 focus:border-indigo-500"
                      placeholder="Expliquer comment le ticket a été résolu..."></textarea>
          </label>
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" (click)="resolveOpen = false" class="px-4 py-2 rounded-lg border border-slate-300 text-sm text-slate-700 hover:bg-slate-50">Annuler</button>
            <button type="submit" class="px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-500">Marquer comme résolu</button>
          </div>
        </form>
      </app-modal>

      <app-modal [(open)]="addRelationOpen" title="Ajouter une relation" maxWidth="520px">
        <form (ngSubmit)="submitAddRelation()" class="space-y-4">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label>
              <span class="text-sm font-medium text-slate-700 mb-1 block">Type de relation</span>
              <select [(ngModel)]="relType" name="reltype" class="w-full rounded-lg border-slate-300 px-4 py-2.5 text-sm">
                <option value="DEPENDS_ON">Dépend de</option>
                <option value="BLOCKS">Bloque</option>
                <option value="RELATED_TO">Lié à</option>
                <option value="DUPLICATE_OF">Doublon de</option>
                <option value="SUBTASK_OF">Sous-tâche de</option>
              </select>
            </label>
            <label>
              <span class="text-sm font-medium text-slate-700 mb-1 block">Ticket cible</span>
              <input type="number" [(ngModel)]="relTargetId" name="relTarget" placeholder="ID du ticket"
                     class="w-full rounded-lg border-slate-300 px-4 py-2.5 text-sm focus:ring-indigo-500 focus:border-indigo-500">
            </label>
          </div>
          <p class="text-xs text-slate-500 bg-slate-50 p-3 rounded-lg border border-slate-200">
            Le ticket courant #{{ t.id }} sera <b>{{ relType.replace('_', ' ').toLowerCase() }}</b> le ticket saisi.
          </p>
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" (click)="addRelationOpen = false" class="px-4 py-2 rounded-lg border border-slate-300 text-sm text-slate-700 hover:bg-slate-50">Annuler</button>
            <button type="submit" class="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-500">Créer la relation</button>
          </div>
        </form>
      </app-modal>

      <!-- Edit comment modal -->
      <app-modal [(open)]="editCommentOpen" title="Modifier le commentaire" maxWidth="560px">
        <form (ngSubmit)="submitEditComment()" class="space-y-4">
          <textarea rows="6" [(ngModel)]="editCommentText" name="ect"
                    class="w-full rounded-lg border-slate-300 px-4 py-2.5 text-sm focus:ring-indigo-500 focus:border-indigo-500"></textarea>
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" (click)="editCommentOpen = false" class="px-4 py-2 rounded-lg border border-slate-300 text-sm text-slate-700 hover:bg-slate-50">Annuler</button>
            <button type="submit" class="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-500">Enregistrer</button>
          </div>
        </form>
      </app-modal>
    } @else {
      <div class="py-16 flex items-center justify-center">
        <div class="flex items-center gap-3 text-slate-500">
          <i class="fa-solid fa-spinner fa-spin text-xl"></i>
          <span>Chargement du ticket...</span>
        </div>
      </div>
    }
  `
})
export class TicketDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  readonly router = inject(Router);
  readonly api = inject(ApiService);
  readonly auth = inject(AuthService);
  private toast = inject(ToastService);
  private confirm = inject(ConfirmDialogService);

  readonly ticket = signal<Ticket | null>(null);
  readonly comments = signal<CommentDTO[]>([]);
  readonly attachments = signal<AttachmentDTO[]>([]);
  readonly history = signal<TicketHistoryDTO[]>([]);
  readonly relations = signal<TicketRelationDTO[]>([]);
  readonly projectUsers = signal<ProjectMemberDTO[]>([]);
  readonly projectVersions = signal<VersionDTO[]>([]);

  readonly activeTab = signal<Tab>('details');
  readonly tabs = computed(() => [
    { key: 'details' as Tab, label: 'Détails', icon: 'fa-info-circle', count: 0 },
    { key: 'comments' as Tab, label: 'Commentaires', icon: 'fa-comments', count: this.comments().length },
    { key: 'attachments' as Tab, label: 'Pièces jointes', icon: 'fa-paperclip', count: this.attachments().length },
    { key: 'history' as Tab, label: 'Historique', icon: 'fa-clock-rotate-left', count: this.history().length },
    { key: 'relations' as Tab, label: 'Relations', icon: 'fa-link', count: this.relations().length },
    { key: 'versions' as Tab, label: 'Versions', icon: 'fa-code-branch', count: 0 },
  ]);

  newComment = '';
  commentInternal = false;
  editingComment: CommentDTO | null = null;
  editCommentText = '';
  editCommentOpen = false;

  assignOpen = false;
  assignUser: number = 0;
  resolveOpen = false;
  resolutionChoice = 'FIXED';
  resolutionDesc = '';
  fixVersionChoice: number = 0;
  addRelationOpen = false;
  relType = 'DEPENDS_ON';
  relTargetId: number | null = null;

  ngOnInit(): void {
    this.route.params.subscribe(p => {
      const id = Number(p['id']);
      if (id) this.load(id);
    });
  }

  load(id: number) {
    this.api.getTicket(id).subscribe(t => {
      this.ticket.set(t);
      this.loadAssociated(t);
    });
  }

  private loadAssociated(t: Ticket) {
    this.api.getTicketComments(t.id).subscribe(c => this.comments.set(c));
    this.api.getTicketAttachments(t.id).subscribe(a => this.attachments.set(a));
    this.api.getTicketHistory(t.id).subscribe(h => this.history.set(h));
    this.api.getTicketRelations(t.id).subscribe(r => this.relations.set(r));
    this.api.getProjectMembers(t.projectId).subscribe(u => this.projectUsers.set(u));
    this.api.getVersions(t.projectId).subscribe(v => this.projectVersions.set(v));
  }

  // Comments
  addComment() {
    if (!this.newComment.trim() || !this.ticket()) return;
    this.api.addComment(this.ticket()!.id, this.newComment.trim(), this.commentInternal).subscribe(c => {
      this.comments.update(arr => [...arr, c]);
      this.newComment = '';
      this.toast.success('Commentaire publié');
    });
  }
  startEditComment(c: CommentDTO) {
    this.editingComment = c;
    this.editCommentText = c.content;
    this.editCommentOpen = true;
  }
  submitEditComment() {
    if (!this.editingComment || !this.ticket()) return;
    this.api.updateComment(this.ticket()!.id, this.editingComment.id, this.editCommentText.trim()).subscribe(u => {
      this.comments.update(arr => arr.map(x => x.id === u.id ? u : x));
      this.editCommentOpen = false;
      this.editingComment = null;
      this.toast.success('Commentaire modifié');
    });
  }
  async askDeleteComment(c: CommentDTO) {
    if (!this.ticket()) return;
    const ok = await this.confirm.ask({ title: 'Supprimer le commentaire ?', message: 'Cette action est définitive.', danger: true });
    if (ok) this.api.deleteComment(this.ticket()!.id, c.id).subscribe(() => {
      this.comments.update(arr => arr.filter(x => x.id !== c.id));
      this.toast.success('Commentaire supprimé');
    });
  }

  // Attachments
  onFileChosen(e: Event) {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file || !this.ticket()) return;
    if (file.size > 25 * 1024 * 1024) { this.toast.error('Fichier trop volumineux', 'Max 25MB'); return; }
    this.api.uploadAttachment(this.ticket()!.id, file).subscribe(a => {
      this.attachments.update(arr => [...arr, a]);
      this.toast.success('Pièce jointe ajoutée', file.name);
      input.value = '';
    });
  }
  async askDeleteAttachment(a: AttachmentDTO) {
    if (!this.ticket()) return;
    const ok = await this.confirm.ask({ title: 'Supprimer la pièce jointe ?', message: a.originalFileName, danger: true });
    if (ok) this.api.deleteAttachment(this.ticket()!.id, a.id).subscribe(() => {
      this.attachments.update(arr => arr.filter(x => x.id !== a.id));
      this.toast.success('Pièce jointe supprimée');
    });
  }

  // Relations
  openAddRelation() { this.addRelationOpen = true; this.relTargetId = null; }
  submitAddRelation() {
    if (!this.ticket() || !this.relTargetId || this.relTargetId === this.ticket()!.id) {
      this.toast.error('ID de ticket cible invalide'); return;
    }
    this.api.addTicketRelation({ sourceTicketId: this.ticket()!.id, targetTicketId: this.relTargetId, relationType: this.relType }).subscribe(r => {
      this.relations.update(arr => [...arr, r]);
      this.addRelationOpen = false;
      this.toast.success('Relation ajoutée');
    });
  }
  async askDeleteRelation(r: TicketRelationDTO) {
    const ok = await this.confirm.ask({ title: 'Supprimer la relation ?', message: `Type ${r.relationType}`, danger: true });
    if (ok) {
      const src = r.sourceTicketId;
      const tgt = r.targetTicketId;
      this.api.removeTicketRelation(src, tgt, r.relationType).subscribe(() => {
        this.relations.update(arr => arr.filter(x => x.id !== r.id));
        this.toast.success('Relation supprimée');
      });
    }
  }

  // Workflow
  openAssign() {
    this.assignOpen = true;
    this.assignUser = this.ticket()?.assigneeId ?? 0;
  }
  submitAssign() {
    if (!this.ticket() || !this.assignUser) return;
    this.api.assignTicket(this.ticket()!.id, this.assignUser).subscribe(t => {
      this.ticket.set(t);
      this.assignOpen = false;
      this.toast.success('Ticket affecté');
      this.api.getTicketHistory(t.id).subscribe(h => this.history.set(h));
    });
  }
  startProgress() {
    if (!this.ticket()) return;
    this.api.updateTicketStatus(this.ticket()!.id, 'IN_PROGRESS').subscribe(t => {
      this.ticket.set(t);
      this.afterWorkflow();
      this.toast.success('Ticket en cours de traitement');
    });
  }
  openResolve() {
    this.resolveOpen = true;
    this.resolutionChoice = this.ticket()?.resolution ?? 'FIXED';
    this.resolutionDesc = this.ticket()?.resolutionDescription ?? '';
    this.fixVersionChoice = this.ticket()?.fixVersionId ?? 0;
  }
  submitResolve() {
    if (!this.ticket()) return;
    this.api.resolveTicket(this.ticket()!.id, this.resolutionChoice, this.resolutionDesc).subscribe(t => {
      if (this.fixVersionChoice && this.ticket()) {
        this.api.updateTicket(t.id, { fixVersionId: this.fixVersionChoice }).subscribe(t2 => {
          this.ticket.set(t2); this.afterWorkflow();
        });
      } else {
        this.ticket.set(t); this.afterWorkflow();
      }
      this.resolveOpen = false;
      this.toast.success('Ticket résolu');
    });
  }
  closeTicket() {
    if (!this.ticket()) return;
    this.api.closeTicket(this.ticket()!.id).subscribe(t => {
      this.ticket.set(t); this.afterWorkflow();
      this.toast.success('Ticket clôturé');
    });
  }
  reopenTicket() {
    if (!this.ticket()) return;
    this.api.reopenTicket(this.ticket()!.id).subscribe(t => {
      this.ticket.set(t); this.afterWorkflow();
      this.toast.info('Ticket rouvert');
    });
  }
  private afterWorkflow() {
    if (!this.ticket()) return;
    this.api.getTicketHistory(this.ticket()!.id).subscribe(h => this.history.set(h));
  }

  async askDelete() {
    if (!this.ticket()) return;
    const ok = await this.confirm.ask({ title: 'Supprimer le ticket ?', message: `#${this.ticket()!.id} ${this.ticket()!.title}`, danger: true });
    if (ok) this.api.deleteTicket(this.ticket()!.id).subscribe(() => {
      this.toast.success('Ticket supprimé');
      this.router.navigate(['/tickets']);
    });
  }

  // Utils
  formatDate(iso: string | null) { return iso ? new Date(iso).toLocaleDateString('fr-FR') : '—'; }
  formatDateTime(iso: string | null) {
    return iso ? new Date(iso).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }) : '—';
  }
  formatBytes(size: number | null | undefined) {
    return size == null ? '0' : size.toLocaleString('fr-FR');
  }
  isOverdue(due: string | null): boolean {
    if (!due || this.ticket()?.status === 'CLOSED' || this.ticket()?.status === 'RESOLVED') return false;
    return new Date(due).getTime() < Date.now();
  }
  fullName(u: UserDTO) {
    return [u.firstName, u.lastName].filter(Boolean).join(' ') || u.username;
  }
}

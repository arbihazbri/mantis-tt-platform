import { Component, OnInit, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService, NotificationDTO, ApiPage } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';
import { ToastService } from '../../services/toast.service';
import { SectionCardComponent } from '../../components/section-card.component';
import { BadgeComponent } from '../../components/badge.component';
import { PaginationComponent } from '../../components/pagination.component';
import { EmptyStateComponent } from '../../components/empty-state.component';

type Filter = 'all' | 'unread';

@Component({
  selector: 'app-notifications-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, SectionCardComponent, BadgeComponent, PaginationComponent, EmptyStateComponent],
  template: `
    <div class="space-y-5 max-w-4xl mx-auto">
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 class="text-2xl font-bold text-slate-900">Notifications</h1>
          <p class="text-sm text-slate-500 mt-0.5">Toutes vos notifications. {{ unreadCount }} non lue(s).</p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <div class="inline-flex rounded-lg border border-slate-200 overflow-hidden bg-white">
            <button (click)="filter.set('all')"
                    class="px-4 py-2 text-sm font-medium transition"
                    [class.bg-indigo-600]="filter() === 'all'"
                    [class.text-white]="filter() === 'all'"
                    [class.text-slate-700]="filter() !== 'all'">
              Toutes
            </button>
            <button (click)="filter.set('unread')"
                    class="px-4 py-2 text-sm font-medium transition border-s border-l border-slate-200"
                    [class.bg-indigo-600]="filter() === 'unread'"
                    [class.text-white]="filter() === 'unread'"
                    [class.text-slate-700]="filter() !== 'unread'">Non lues
                         <span class="ml-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold"
                              [class.bg-white/20]="filter() === 'unread'"
                              [class.bg-slate-100 text-slate-600]="filter() !== 'unread'">{{ unreadCount }} 
                         </span>
            </button>
          </div>
          <button (click)="markAllRead()" [disabled]="unreadCount === 0"
                  class="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-white disabled:opacity-40 transition">
            <i class="fa-solid fa-check-double mr-1.5"></i>Tout marquer comme lu
          </button>
        </div>
      </div>

      <app-section-card icon="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" [title]="filter() === 'unread' ? 'Notifications non lues' : 'Toutes les notifications'">
        @if ((page().content?.length || 0) === 0) {
          <app-empty-state title="Aucune notification" description="Détendez-vous, rien à signaler ! 🎉"></app-empty-state>
        }
        <ul class="divide-y divide-slate-100 -mx-5 -mt-5">
          @for (n of page().content || []; track n.id) {
            <li class="p-4 cursor-pointer transition hover:bg-slate-50"
                [class.bg-indigo-50/40]="!n.isRead"
                (click)="openNotification(n)">
              <div class="flex items-start gap-3">
                <div class="relative w-10 h-10 rounded-full flex-shrink-0 flex items-center justify-center text-white text-sm font-bold"
                     [class.bg-indigo-500]="!n.isRead"
                     [class.bg-slate-300]="n.isRead">
                  {{ (n.createdByName || n.title || '?').charAt(0).toUpperCase() }}
                  <span *ngIf="!n.isRead" class="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-white bg-red-500"></span>
                </div>
                <div class="flex-1 min-w-0">
                  <div class="flex items-start justify-between gap-3">
                    <div>
                      <p class="text-sm font-semibold text-slate-900 line-clamp-1">{{ n.title }}</p>
                      @if (n.message) { <p class="text-sm text-slate-600 mt-0.5 line-clamp-2">{{ n.message }}</p> }
                    </div>
                    <span class="text-xs text-slate-400 whitespace-nowrap ml-2">{{ formatTime(n.createdAt) }}</span>
                  </div>
                  <div class="flex flex-wrap items-center gap-2 mt-2">
                    <span class="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[11px] font-semibold uppercase tracking-wide">{{ n.type || 'SYSTEM' }}</span>
                    <span *ngIf="n.ticketId" class="text-xs text-indigo-600 font-medium flex items-center gap-1">
                      <i class="fa-solid fa-ticket text-[10px]"></i>Ticket #{{ n.ticketId }}
                    </span>
                    @if (!n.isRead) {
                      <button (click)="$event.stopPropagation(); markAsRead(n)"
                              class="ml-auto text-xs text-slate-500 hover:text-indigo-600 font-medium">
                        Marquer comme lu
                      </button>
                    }
                  </div>
                </div>
              </div>
            </li>
          }
        </ul>

        <div class="-mx-5 -mb-5 mt-4">
          <app-pagination [page]="page().number" [size]="page().size || 15"
                          [totalElements]="page().totalElements || 0"
                          (pageChange)="onPageChange($event)"></app-pagination>
        </div>
      </app-section-card>
    </div>
  `
})
export class NotificationsPageComponent implements OnInit {
  private api = inject(ApiService);
  private router = inject(Router);
  private toast = inject(ToastService);
  readonly auth = inject(AuthService);

  filter = signal<Filter>('all');
  readonly page = signal<ApiPage<NotificationDTO>>({
    content: [], totalElements: 0, totalPages: 0, size: 15, number: 0, first: true, last: true, empty: true,
  });
  unreadCount = 0;

  ngOnInit(): void {
    this.load(0);
    this.refreshUnread();
  }

  private refreshUnread() {
    this.api.getMyNotificationsUnreadCount().subscribe({
      next: (c: any) => this.unreadCount = typeof c === 'number' ? c : c?.count ?? 0,
    });
  }

  private load(p: number) {
    const obs = this.filter() === 'unread'
      ? this.api.getMyUnreadNotifications(p, 15)
      : this.api.getMyNotifications(p, 15);
    obs.subscribe(pg => this.page.set(pg));
  }

  onPageChange(p: number) { this.load(p); }

  markAllRead() {
    this.api.markAllNotificationsAsRead().subscribe(() => {
      this.unreadCount = 0;
      this.page.update(pg => ({ ...pg, content: (pg.content || []).map(n => ({ ...n, isRead: true })) }));
      this.toast.success('Toutes les notifications marquées comme lues');
    });
  }

  markAsRead(n: NotificationDTO) {
    this.api.markNotificationAsRead(n.id).subscribe(() => {
      this.unreadCount = Math.max(0, this.unreadCount - 1);
      this.page.update(pg => ({ ...pg, content: (pg.content || []).map(x => x.id === n.id ? { ...x, isRead: true } : x) }));
    });
  }

  openNotification(n: NotificationDTO) {
    if (!n.isRead) this.markAsRead(n);
    if (n.ticketId) this.router.navigate(['/tickets', n.ticketId]);
  }

  formatTime(iso?: string) {
    if (!iso) return '';
    const d = new Date(iso).getTime();
    const diff = (Date.now() - d) / 1000;
    if (diff < 60) return 'à l\'instant';
    if (diff < 3600) return Math.floor(diff / 60) + ' min';
    if (diff < 86400) return Math.floor(diff / 3600) + ' h';
    if (diff < 86400 * 7) return Math.floor(diff / 86400) + ' j';
    return new Date(d).toLocaleDateString('fr-FR');
  }
}

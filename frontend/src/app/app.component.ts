import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from './services/auth.service';
import { ApiService, NotificationDTO } from './services/api.service';
import { ToastContainerComponent } from './components/toast-container.component';
import { ConfirmDialogComponent } from './components/confirm-dialog.component';
import { GlobalSpinnerComponent } from './components/global-spinner.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    ToastContainerComponent,
    ConfirmDialogComponent,
    GlobalSpinnerComponent
  ],
  template: `
    <app-global-spinner></app-global-spinner>

    <!-- LOGIN / PUBLIC PAGES -->
    <div *ngIf="!authService.isLoggedIn()">
      <router-outlet></router-outlet>
    </div>

    <!-- AUTHENTICATED APPLICATION -->
    <div *ngIf="authService.isLoggedIn()" class="app-shell min-h-screen text-slate-800">

      <!-- ================= SIDEBAR ================= -->
      <aside
          class="fixed inset-y-0 left-0 z-40 w-64 sidebar-bg border-r border-slate-200/80
               transform transition-transform duration-300 ease-in-out"
          [class.translate-x-0]="sidebarOpen"
          [class.-translate-x-full]="!sidebarOpen">

        <!-- Logo -->
        <div class="h-[76px] flex items-center gap-3 px-5 border-b border-slate-200/70">
          <div class="logo-wrapper">
            <img
                src="/images/mantis_logo.png"
                alt="Mantis TT"
                class="w-10 h-10 object-contain">
          </div>

          <div class="min-w-0">
            <div class="font-bold text-slate-800 leading-tight tracking-tight text-[17px]">
              Mantis TT
            </div>
            <div class="text-[11px] text-slate-500 mt-0.5">
              Tunisie Telecom
            </div>
          </div>
        </div>

        <!-- Navigation -->
        <nav class="p-3 pt-5 space-y-1 text-sm">

          <!-- Dashboard -->
          <a
              routerLink="/dashboard"
              routerLinkActive="nav-active"
              [routerLinkActiveOptions]="{ exact: true }"
              (click)="onMobileNav()"
              class="nav-item">

            <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2"
                 viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round"
                    d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3
                    m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3
                    m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2
                    a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/>
            </svg>

            Dashboard
          </a>

          <!-- Projects -->
          <a
              routerLink="/projects"
              routerLinkActive="nav-active"
              (click)="onMobileNav()"
              class="nav-item">

            <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2"
                 viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round"
                    d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9
                    a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"/>
            </svg>

            Projets
          </a>

          <!-- Tickets -->
          <a
              routerLink="/tickets"
              routerLinkActive="nav-active"
              (click)="onMobileNav()"
              class="nav-item">

            <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2"
                 viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round"
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5
                    a2 2 0 012-2h5.586a1 1 0 01.707.293
                    l5.414 5.414a1 1 0 01.293.707V19
                    a2 2 0 01-2 2z"/>
            </svg>

            Tickets

            <span class="ml-auto nav-badge">
              Tous
            </span>
          </a>

          <!-- ESPACE -->
          <div class="nav-section">
            <p class="nav-section-title">
              Espace
            </p>

            <!-- Profile -->
            <a
                routerLink="/profile"
                routerLinkActive="nav-active"
                (click)="onMobileNav()"
                class="nav-item">

              <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2"
                   viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round"
                      d="M16 7a4 4 0 11-8 0 4 4 0 018 0z
                      M12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/>
              </svg>

              Mon profil
            </a>

            <!-- Notifications -->
            <a
                routerLink="/notifications"
                routerLinkActive="nav-active"
                (click)="onMobileNav()"
                class="nav-item">

              <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2"
                   viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round"
                      d="M15 17h5l-1.405-1.405
                      A2.032 2.032 0 0118 14.158V11
                      a6.002 6.002 0 00-4-5.659V5
                      a2 2 0 10-4 0v.341
                      C7.67 6.165 6 8.388 6 11v3.159
                      c0 .538-.214 1.055-.595 1.436L4 17h5
                      m6 0v1a3 3 0 11-6 0v-1m6 0H9"/>
              </svg>

              Notifications

              @if (unreadCount() > 0) {
                <span class="ml-auto notification-badge">
                  {{ unreadCount() > 99 ? '99+' : unreadCount() }}
                </span>
              }
            </a>
          </div>

          <!-- ADMIN -->
          <div *ngIf="isAdmin" class="nav-section">
            <p class="nav-section-title">
              Administration
            </p>

            <a
                routerLink="/users"
                routerLinkActive="nav-active"
                (click)="onMobileNav()"
                class="nav-item">

              <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2"
                   viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round"
                      d="M12 4.354a4 4 0 110 5.292
                      M15 21H3v-1a6 6 0 0112 0v1
                      zm0 0h6v-1a6 6 0 00-9-5.197
                      M13 7a4 4 0 11-8 0 4 4 0 018 0z"/>
              </svg>

              Utilisateurs
            </a>
          </div>

        </nav>

        <!-- Sidebar footer -->
        <div class="absolute bottom-0 left-0 right-0 p-4">
          <div class="sidebar-footer">
            <div class="w-8 h-8 rounded-lg gradient-bg flex items-center justify-center text-white">
              <i class="fa-solid fa-shield-halved text-xs"></i>
            </div>

            <div class="min-w-0">
              <p class="text-xs font-semibold text-slate-700">
                Mantis TT Platform
              </p>
              <p class="text-[10px] text-slate-400">
                Gestion des incidents
              </p>
            </div>
          </div>
        </div>

      </aside>

      <!-- Mobile Overlay -->
      <div
          *ngIf="sidebarOpen && isMobile"
          class="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px] z-30"
          (click)="sidebarOpen = false">
      </div>


      <!-- ================= MAIN ================= -->
      <div class="lg:pl-64 min-h-screen">

        <!-- TOPBAR -->
        <header class="sticky top-0 z-30 topbar-bg border-b border-slate-200/80">
          <div class="h-[76px] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">

            <!-- Left -->
            <div class="flex items-center gap-3 min-w-0 flex-1">

              <!-- Mobile Menu -->
              <button
                  (click)="sidebarOpen = !sidebarOpen"
                  class="lg:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100 transition">

                <svg class="w-6 h-6"
                     fill="none"
                     stroke="currentColor"
                     stroke-width="2"
                     viewBox="0 0 24 24">

                  <path
                      *ngIf="!sidebarOpen"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      d="M4 6h16M4 12h16M4 18h16"/>

                  <path
                      *ngIf="sidebarOpen"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      d="M6 18L18 6M6 6l12 12"/>
                </svg>
              </button>

              <!-- Search -->
              <div class="hidden sm:block w-full max-w-md">
                <div class="search-box">
                  <span class="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                    <svg class="w-5 h-5"
                         fill="none"
                         stroke="currentColor"
                         stroke-width="2"
                         viewBox="0 0 24 24">
                      <path stroke-linecap="round"
                            stroke-linejoin="round"
                            d="M21 21l-6-6m2-5
                            a7 7 0 11-14 0
                            7 7 0 0114 0z"/>
                    </svg>
                  </span>

                  <input
                      type="search"
                      placeholder="Rechercher tickets, projets..."
                      class="search-input"
                      (keydown.enter)="onGlobalSearch($event)">
                </div>
              </div>
            </div>


            <!-- Right -->
            <div class="flex items-center gap-2 sm:gap-3">

              <!-- New Ticket -->
              <button
                  (click)="createNew()"
                  class="hidden sm:inline-flex items-center gap-2 px-4 py-2.5
                       rounded-xl gradient-bg text-white text-sm font-semibold
                       shadow-lg shadow-indigo-500/20
                       hover:shadow-indigo-500/30 hover:-translate-y-[1px]
                       transition-all duration-200">

                <svg class="w-4 h-4"
                     fill="none"
                     stroke="currentColor"
                     stroke-width="2.5"
                     viewBox="0 0 24 24">
                  <path stroke-linecap="round"
                        stroke-linejoin="round"
                        d="M12 4v16m8-8H4"/>
                </svg>

                Nouveau ticket
              </button>


              <!-- Notifications -->
              <div class="relative">

                <button
                    (click)="toggleNotifications($event)"
                    class="relative p-2.5 rounded-xl text-slate-600
                         hover:bg-slate-100 transition">

                  <svg class="w-5 h-5"
                       fill="none"
                       stroke="currentColor"
                       stroke-width="2"
                       viewBox="0 0 24 24">

                    <path stroke-linecap="round"
                          stroke-linejoin="round"
                          d="M15 17h5l-1.405-1.405
                          A2.032 2.032 0 0118 14.158V11
                          a6.002 6.002 0 00-4-5.659V5
                          a2 2 0 10-4 0v.341
                          C7.67 6.165 6 8.388 6 11v3.159
                          c0 .538-.214 1.055-.595 1.436L4 17h5
                          m6 0v1a3 3 0 11-6 0v-1m6 0H9"/>
                  </svg>

                  @if (unreadCount() > 0) {
                    <span class="absolute top-1.5 right-1.5 w-4 h-4
                                 bg-red-500 text-white text-[9px] font-bold
                                 rounded-full flex items-center justify-center
                                 ring-2 ring-white">

                      {{ unreadCount() > 9 ? '•' : unreadCount() }}
                    </span>
                  }
                </button>


                <!-- Notification Dropdown -->
                <div
                    *ngIf="notificationsOpen"
                    (click)="$event.stopPropagation()"
                    class="absolute right-0 mt-3 w-[380px] max-w-[92vw]
                         bg-white rounded-2xl shadow-2xl shadow-slate-900/10
                         border border-slate-200 overflow-hidden z-50">

                  <div class="flex items-center justify-between px-5 py-4
                              border-b border-slate-100 bg-slate-50/70">

                    <div>
                      <h3 class="font-bold text-slate-900 text-sm">
                        Notifications
                      </h3>

                      <p class="text-[11px] text-slate-400 mt-0.5">
                        Vos dernières activités
                      </p>
                    </div>

                    <button
                        *ngIf="unreadCount() > 0"
                        (click)="markAllRead()"
                        class="text-xs text-indigo-600 hover:text-indigo-500 font-semibold">

                      Tout marquer lu
                    </button>
                  </div>


                  <div class="max-h-[380px] overflow-y-auto">

                    @if (lastNotifications().length === 0) {
                      <div class="py-12 text-center">

                        <div class="mx-auto w-14 h-14 rounded-2xl
                                    bg-slate-100 flex items-center
                                    justify-center text-slate-400 mb-3">

                          <svg class="w-7 h-7"
                               fill="none"
                               stroke="currentColor"
                               stroke-width="1.8"
                               viewBox="0 0 24 24">

                            <path stroke-linecap="round"
                                  stroke-linejoin="round"
                                  d="M15 17h5l-1.405-1.405
                                  A2.032 2.032 0 0118 14.158V11
                                  a6.002 6.002 0 00-4-5.659"/>
                          </svg>
                        </div>

                        <p class="text-sm font-medium text-slate-600">
                          Aucune notification
                        </p>

                        <p class="text-xs text-slate-400 mt-1">
                          Vous êtes à jour !
                        </p>
                      </div>
                    }


                    @for (n of lastNotifications(); track n.id) {
                      <a
                          [routerLink]="n.ticketId ? ['/tickets', n.ticketId] : ['/notifications']"
                          (click)="onNotificationClick(n)"
                          class="block px-5 py-4 hover:bg-slate-50
                               border-b border-slate-100 last:border-0 transition"
                          [ngClass]="{ 'bg-indigo-50/40': !n.isRead }">

                        <div class="flex items-start gap-3">

                          <div
                              class="w-9 h-9 rounded-xl shrink-0 flex items-center
                                   justify-center text-white text-xs font-bold"
                              [class.gradient-bg]="!n.isRead"
                              [class.bg-slate-300]="n.isRead">

                            {{ (n.createdByName || n.title || '?').charAt(0).toUpperCase() }}
                          </div>

                          <div class="flex-1 min-w-0">

                            <p class="text-sm font-semibold text-slate-800 line-clamp-1">
                              {{ n.title }}
                            </p>

                            @if (n.message) {
                              <p class="text-xs text-slate-500 mt-1 line-clamp-2">
                                {{ n.message }}
                              </p>
                            }

                            <p class="text-[11px] text-slate-400 mt-1.5">
                              {{ relativeTime(n.createdAt) }}
                            </p>
                          </div>

                          @if (!n.isRead) {
                            <span class="w-2 h-2 rounded-full bg-indigo-500 mt-2 shrink-0"></span>
                          }
                        </div>
                      </a>
                    }
                  </div>


                  <button
                      type="button"
                      (click)="notificationsOpen = false; router.navigate(['/notifications'])"
                      class="block w-full text-center px-4 py-3
                           text-xs font-bold text-indigo-600
                           hover:bg-indigo-50 border-t border-slate-100 transition">

                    Voir toutes les notifications →
                  </button>
                </div>
              </div>


              <!-- Profile -->
              <div class="relative">

                <button
                    (click)="toggleProfile($event)"
                    class="flex items-center gap-2.5 p-1.5 pr-3
                         rounded-xl hover:bg-slate-100 transition">

                  <div class="w-9 h-9 rounded-xl gradient-bg text-white
                              text-sm font-bold flex items-center justify-center
                              shadow-md shadow-indigo-500/20">

                    {{ initials }}
                  </div>

                  <div class="hidden md:block text-left leading-tight">

                    <div class="text-sm font-semibold text-slate-800
                                line-clamp-1 max-w-[160px]">
                      {{ displayName }}
                    </div>

                    <div class="text-xs text-slate-500 mt-1">

                      @if (isAdmin) {
                        <span class="px-2 py-0.5 bg-indigo-50
                                     text-indigo-600 rounded-md text-[10px]
                                     font-semibold">
                          Admin
                        </span>
                      }

                      {{ roleBadges }}
                    </div>
                  </div>

                  <svg class="w-4 h-4 text-slate-400 hidden md:block"
                       fill="none"
                       stroke="currentColor"
                       stroke-width="2"
                       viewBox="0 0 24 24">

                    <path stroke-linecap="round"
                          stroke-linejoin="round"
                          d="M19 9l-7 7-7-7"/>
                  </svg>
                </button>


                <!-- Profile Dropdown -->
                <div
                    *ngIf="profileOpen"
                    (click)="$event.stopPropagation()"
                    class="absolute right-0 mt-3 w-60 bg-white rounded-2xl
                         shadow-2xl shadow-slate-900/10 border border-slate-200
                         overflow-hidden z-50 py-2">

                  <div class="px-5 py-4 border-b border-slate-100">

                    <p class="text-sm font-bold text-slate-900 truncate">
                      {{ displayName }}
                    </p>

                    <p class="text-xs text-slate-500 truncate mt-1">
                      {{ authService.currentUser()?.email }}
                    </p>
                  </div>


                  <div class="py-2">

                    <a
                        routerLink="/profile"
                        (click)="profileOpen = false"
                        class="profile-menu-item">

                      <svg class="w-4 h-4"
                           fill="none"
                           stroke="currentColor"
                           stroke-width="2"
                           viewBox="0 0 24 24">

                        <path stroke-linecap="round"
                              stroke-linejoin="round"
                              d="M16 7a4 4 0 11-8 0
                              4 4 0 018 0zM12 14a7 7 0 00-7 7h14
                              a7 7 0 00-7-7z"/>
                      </svg>

                      Mon profil
                    </a>


                    <a
                        routerLink="/notifications"
                        (click)="profileOpen = false"
                        class="profile-menu-item">

                      <svg class="w-4 h-4"
                           fill="none"
                           stroke="currentColor"
                           stroke-width="2"
                           viewBox="0 0 24 24">

                        <path stroke-linecap="round"
                              stroke-linejoin="round"
                              d="M15 17h5l-1.405-1.405
                              A2.032 2.032 0 0118 14.158V11"/>
                      </svg>

                      Notifications

                      @if (unreadCount() > 0) {
                        <span class="ml-auto notification-badge">
                          {{ unreadCount() }}
                        </span>
                      }
                    </a>
                  </div>


                  <div class="border-t border-slate-100 mx-3"></div>


                  <button
                      (click)="logout()"
                      class="w-full flex items-center gap-3 px-5 py-3
                           text-sm font-medium text-red-600
                           hover:bg-red-50 transition">

                    <svg class="w-4 h-4"
                         fill="none"
                         stroke="currentColor"
                         stroke-width="2"
                         viewBox="0 0 24 24">

                      <path stroke-linecap="round"
                            stroke-linejoin="round"
                            d="M17 16l4-4m0 0l-4-4m4 4H7
                            m6 4v1a3 3 0 01-3 3H6
                            a3 3 0 01-3-3V7a3 3 0 013-3h4
                            a3 3 0 013 3v1"/>
                    </svg>

                    Déconnexion
                  </button>
                </div>
              </div>
            </div>
          </div>
        </header>


        <!-- MAIN CONTENT -->
        <main class="main-content px-4 sm:px-6 lg:px-8 py-7 sm:py-8">
          <router-outlet></router-outlet>
        </main>

      </div>

      <app-toast-container></app-toast-container>
      <app-confirm-dialog></app-confirm-dialog>

    </div>
  `,

  styles: [`

    /* =====================================================
       GLOBAL APPLICATION BACKGROUND
    ===================================================== */

    .app-shell {
      background:
          radial-gradient(
              circle at 80% 0%,
              rgba(99, 102, 241, 0.07),
              transparent 28%
          ),
          #f4f6fa;
    }

    .main-content {
      min-height: calc(100vh - 76px);
    }


    /* =====================================================
       GRADIENT
    ===================================================== */

    .gradient-bg {
      background: linear-gradient(
          135deg,
          #4f46e5 0%,
          #6366f1 45%,
          #7c3aed 100%
      );
    }


    /* =====================================================
       SIDEBAR
    ===================================================== */

    .sidebar-bg {
      background:
          linear-gradient(
              180deg,
              rgba(255,255,255,0.98) 0%,
              rgba(248,250,252,0.98) 100%
          );
    }

    .logo-wrapper {
      display: flex;
      align-items: center;
      justify-content: center;
    }


    /* =====================================================
       NAVIGATION
    ===================================================== */

    .nav-item {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 0.7rem 0.8rem;
      border-radius: 0.75rem;
      color: #475569;
      font-weight: 500;
      transition: all 0.2s ease;
      position: relative;
    }

    .nav-item:hover {
      background: #f1f5f9;
      color: #334155;
      transform: translateX(2px);
    }

    .nav-active {
      background: linear-gradient(
          90deg,
          rgba(79,70,229,0.12),
          rgba(124,58,237,0.06)
      ) !important;

      color: #4f46e5 !important;
      font-weight: 650;
    }

    .nav-active::before {
      content: '';
      position: absolute;
      left: -12px;
      top: 20%;
      bottom: 20%;
      width: 3px;
      border-radius: 0 4px 4px 0;
      background: linear-gradient(
          180deg,
          #6366f1,
          #7c3aed
      );
    }

    .nav-badge {
      padding: 0.2rem 0.55rem;
      font-size: 10px;
      font-weight: 700;
      border-radius: 999px;
      background: #e2e8f0;
      color: #64748b;
    }

    .notification-badge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 20px;
      height: 20px;
      padding: 0 6px;
      border-radius: 999px;
      background: #ef4444;
      color: white;
      font-size: 10px;
      font-weight: 700;
    }

    .nav-section {
      margin-top: 1.5rem;
      padding-top: 1.25rem;
      border-top: 1px solid #e9edf3;
    }

    .nav-section-title {
      padding: 0 0.75rem 0.65rem;
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.12em;
      color: #94a3b8;
    }


    /* =====================================================
       SIDEBAR FOOTER
    ===================================================== */

    .sidebar-footer {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 0.75rem;
      border-radius: 0.9rem;
      background: rgba(248,250,252,0.8);
      border: 1px solid #e2e8f0;
    }


    /* =====================================================
       TOPBAR
    ===================================================== */

    .topbar-bg {
      background: rgba(255,255,255,0.82);
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
    }


    /* =====================================================
       SEARCH
    ===================================================== */

    .search-box {
      position: relative;
    }

    .search-input {
      width: 100%;
      border-radius: 0.8rem;
      border: 1px solid #e2e8f0;
      background: #f8fafc;
      padding: 0.7rem 1rem 0.7rem 2.6rem;
      font-size: 0.875rem;
      color: #334155;
      outline: none;
      transition: all 0.2s ease;
    }

    .search-input::placeholder {
      color: #94a3b8;
    }

    .search-input:focus {
      background: white;
      border-color: #818cf8;
      box-shadow:
          0 0 0 3px rgba(99,102,241,0.1),
          0 4px 10px rgba(15,23,42,0.04);
    }


    /* =====================================================
       PROFILE MENU
    ===================================================== */

    .profile-menu-item {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 0.7rem 1.25rem;
      font-size: 0.875rem;
      color: #475569;
      transition: all 0.15s ease;
    }

    .profile-menu-item:hover {
      background: #f8fafc;
      color: #4f46e5;
    }


    /* =====================================================
       TEXT CLAMP
    ===================================================== */

    .line-clamp-1 {
      display: -webkit-box;
      -webkit-line-clamp: 1;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    .line-clamp-2 {
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }


    /* =====================================================
       DESKTOP SIDEBAR
    ===================================================== */

    @media (min-width: 1024px) {
      .lg\\:pl-64 {
        padding-left: 16rem;
      }
    }

  `]
})
export class AppComponent implements OnInit {

  authService = inject(AuthService);
  protected router = inject(Router);
  private apiService = inject(ApiService);

  sidebarOpen = true;
  notificationsOpen = false;
  profileOpen = false;

  lastNotifications = signal<NotificationDTO[]>([]);
  unreadCount = signal(0);

  isMobile =
      typeof window !== 'undefined' &&
      window.innerWidth < 1024;


  ngOnInit(): void {

    this.authService.restoreSession();

    if (typeof window !== 'undefined') {

      this.sidebarOpen = window.innerWidth >= 1024;

      window.addEventListener('resize', () => {

        this.isMobile = window.innerWidth < 1024;

        if (!this.isMobile) {
          this.sidebarOpen = true;
        }
      });

      document.addEventListener('click', () => {

        if (this.notificationsOpen) {
          this.notificationsOpen = false;
        }

        if (this.profileOpen) {
          this.profileOpen = false;
        }
      });
    }

    if (this.authService.isLoggedIn()) {
      this.loadNotifications();
    }

    this.authService.loginChanged.subscribe(() => {

      if (this.authService.isLoggedIn()) {
        this.loadNotifications();
      }
    });
  }


  loadNotifications(): void {

    this.apiService.getMyNotifications(0, 8).subscribe(page => {
      this.lastNotifications.set(page.content ?? []);
    });

    this.apiService.getMyNotificationsUnreadCount().subscribe({

      next: c => {
        this.unreadCount.set(
            typeof c === 'number'
                ? c
                : (c as any)?.count ?? 0
        );
      },

      error: () => {
        this.unreadCount.set(0);
      }
    });
  }


  markAllRead(): void {

    this.apiService.markAllNotificationsAsRead().subscribe(() => {

      this.lastNotifications.update(arr =>
          arr.map(n => ({
            ...n,
            isRead: true
          }))
      );

      this.unreadCount.set(0);
    });
  }


  onNotificationClick(n: NotificationDTO): void {

    this.notificationsOpen = false;

    if (!n.isRead) {

      this.apiService.markNotificationAsRead(n.id).subscribe(() => {

        this.unreadCount.update(c =>
            Math.max(0, c - 1)
        );
      });
    }
  }


  toggleNotifications(event: MouseEvent): void {

    event.stopPropagation();

    this.notificationsOpen = !this.notificationsOpen;
    this.profileOpen = false;

    if (
        this.notificationsOpen &&
        this.authService.isLoggedIn()
    ) {
      this.loadNotifications();
    }
  }


  toggleProfile(event: MouseEvent): void {

    event.stopPropagation();

    this.profileOpen = !this.profileOpen;
    this.notificationsOpen = false;
  }


  onMobileNav(): void {

    if (this.isMobile) {
      this.sidebarOpen = false;
    }
  }


  get initials(): string {

    const u = this.authService.currentUser();

    if (!u) return '?';

    const f = (u.firstName || '')
        .trim()
        .charAt(0);

    const l = (u.lastName || '')
        .trim()
        .charAt(0);

    if (f || l) {
      return (f + l).toUpperCase() || '?';
    }

    return (u.username || '?')
        .charAt(0)
        .toUpperCase();
  }


  get displayName(): string {

    const u = this.authService.currentUser();

    if (!u) return '';

    const full =
        [u.firstName, u.lastName]
            .filter(Boolean)
            .join(' ')
            .trim();

    return full || u.username;
  }


  get roleBadges(): string {

    const roles =
        this.authService.currentUser()?.roles ?? [];

    return roles
        .filter(r =>
            r !== 'ADMIN' &&
            r !== 'ROLE_ADMIN'
        )
        .join(', ');
  }


  get isAdmin(): boolean {
    return this.authService.hasRole('ADMIN');
  }


  onGlobalSearch(e: Event): void {

    const value =
        (e.target as HTMLInputElement)
            .value
            .trim();

    if (value) {

      this.router.navigate(
          ['/tickets'],
          {
            queryParams: {
              keyword: value
            }
          }
      );
    }
  }


  createNew(): void {
    this.router.navigate(['/tickets/new']);
  }


  relativeTime(iso?: string): string {

    if (!iso) return '';

    const date = new Date(iso).getTime();
    const diff = (Date.now() - date) / 1000;

    if (diff < 60) {
      return 'à l\'instant';
    }

    if (diff < 3600) {
      return Math.floor(diff / 60) + ' min';
    }

    if (diff < 86400) {
      return Math.floor(diff / 3600) + ' h';
    }

    if (diff < 86400 * 7) {
      return Math.floor(diff / 86400) + ' j';
    }

    return new Date(date)
        .toLocaleDateString('fr-FR');
  }


  logout(): void {

    this.profileOpen = false;

    this.authService.logout();

    this.router.navigate(['/login']);
  }
}
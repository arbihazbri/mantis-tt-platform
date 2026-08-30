import { Routes } from '@angular/router';
import { LoginComponent } from './pages/login/login.component';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { UsersComponent } from './pages/users/users.component';
import { UserEditComponent } from './pages/users/user-edit.component';
import { ProfileComponent } from './pages/profile/profile.component';
import { ProjectsComponent } from './pages/projects/projects.component';
import { ProjectDetailComponent } from './pages/projects/project-detail.component';
import { ProjectEditComponent } from './pages/projects/project-edit.component';
import { TicketsListComponent } from './pages/tickets/tickets.component';
import { TicketDetailComponent } from './pages/tickets/ticket-detail.component';
import { TicketEditComponent } from './pages/tickets/ticket-edit.component';
import { NotificationsPageComponent } from './pages/notifications/notifications-page.component';
import { authGuard } from './guards/auth.guard';

export const routes: Routes = [
  { path: '', redirectTo: '/dashboard', pathMatch: 'full' },
  { path: 'login', component: LoginComponent },

  { path: 'dashboard', component: DashboardComponent, canActivate: [authGuard] },

  { path: 'profile', component: ProfileComponent, canActivate: [authGuard] },
  { path: 'notifications', component: NotificationsPageComponent, canActivate: [authGuard] },

  // Users
  { path: 'users', component: UsersComponent, canActivate: [authGuard], data: { roles: ['ADMIN'] } },
  { path: 'users/new', component: UserEditComponent, canActivate: [authGuard], data: { roles: ['ADMIN'] } },
  { path: 'users/:id/edit', component: UserEditComponent, canActivate: [authGuard], data: { roles: ['ADMIN'] } },

  // Projects
  { path: 'projects', component: ProjectsComponent, canActivate: [authGuard] },
  { path: 'projects/new', component: ProjectEditComponent, canActivate: [authGuard], data: { roles: ['ADMIN', 'PROJECT_MANAGER'] } },
  { path: 'projects/:id', component: ProjectDetailComponent, canActivate: [authGuard] },
  { path: 'projects/:id/edit', component: ProjectEditComponent, canActivate: [authGuard], data: { roles: ['ADMIN', 'PROJECT_MANAGER'] } },

  // Tickets
  { path: 'tickets', component: TicketsListComponent, canActivate: [authGuard] },
  { path: 'tickets/new', component: TicketEditComponent, canActivate: [authGuard] },
  { path: 'tickets/:id', component: TicketDetailComponent, canActivate: [authGuard] },
  { path: 'tickets/:id/edit', component: TicketEditComponent, canActivate: [authGuard] },
  { path: 'projects/:projectId/tickets/new', component: TicketEditComponent, canActivate: [authGuard] },

  { path: '**', redirectTo: '/dashboard' },
];

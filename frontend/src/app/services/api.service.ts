import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams, HttpResponse, HttpHeaders } from '@angular/common/http';
import { environment } from '../../environments/environment';
import {map, Observable} from 'rxjs';

export interface ApiPage<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
  first: boolean;
  last: boolean;
  empty: boolean;
}

/* =========================================================
   INTERFACES DOMAINE PRINCIPALES
========================================================= */

export interface Ticket {
  id: number;
  title: string;
  description: string;
  status: string;
  type: string;
  priority: string;
  severity: string;
  resolution: string | null;
  resolutionDescription: string | null;
  projectId: number;
  projectName: string;
  reporterId: number;
  reporterName: string;
  assigneeId: number | null;
  assigneeName: string | null;
  categoryId: number | null;
  categoryName: string | null;
  targetVersionId: number | null;
  targetVersionName: string | null;
  fixVersionId: number | null;
  fixVersionName: string | null;
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
  resolvedAt: string | null;
  closedAt: string | null;
}

export interface Project {
  id: number;
  name: string;
  identifier: string;
  description: string | null;
  status: string;
  createdBy: { id: number; username: string; fullName?: string } | null;
  createdAt: string;
  updatedAt: string;
  ticketCount?: number;
  openTicketCount?: number;
  memberCount?: number;
}

export interface UserDTO {
  id: number;
  username: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  status: string;
  createdAt: string;
  lastLogin: string | null;
  roles: { id: number; name: string; description: string }[];
}

export interface RoleDTO {
  id: number;
  name: string;
  description?: string;
}

export interface CommentDTO {
  id: number;
  ticketId: number;
  authorId: number;
  authorName: string;
  content: string;
  createdAt: string;
  updatedAt: string;
  isEdited: boolean;
  isInternal: boolean;
}

export interface AttachmentDTO {
  id: number;
  ticketId: number;
  fileName: string;
  originalFileName: string;
  fileSize: number;
  mimeType: string;
  uploaderId: number;
  uploaderName: string;
  uploadedAt: string;
}

export interface TicketHistoryDTO {
  id: number;
  ticketId: number;
  field: string;
  oldValue: string | null;
  newValue: string | null;
  changedById: number;
  changedByName: string;
  changedAt: string;
  description: string;
}

export interface TicketRelationDTO {
  id: number;
  sourceTicketId: number;
  sourceTicketTitle: string;
  targetTicketId: number;
  targetTicketTitle: string;
  relationType: string;
  createdById: number | null;
  createdByName: string | null;
  createdAt: string;
}

export interface CategoryDTO {
  id: number;
  projectId: number;
  name: string;
  description: string | null;
  status: string;
  defaultAssigneeId: number | null;
  defaultAssigneeName: string | null;
  ticketCount?: number;
}

export interface VersionDTO {
  id: number;
  projectId: number;
  projectName: string;
  name: string;
  versionNumber: string;
  description: string | null;
  plannedDate: string | null;
  releaseDate: string | null;
  status: string;
  createdById: number | null;
  createdByName: string | null;
  createdAt: string;
  updatedAt: string;
  ticketCount: number;
  resolvedTicketCount: number;
  remainingTicketCount: number;
  completionPercent: number;
  blockerTicketCount: number;
}

export interface NotificationDTO {
  id: number;
  title: string;
  message: string | null;
  ticketId: number | null;
  commentId: number | null;
  type: string;
  isRead: boolean;
  createdByName: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DashboardStats {
  totalProjects?: number;
  totalTickets: number;
  openTickets: number;
  resolvedTickets?: number;
  closedTickets?: number;
  overdueTickets: number;
  avgResolutionDays: number | null;
  completionRate?: number | null;
  ticketsByStatus: Record<string, number>;
  ticketsByPriority: Record<string, number>;
  ticketsBySeverity: Record<string, number>;
  ticketsByType: Record<string, number>;
  ticketsByAssignee?: Record<string, number>;
  ticketsByCategory?: Record<string, number>;
  dailyTrend?: { date: string; created: number; resolved: number }[];
  recentTickets: Ticket[];
}
export interface ProjectMemberDTO {
  userId: number;
  username: string;
  fullName: string;
  roleId: number;
  roleName: string;
  email: string;
  joinedAt: string;
}

/* =========================================================
   SERVICE PRINCIPAL
========================================================= */

@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);
  private get base(): string { return environment.apiBaseUrl; }

  /* ---------- Dashboard ---------- */
  getGlobalDashboard(): Observable<DashboardStats> {
    return this.http.get<DashboardStats>(`${this.base}/dashboard/global`);
  }
  getProjectDashboard(projectId: number): Observable<DashboardStats> {
    return this.http.get<DashboardStats>(`${this.base}/dashboard/projects/${projectId}`);
  }

  /* ---------- Projects CRUD ---------- */
  getProjects(): Observable<Project[]> {
    return this.http.get<Project[]>(`${this.base}/projects`);
  }
  getProject(id: number): Observable<Project> {
    return this.http.get<Project>(`${this.base}/projects/${id}`);
  }
  createProject(data: Partial<Project> & { createdById?: number }) {
    return this.http.post<Project>(`${this.base}/projects`, data);
  }
  updateProject(id: number, data: Partial<Project>) {
    return this.http.patch<Project>(`${this.base}/projects/${id}`, data);
  }
  deleteProject(id: number) {
    return this.http.delete<void>(`${this.base}/projects/${id}`);
  }
  getProjectMembers(projectId: number): Observable<ProjectMemberDTO[]> {
    return this.http.get<ProjectMemberDTO[]>(`${this.base}/projects/${projectId}/members`);
  }
  addProjectMember(projectId: number, userId: number, roleId: number) {
    return this.http.post<ProjectMemberDTO>(`${this.base}/projects/${projectId}/members`, { userId, roleId });
  }
  removeProjectMember(projectId: number, userId: number) {
    return this.http.delete<void>(`${this.base}/projects/${projectId}/members/${userId}`);
  }

  /* ---------- Tickets CRUD ---------- */
  createTicket(data: any) {
    return this.http.post<Ticket>(`${this.base}/tickets`, data);
  }
  updateTicket(id: number, data: any) {
    return this.http.patch<Ticket>(`${this.base}/tickets/${id}`, data);
  }
  deleteTicket(id: number) {
    return this.http.delete<void>(`${this.base}/tickets/${id}`);
  }
  searchTickets(params: {
    keyword?: string; projectId?: number; status?: string; priority?: string;
    severity?: string; type?: string; reporterId?: number; assigneeId?: number;
    categoryId?: number; targetVersionId?: number; page?: number; size?: number;
    sort?: string;
  } = {}): Observable<ApiPage<Ticket>> {
    let httpParams = new HttpParams();
    Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== '') httpParams = httpParams.set(k, String(v)); });
    return this.http.get<ApiPage<Ticket>>(`${this.base}/tickets/search`, { params: httpParams });
  }
  getTicket(id: number): Observable<Ticket> {
    return this.http.get<Ticket>(`${this.base}/tickets/${id}`);
  }
  getTicketsByProject(projectId: number, page = 0, size = 10): Observable<ApiPage<Ticket>> {
    return this.http.get<ApiPage<Ticket>>(`${this.base}/tickets/project/${projectId}`, {
      params: new HttpParams().set('page', page).set('size', size),
    });
  }
  assignTicket(id: number, assigneeId: number) {
    return this.http.patch<Ticket>(`${this.base}/tickets/${id}/assign?assigneeId=${assigneeId}`, {});
  }
    updateTicketStatus(id: number, status: string, resolution?: string, resolutionDescription?: string) {
        let url = `${this.base}/tickets/${id}/status?status=${encodeURIComponent(status)}`;
        const body: any = {};
        if (resolution) body.resolution = resolution;
        if (resolutionDescription) body.resolutionDescription = resolutionDescription;
        return this.http.patch<Ticket>(url, body);
    }
  closeTicket(id: number, resolution?: string, resolutionDescription?: string) {
    return this.http.patch<Ticket>(`${this.base}/tickets/${id}/close`, { resolution, resolutionDescription });
  }
  reopenTicket(id: number, reason?: string) {
    return this.http.patch<Ticket>(`${this.base}/tickets/${id}/reopen`, { reason });
  }
  resolveTicket(id: number, resolution?: string, resolutionDescription?: string) {
    return this.http.patch<Ticket>(`${this.base}/tickets/${id}/resolve`, { resolution, resolutionDescription });
  }

  /* ---------- Comments ---------- */
  getTicketComments(ticketId: number): Observable<CommentDTO[]> {
    return this.http.get<CommentDTO[]>(`${this.base}/tickets/${ticketId}/comments`);
  }
  addComment(ticketId: number, content: string, isInternal = false) {
    return this.http.post<CommentDTO>(`${this.base}/tickets/${ticketId}/comments`, { content, isInternal });
  }
  updateComment(ticketId: number, commentId: number, content: string) {
    return this.http.patch<CommentDTO>(`${this.base}/tickets/${ticketId}/comments/${commentId}`, { content });
  }
  deleteComment(ticketId: number, commentId: number) {
    return this.http.delete<void>(`${this.base}/tickets/${ticketId}/comments/${commentId}`);
  }

  /* ---------- Attachments ---------- */
  getTicketAttachments(ticketId: number): Observable<AttachmentDTO[]> {
    return this.http.get<AttachmentDTO[]>(`${this.base}/tickets/${ticketId}/attachments`);
  }
  uploadAttachment(ticketId: number, file: File): Observable<AttachmentDTO> {
    const formData = new FormData();
    formData.append('file', file, file.name);
    return this.http.post<AttachmentDTO>(`${this.base}/tickets/${ticketId}/attachments`, formData);
  }
  deleteAttachment(ticketId: number, id: number) {
    return this.http.delete<void>(`${this.base}/tickets/${ticketId}/attachments/${id}`);
  }
  downloadAttachmentUrl(ticketId: number, id: number): string {
    return `${this.base}/tickets/${ticketId}/attachments/${id}/download`;
  }
  downloadAttachment(ticketId: number, id: number, filename: string) {
    this.http.get(`${this.base}/tickets/${ticketId}/attachments/${id}/download`, { responseType: 'blob' })
        .subscribe(blob => {
          const url = window.URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = filename;
          a.click();
          window.URL.revokeObjectURL(url);
        });
  }

  /* ---------- Ticket History ---------- */
  getTicketHistory(ticketId: number): Observable<TicketHistoryDTO[]> {
    return this.http.get<TicketHistoryDTO[]>(`${this.base}/tickets/${ticketId}/history`);
  }

  /* ---------- Ticket Relations ---------- */
  getTicketRelations(ticketId: number): Observable<TicketRelationDTO[]> {
    return this.http.get<TicketRelationDTO[]>(`${this.base}/tickets/${ticketId}/relations`);
  }
  addTicketRelation(req: { sourceTicketId: number; targetTicketId: number; relationType: string }) {
    return this.http.post<TicketRelationDTO>(`${this.base}/tickets/${req.sourceTicketId}/relations`, req);
  }
  removeTicketRelation(sourceId: number, targetId: number, type: string) {
    return this.http.delete<void>(`${this.base}/tickets/${sourceId}/relations?targetId=${targetId}&type=${encodeURIComponent(type)}`);
  }

  /* ---------- Categories ---------- */
  getCategories(projectId: number, activeOnly = true): Observable<CategoryDTO[]> {
    return this.http.get<CategoryDTO[]>(`${this.base}/categories/project/${projectId}`, {
      params: new HttpParams().set('activeOnly', String(activeOnly)),
    });
  }
  createCategory(data: any) {
    return this.http.post<CategoryDTO>(`${this.base}/categories`, data);
  }
  updateCategory(id: number, data: any) {
    return this.http.patch<CategoryDTO>(`${this.base}/categories/${id}`, data);
  }
  deleteCategory(id: number) {
    return this.http.delete<void>(`${this.base}/categories/${id}`);
  }

  /* ---------- Versions ---------- */
  getVersions(projectId: number, activeOnly = false): Observable<VersionDTO[]> {
    return this.http.get<VersionDTO[]>(`${this.base}/versions/project/${projectId}`, {
      params: new HttpParams().set('activeOnly', String(activeOnly)),
    });
  }
  getVersion(id: number): Observable<VersionDTO> {
    return this.http.get<VersionDTO>(`${this.base}/versions/${id}`);
  }
  createVersion(data: any) {
    return this.http.post<VersionDTO>(`${this.base}/versions`, data);
  }
  updateVersion(id: number, data: any) {
    return this.http.patch<VersionDTO>(`${this.base}/versions/${id}`, data);
  }
  deleteVersion(id: number) {
    return this.http.delete<void>(`${this.base}/versions/${id}`);
  }

  /* ---------- Users ---------- */

  getUsers(): Observable<UserDTO[]> {
    return this.http.get<{ content: UserDTO[] }>(`${this.base}/users`)
        .pipe(map(res => res.content));
  }
  getUser(id: number): Observable<UserDTO> {
    return this.http.get<UserDTO>(`${this.base}/users/${id}`);
  }
  getMe(): Observable<UserDTO> {
    return this.http.get<UserDTO>(`${this.base}/users/me`);
  }
  createUser(data: any) {
    return this.http.post<UserDTO>(`${this.base}/users`, data);
  }
  updateUser(id: number, data: any) {
    return this.http.patch<UserDTO>(`${this.base}/users/${id}`, data);
  }
  updateMyProfile(data: any) {
    return this.http.patch<UserDTO>(`${this.base}/users/me`, data);
  }
  changeMyPassword(oldPass: string, newPass: string) {
    return this.http.post<void>(`${this.base}/auth/password-change`, { oldPassword: oldPass, newPassword: newPass });
  }
  activateUser(id: number, active = true) {
    const action = active ? 'activate' : 'deactivate';
    return this.http.patch<UserDTO>(`${this.base}/users/${id}/${action}`, {});
  }
  assignRole(userId: number, roleName: string) {
    return this.http.post<UserDTO>(`${this.base}/users/${userId}/roles/${roleName}`, {});
  }
  removeRole(userId: number, roleName: string) {
    return this.http.delete<UserDTO>(`${this.base}/users/${userId}/roles/${roleName}`);
  }
  getRoles(): Observable<RoleDTO[]> {
    return this.http.get<RoleDTO[]>(`${this.base}/roles`);
  }

  /* ---------- Notifications ---------- */
  getMyNotifications(page = 0, size = 20): Observable<ApiPage<NotificationDTO>> {
    return this.http.get<ApiPage<NotificationDTO>>(`${this.base}/notifications/me`, {
      params: new HttpParams().set('page', page).set('size', size),
    });
  }
  getMyUnreadNotifications(page = 0, size = 20): Observable<ApiPage<NotificationDTO>> {
    return this.http.get<ApiPage<NotificationDTO>>(`${this.base}/notifications/me/unread`, {
      params: new HttpParams().set('page', page).set('size', size),
    });
  }
  getMyNotificationsUnreadCount(): Observable<{ count: number } | number> {
    return this.http.get<{ count: number }>(`${this.base}/notifications/me/unread-count`);
  }
  markNotificationAsRead(id: number) {
    return this.http.patch<void>(`${this.base}/notifications/${id}/read`, {});
  }
  markAllNotificationsAsRead() {
    return this.http.patch<void>(`${this.base}/notifications/me/read-all`, {});
  }
}

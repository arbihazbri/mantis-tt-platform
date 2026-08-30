import { Injectable, signal, inject, EventEmitter } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { tap, catchError, of } from 'rxjs';

export interface RoleDTO {
  id: number;
  name: string;
  description?: string;
}

export interface LoginResponse {
  token: string;
  tokenType: string;
  expiresIn: number;
  userId: number;
  username: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  roles: string[];
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private tokenKey = 'mantis-token';
  private userKey = 'mantis-user';

  token = signal<string | null>(null);
  currentUser = signal<Omit<LoginResponse, 'token'> | null>(null);
  readonly loginChanged = new EventEmitter<boolean>();

  isLoggedIn(): boolean {
    return this.isValidToken(this.token()) && this.currentUser() !== null;
  }

  isAuthenticated(): boolean {
    return this.isLoggedIn();
  }

  user() {
    return this.currentUser();
  }

  hasRole(role: string): boolean {
    const user = this.currentUser();
    if (!user) return false;
    const r = role.toUpperCase();
    return user.roles?.includes(r) || user.roles?.includes('ROLE_' + r);
  }

  hasAnyRole(roles: string[]): boolean {
    return roles.some(r => this.hasRole(r));
  }

  isAdminOrPM(): boolean {
    return this.hasAnyRole(['ADMIN', 'PROJECT_MANAGER']);
  }

  login(username: string, password: string) {
    return this.http.post<LoginResponse>(`${environment.apiBaseUrl}/auth/login`, { username, password })
      .pipe(
        tap(resp => this.saveSession(resp)),
        catchError((err: HttpErrorResponse) => { throw err.error?.message || err.message || 'Échec de connexion'; })
      );
  }

  logout(): void {
    try { this.http.post(`${environment.apiBaseUrl}/auth/logout`, {}).pipe(catchError(() => of(null))).subscribe(); } finally {
      localStorage.removeItem(this.tokenKey);
      localStorage.removeItem(this.userKey);
      this.token.set(null);
      this.currentUser.set(null);
      this.loginChanged.emit(false);
    }
  }

  restoreSession(): void {
    const t = localStorage.getItem(this.tokenKey);
    const u = localStorage.getItem(this.userKey);
    if (t && u && this.isValidToken(t)) {
      try {
        this.token.set(t);
        this.currentUser.set(JSON.parse(u));
        this.loginChanged.emit(true);
      } catch { this.logout(); }
    } else if (t && !this.isValidToken(t)) {
      localStorage.removeItem(this.tokenKey);
      localStorage.removeItem(this.userKey);
    }
  }

  private isValidToken(value: string | null | undefined): value is string {
    return !!value && value !== 'undefined' && value !== 'null';
  }

  private saveSession(resp: LoginResponse): void {
    if (!this.isValidToken(resp.token)) {
      throw new Error('Login response missing JWT token');
    }
    localStorage.setItem(this.tokenKey, resp.token);
    const { token: _t, ...user } = resp;
    localStorage.setItem(this.userKey, JSON.stringify(user));
    this.token.set(resp.token);
    this.currentUser.set(user);
    this.loginChanged.emit(true);
  }
}

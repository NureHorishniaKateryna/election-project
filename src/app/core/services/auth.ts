import { Injectable, computed, signal } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { tap } from 'rxjs/operators';
import { Observable } from 'rxjs';

const API_BASE = 'https://elections-backend-ml-gzfsfzc3g4bgdgg8.westeurope-01.azurewebsites.net';

export interface AuthUser {
  id: number;
  email: string;
  role: string;
  walletAddress?: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
  walletAddress: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private tokenKey = 'auth:token';
  private userSignal = signal<AuthUser | null>(null);

  user = computed(() => this.userSignal());
  isAuthenticated = computed(() => !!this.userSignal());

  constructor(private http: HttpClient) {
    const token = this.getToken();
    if (token) this.fetchMe().subscribe();
  }

  register(payload: RegisterPayload): Observable<any> {
    return this.http
      .post(`${API_BASE}/auth/register`, payload)
      .pipe(tap((res: any) => this.handleAuthResponse(res)));
  }

  login(payload: LoginPayload): Observable<any> {
    return this.http
      .post(`${API_BASE}/auth/login`, payload)
      .pipe(tap((res: any) => this.handleAuthResponse(res)));
  }

  logout() {
    localStorage.removeItem(this.tokenKey);
    this.userSignal.set(null);
  }

  getToken(): string | null {
    return localStorage.getItem(this.tokenKey);
  }

  private handleAuthResponse(res: any) {
    const token = res?.token ?? res?.accessToken ?? res?.jwt;
    if (token) localStorage.setItem(this.tokenKey, token);
    if (res?.user) this.userSignal.set(res.user as AuthUser);
  }

  fetchMe(): Observable<any> {
    const token = this.getToken();
    if (!token) return new Observable(obs => obs.complete());
    const headers = new HttpHeaders({
      Authorization: `Bearer ${token}`,
    });
    return this.http
      .get(`${API_BASE}/auth/me`, { headers })
      .pipe(tap((user: any) => this.userSignal.set(user as AuthUser)));
  }
}

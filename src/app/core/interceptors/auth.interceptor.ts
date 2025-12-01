import { Injectable } from '@angular/core';
import {
  HttpEvent,
  HttpHandler,
  HttpInterceptor,
  HttpRequest,
  HttpErrorResponse
} from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { Router } from '@angular/router';

@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  private readonly tokenKey = 'auth:token';
  private readonly adminKey = 'super-secret-admin-token-123';

  constructor(private router: Router) {}

  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    const token = localStorage.getItem(this.tokenKey);

    const isAuthRequest =
      req.url.includes('/auth/login') ||
      req.url.includes('/auth/register');

    let headers: Record<string, string> = {
      'x-admin-token': this.adminKey
    };

    if (!isAuthRequest && token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const authReq = req.clone({ setHeaders: headers });

    return next.handle(authReq).pipe(
      catchError((err: HttpErrorResponse) => {
        if (err.status === 401) {
          localStorage.removeItem(this.tokenKey);
          this.router.navigate(['/auth/login']);
        }
        return throwError(() => err);
      })
    );
  }
}

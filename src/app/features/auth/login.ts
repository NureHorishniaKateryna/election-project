import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import {AuthService} from '../../core/services/auth';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    FormsModule,
    RouterLink,
    MatToolbarModule,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatIconModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class LoginPage {
  email = '';
  password = '';
  loading = false;
  error = '';

  constructor(private auth: AuthService, private router: Router) {}

  async submit() {
    this.error = '';
    if (!this.email.trim() || !this.password.trim()) {
      this.error = 'Заповни email та пароль.';
      return;
    }
    this.loading = true;

    this.auth.login({ email: this.email.trim(), password: this.password }).subscribe({
      next: (res: any) => {
        this.loading = false;

        // СЕТИМ РОЛЬ В localStorage
        if (res.user?.role) {
          localStorage.setItem('role', res.user.role);
        }

        // Сохраняем токен если надо
        if (res.token) {
          localStorage.setItem('token', res.token);
        }

        // Роутинг по роли
        if (res.user?.role === 'organizer') {
          this.router.navigate(['/admin/elections']);
        } else {
          this.router.navigate(['/elections']);
        }
      },
      error: () => {
        this.loading = false;
        this.error = 'Невірний email або пароль.';
      },
    });
  }

}

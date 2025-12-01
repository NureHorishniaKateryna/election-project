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
  selector: 'app-register',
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
  templateUrl: './register.html',
  styleUrl: './register.css',
})
export class RegisterPage {
  email = '';
  password = '';
  walletAddress = '';
  loading = false;
  error = '';

  constructor(private auth: AuthService, private router: Router) {}

  async submit() {
    this.error = '';
    if (!this.email.trim() || !this.password.trim() || !this.walletAddress.trim()) {
      this.error = 'Заповни всі поля форми.';
      return;
    }
    this.loading = true;
    this.auth
      .register({
        email: this.email.trim(),
        password: this.password,
        walletAddress: this.walletAddress.trim(),
      })
      .subscribe({
        next: () => {
          this.loading = false;
          this.router.navigate(['/elections']);
        },
        error: () => {
          this.loading = false;
          this.error = 'Не вдалося зареєструватися. Спробуй ще раз.';
        },
      });
  }
}

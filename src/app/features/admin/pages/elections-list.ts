import { Component, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiClient } from '../../../core/services/api-client';
import { Time } from '../../../core/services/time';
import { Election } from '../../../core/models/models';

// Material
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatChipsModule } from '@angular/material/chips';
import { MatCardModule } from '@angular/material/card';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

@Component({
  selector: 'app-elections-list',
  standalone: true,
  imports: [
    RouterLink,
    MatToolbarModule,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    MatChipsModule,
    MatCardModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: './elections-list.html',
  styleUrl: './elections-list.css',
})
export class ElectionsList implements OnInit {
  elections = signal<Election[]>([]);
  loading = signal(false);
  error = signal<string | null>(null);

  displayedColumns = ['name', 'status', 'period', 'actions'];

  constructor(private api: ApiClient, private time: Time) {}

  async ngOnInit() {
    await this.load();
  }

  async load() {
    this.loading.set(true);
    this.error.set(null);
    try {
      const data = await this.api.listMyOrganizerElections();
      this.elections.set(data ?? []);
    } catch (e) {
      console.error(e);
      this.error.set('Не вдалося завантажити список виборів. Перевірте права доступу або спробуйте пізніше.');
      this.elections.set([]);
    } finally {
      this.loading.set(false);
    }
  }

  private calcStatus(e: Election): 'Commit' | 'Reveal' | 'Заплановано' | 'Завершено' {
    const now = Math.floor(Date.now() / 1000);
    const start = Number(e.StartTimeUnix);
    const commit = Number(e.CommitDeadlineUnix);
    const reveal = Number(e.RevealDeadlineUnix); // если поле называется RevealDeadlineUnix/RevealDeadlineUnix
    if (e.Finalized) return 'Завершено';
    if (now < start) return 'Заплановано';
    if (now < commit) return 'Commit';
    if (now < reveal) return 'Reveal';
    return 'Завершено';
  }

  statusLabel(e: Election): string {
    switch (this.calcStatus(e)) {
      case 'Commit':
        return 'Період прихованого голосування';
      case 'Reveal':
        return 'Період розкриття голосів';
      case 'Заплановано':
        return 'Заплановано';
      case 'Завершено':
      default:
        return 'Завершено';
    }
  }

  statusColor(e: Election): 'primary' | 'accent' | 'warn' | undefined {
    const s = this.calcStatus(e);
    if (s === 'Commit') return 'warn';
    if (s === 'Reveal') return 'accent';
    if (s === 'Заплановано') return 'primary';
    return undefined;
  }

  period(e: Election) {
    const start = Number(e.StartTimeUnix);
    const end = Number(e.RevealDeadlineUnix ?? e.RevealDeadlineUnix);
    return `${this.time.unixToDate(start)} → ${this.time.unixToDate(end)}`;
  }

  logout() {
    localStorage.clear();
    window.location.href = '/';
  }

}


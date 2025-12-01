import { Component, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ApiClient } from '../../../core/services/api-client';
import { Time } from '../../../core/services/time';
import { Election } from '../../../core/models/models';

import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';

@Component({
  selector: 'app-public-elections',
  standalone: true,
  imports: [
    RouterLink,
    MatToolbarModule,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    MatProgressSpinnerModule,
    MatCardModule,
    MatChipsModule,
  ],
  templateUrl: './public-elections.html',
  styleUrl: './public-elections.css',
})
export class PublicElections implements OnInit {
  elections = signal<Election[]>([]);
  loading = signal(false);
  isOrganizer = signal(false);

  displayedColumns = ['name', 'status', 'period', 'actions'];

  constructor(private api: ApiClient, private time: Time) {}

  async ngOnInit() {
    this.updateRoleFromStorage();
    await this.load();
  }

  updateRoleFromStorage() {
    const role = localStorage.getItem('role');
    this.isOrganizer.set(role === 'organizer');
  }

  async load() {
    this.loading.set(true);
    this.elections.set(await this.api.listMyElections());
    this.loading.set(false);
  }

  private async checkOrganizer() {
    try {
      await this.api.listMyOrganizerElections();
      this.isOrganizer.set(true);
    } catch {
      this.isOrganizer.set(false);
    }
  }

  private calcStatus(e: Election): 'Commit' | 'Reveal' | 'Заплановано' | 'Завершено' {
    const now = Math.floor(Date.now() / 1000);
    const start = Number(e.StartTimeUnix);
    const commit = Number((e as any).CommitDeadLineUnix ?? (e as any).CommitDeadlineUnix);
    const reveal = Number((e as any).RevealDeadLineUnix ?? (e as any).RevealDeadlineUnix);
    if (e.Finalized) return 'Завершено';
    if (now < start) return 'Заплановано';
    if (now < commit) return 'Commit';
    if (now < reveal) return 'Reveal';
    return 'Завершено';
  }

  statusLabel(e: Election): string {
    switch (this.calcStatus(e)) {
      case 'Commit':
        return 'Йде приховане голосування';
      case 'Reveal':
        return 'Йде розкриття голосів';
      case 'Заплановано':
        return 'Ще не почалося';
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
    const end = Number((e as any).RevealDeadLineUnix ?? (e as any).RevealDeadlineUnix);
    return `${this.time.unixToDate(start)} → ${this.time.unixToDate(end)}`;
  }

  statusIsFinished(e: Election): boolean {
    return this.calcStatus(e) === 'Завершено';
  }

  logout() {
    localStorage.clear();
    window.location.href = '/';
  }

  async becomeOrganizer() {
    const ok = confirm(
      'Ви впевнені, що хочете стати організатором? ' +
      'Це відкриє можливість створювати свої вибори.'
    );
    if (!ok) return;

    try {
      await this.api.becomeOrganizer();
      this.isOrganizer.set(true);
      alert('Готово! Ви тепер організатор виборів.');
    } catch (err: any) {
      console.error(err);
      alert('Помилка: ' + (err?.message ?? 'не вдалося виконати запит'));
    }
  }
}

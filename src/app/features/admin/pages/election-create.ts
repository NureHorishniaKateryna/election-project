import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiClient } from '../../../core/services/api-client';

// Material
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatIconModule } from '@angular/material/icon';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatChipsModule } from '@angular/material/chips';
import { MatTooltipModule } from '@angular/material/tooltip';

@Component({
  selector: 'app-election-create',
  standalone: true,
  imports: [
    FormsModule, RouterLink,
    MatToolbarModule, MatButtonModule, MatCardModule,
    MatFormFieldModule, MatInputModule, MatSlideToggleModule,
    MatIconModule, MatDatepickerModule, MatNativeDateModule,
    MatChipsModule, MatTooltipModule
  ],
  templateUrl: './election-create.html',
  styleUrl: './election-create.css',
})
export class ElectionCreate {
  // базові поля
  name = '';
  gatingEnabled = true;

  // кандидати по іменах
  candidateNames: string[] = [];
  candidateInput = '';

  // дата + час окремо
  startDate: Date | null = null;
  startTimeStr = '';          // "HH:mm"
  commitDate: Date | null = null;
  commitTimeStr = '';
  revealDate: Date | null = null;
  revealTimeStr = '';

  submitting = false;
  error = '';

  constructor(private api: ApiClient, private router: Router) {}

  // ==== helpers часу ====
  private toUnix(date: Date | null, timeHHmm: string): number | null {
    if (!date) return null;
    const [hh, mm] = (timeHHmm || '00:00').split(':').map(n => Number(n));
    if (!Number.isFinite(hh) || !Number.isFinite(mm)) return null;
    const d = new Date(date);
    d.setHours(hh ?? 0, mm ?? 0, 0, 0);
    return Math.floor(d.getTime() / 1000);
  }
  startEpoch(): number | null  { return this.toUnix(this.startDate,  this.startTimeStr); }
  commitEpoch(): number | null { return this.toUnix(this.commitDate, this.commitTimeStr); }
  revealEpoch(): number | null { return this.toUnix(this.revealDate, this.revealTimeStr); }

  // ==== кандидати ====
  addCandidateFromInput() {
    const parts = (this.candidateInput || '')
      .split(/[,\n]/)
      .map(s => s.trim())
      .filter(Boolean);

    for (const p of parts) {
      const key = p.toLowerCase();
      const exists = this.candidateNames.some(x => x.toLowerCase() === key);
      if (!exists) this.candidateNames.push(p);
    }
    this.candidateInput = '';
  }
  removeCandidate(name: string) {
    this.candidateNames = this.candidateNames.filter(n => n !== name);
  }
  candidateIds(): number[] {
    // бек приймає лише масив id → 1..N
    return Array.from({ length: this.candidateNames.length }, (_, i) => i + 1);
  }

  // ==== валідації ====
  validTimes(): boolean {
    const s = this.startEpoch()  ?? 0;
    const c = this.commitEpoch() ?? 0;
    const r = this.revealEpoch() ?? 0;
    return s > 0 && c > 0 && r > 0 && s < c && c < r;
  }
  validCandidates(): boolean {
    return this.candidateNames.length > 0;
  }
  canSubmit(): boolean {
    return !!this.name.trim() && this.validTimes() && this.validCandidates();
  }

  // ==== сабміт ====
  async submit() {
    this.error = '';
    if (!this.canSubmit()) {
      this.error = 'Перевірте поля форми.';
      return;
    }
    this.submitting = true;

    const payload = {
      name: this.name.trim(),
      startTime: this.startEpoch()!,
      commitDeadline: this.commitEpoch()!,
      revealDeadline: this.revealEpoch()!,
      candidateIds: this.candidateIds(),
      gatingEnabled: this.gatingEnabled,
    };

    const res = await this.api.createElection(payload as any);
    this.submitting = false;

    if (res.success && res.electionId) {
      // збережемо мапінг id→name локально, щоб інші сторінки могли показувати імена
      const map: Record<number, string> = {};
      this.candidateIds().forEach((id, idx) => map[id] = this.candidateNames[idx]);
      localStorage.setItem(`election:candidateMap:${res.electionId}`, JSON.stringify(map));

      this.router.navigate(['/admin/elections']);
    } else {
      this.error = 'Помилка створення виборів.';
    }
  }

  // автозаповнення відносно "зараз"
  fillWithNowOffsets() {
    const now = new Date();
    const s = new Date(now.getTime() + 60 * 1000);
    const c = new Date(now.getTime() + 6 * 60 * 1000);
    const r = new Date(now.getTime() + 12 * 60 * 1000);

    const toParts = (d: Date) => ({
      date: new Date(d.getFullYear(), d.getMonth(), d.getDate()),
      time: `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`
    });

    const S = toParts(s), C = toParts(c), R = toParts(r);
    this.startDate = S.date;  this.startTimeStr = S.time;
    this.commitDate = C.date; this.commitTimeStr = C.time;
    this.revealDate = R.date; this.revealTimeStr = R.time;
  }

  onCandidateKeyDown(e: KeyboardEvent) {
    const isEnter = e.key === 'Enter';
    const isComma = e.key === ',' || e.code === 'Comma';
    if (isEnter || isComma) {
      e.preventDefault();
      if (isComma && this.candidateInput.endsWith(',')) {
        this.candidateInput = this.candidateInput.slice(0, -1);
      }
      this.addCandidateFromInput();
    }
  }

}

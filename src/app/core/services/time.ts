import { Injectable } from '@angular/core';
import {ElectionStatus, Election, NormalizedElection} from '../models/models';

@Injectable({
  providedIn: 'root',
})
export class Time {
  now(): number {
    return Math.floor(Date.now() / 1000);
  }

  status(e: Election): ElectionStatus {
    const now = this.now();
    if (now < e.StartTime) return 'Заплановано';
    if (now < e.CommitDeadline) return 'Commit';
    if (now < e.RevealDeadline) return 'Reveal';
    return 'Завершено';
  }

  normalizedStatus(e: NormalizedElection): ElectionStatus {
    const now = this.now();
    if (now < e.startTime) return 'Заплановано';
    if (now < e.commitDeadline) return 'Commit';
    if (now < e.revealDeadline) return 'Reveal';
    return 'Завершено';
  }

  unixToDate(ts: number): string {
    const d = new Date(ts * 1000);
    return d.toLocaleString();
  }
}

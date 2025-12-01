import { Component, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';


import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatTableModule } from '@angular/material/table';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatChipsModule } from '@angular/material/chips';
import { MatDividerModule } from '@angular/material/divider';
import {NormalizedElection, ResultRow} from '../../../../core/models/models';
import {ApiClient} from '../../../../core/services/api-client';
import {Time} from '../../../../core/services/time';

@Component({
  selector: 'app-election-results-public',
  standalone: true,
  imports: [
    RouterLink,
    MatToolbarModule,
    MatButtonModule,
    MatIconModule,
    MatCardModule,
    MatTableModule,
    MatProgressSpinnerModule,
    MatChipsModule,
    MatDividerModule,
  ],
  templateUrl: './election-results-public.html',
  styleUrl: './election-results-public.css',
})
export class ElectionResultsPublic implements OnInit {
  e = signal<NormalizedElection | undefined>(undefined);
  results = signal<ResultRow[]>([]);
  loading = signal(false);

  displayedColumns = ['candidate', 'votes'];
  candidateMap: Record<number, string> = {};

  constructor(
    private route: ActivatedRoute,
    private api: ApiClient,
    private time: Time,
  ) {}

  async ngOnInit() {
    const id = this.route.snapshot.paramMap.get('id')!;
    this.loading.set(true);

    const el = await this.api.getElection(id);
    this.e.set(el);

    const rawRes = await this.api.getResults(id);
    // rawRes может быть объектом { "1": 0, "2": 1, ... }
    let rows: ResultRow[] = [];

    if (Array.isArray(rawRes)) {
      rows = rawRes;
    } else if (rawRes && typeof rawRes === 'object') {
      rows = Object.entries(rawRes).map(([candidateId, votes]) => ({
        candidateId: Number(candidateId),
        votes: Number(votes),
      }));
    }

    this.results.set(rows);

    const mapKey = `election:candidateMap:${id}`;
    const raw = localStorage.getItem(mapKey);
    this.candidateMap = raw ? JSON.parse(raw) : {};

    this.loading.set(false);
  }

  period(): string {
    const x = this.e();
    if (!x) return '';
    const start = Number(x.startTime);
    const end = Number(x.revealDeadline);
    return `${this.time.unixToDate(start)} → ${this.time.unixToDate(end)}`;
  }

  candidateLabel(id: number): string {
    return this.candidateMap[id] ?? `Кандидат ${id}`;
  }

  totalVotes(): number {
    const rows = this.results() ?? [];
    return rows.reduce((sum, r) => sum + Number(r.votes || 0), 0);
  }
}


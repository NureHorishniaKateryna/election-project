import { Component, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';

import { ApiClient } from '../../../core/services/api-client';
import { Time } from '../../../core/services/time';
import {Election, ResultRow, AuditLog, NormalizedElection} from '../../../core/models/models';

// Material
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatTabsModule } from '@angular/material/tabs';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatTableModule } from '@angular/material/table';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDividerModule } from '@angular/material/divider';
import { MatTooltipModule } from '@angular/material/tooltip';

@Component({
  selector: 'app-election-details',
  standalone: true,
  imports: [
    FormsModule, RouterLink, DatePipe,
    MatToolbarModule, MatButtonModule, MatIconModule,
    MatCardModule, MatChipsModule, MatTabsModule,
    MatFormFieldModule, MatInputModule, MatTableModule,
    MatProgressSpinnerModule, MatDividerModule, MatTooltipModule
  ],
  templateUrl: './election-details.html',
  styleUrl: './election-details.css',
})
export class ElectionDetails implements OnInit {
  e = signal<NormalizedElection | undefined>(undefined);
  voters = signal<string[]>([]);
  results = signal<ResultRow[]>([]);
  audit = signal<AuditLog[]>([]);
  loading = signal<boolean>(false);

  addressesRaw = '';
  displayedResults = ['candidate', 'votes'];
  displayedAudit = ['time', 'event', 'details', 'tx'];
  displayedVoters = ['address'];
  tabIndex = 0;

  candidateMap: Record<number, string> = {};

  processingGrant = false;
  processingRevoke = false;

  constructor(
    private route: ActivatedRoute,
    private api: ApiClient,
    private time: Time
  ) {}

  async ngOnInit() {
    const id = this.route.snapshot.paramMap.get('id')!;
    this.loading.set(true);

    const election = await this.api.getElection(id);
    this.e.set(election);

    this.voters.set(await this.api.listVoters(id));

    const rawResults = await this.api.getResults(id);
    const rows: ResultRow[] = Object.entries(rawResults || {}).map(
      ([candidateId, votes]) => ({
        candidateId: Number(candidateId),
        votes: Number(votes),
      }),
    );
    this.results.set(rows);

    this.audit.set(await this.api.listAuditLogs(id));

    const raw = localStorage.getItem(`election:candidateMap:${id}`);
    this.candidateMap = raw ? JSON.parse(raw) : {};

    this.loading.set(false);
  }

  status(): string {
    const x = this.e(); if (!x) return '';
    return this.time.normalizedStatus(x);
  }

  startDate(): string {
    const x = this.e(); if (!x) return '';
    return this.time.unixToDate(Number(x.startTime));
  }

  commitDeadline(): string {
    const x = this.e(); if (!x) return '';
    return this.time.unixToDate(Number(x.commitDeadline));
  }

  revealDeadline(): string {
    const x = this.e(); if (!x) return '';
    return this.time.unixToDate(Number(x.revealDeadline));
  }

  candidateLabel(id: number): string {
    return this.candidateMap[id] ? `${this.candidateMap[id]} (id ${id})` : `Кандидат ${id}`;
  }

  async grant() {
    const x = this.e(); if (!x) return;
    const addresses = this.addressesRaw.split(/[, \n\r\t]/).map(s => s.trim()).filter(Boolean);
    if (!addresses.length) return;

    this.processingGrant = true;
    try {
      await this.api.grantVoters(x.id, { addresses });
      this.voters.set(await this.api.listVoters(x.id));
      this.audit.set(await this.api.listAuditLogs(x.id));
      this.addressesRaw = '';
    } finally {
      this.processingGrant = false;
    }
  }

  async revoke() {
    const x = this.e(); if (!x) return;
    const addresses = this.addressesRaw.split(/[, \n\r\t]/).map(s => s.trim()).filter(Boolean);
    if (!addresses.length) return;

    this.processingRevoke = true;
    try {
      await this.api.revokeVoters(x.id, { addresses });
      this.voters.set(await this.api.listVoters(x.id));
      this.audit.set(await this.api.listAuditLogs(x.id));
      this.addressesRaw = '';
    } finally {
      this.processingRevoke = false;
    }
  }
}

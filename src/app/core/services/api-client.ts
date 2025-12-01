import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import {firstValueFrom, map} from 'rxjs';

import {
  Election,
  TxResponse,
  GrantRevokeRequest,
  ResultRow,
  AuditLog, NormalizedElection,
} from '../models/models';

const API_BASE =
  'https://elections-backend-ml-gzfsfzc3g4bgdgg8.westeurope-01.azurewebsites.net';

@Injectable({
  providedIn: 'root',
})
export class ApiClient {
  constructor(private http: HttpClient) {}

  // -------- ВИБОРИ / ADMIN --------

  // GET /admin/elections
  listElections(): Promise<Election[]> {
    return firstValueFrom(
      this.http.get<Election[]>(`${API_BASE}/admin/elections`),
    );
  }

  // GET /elections/{id}
  getElection(id: string): Promise<any> {
    return firstValueFrom(
      this.http.get<any>(`${API_BASE}/elections/${id}`),
    );
  }

  // POST /admin/elections
  createElection(payload: Omit<Election, 'id'>): Promise<TxResponse> {
    return firstValueFrom(
      this.http.post<TxResponse>(`${API_BASE}/organizer/elections`, payload),
    );
  }

  // POST /admin/elections/{id}/voters/grant
  grantVoters(
    electionId: string,
    body: GrantRevokeRequest,
  ): Promise<TxResponse> {
    return firstValueFrom(
      this.http.post<TxResponse>(
        `${API_BASE}/admin/elections/${electionId}/voters/grant`,
        body,
      ),
    );
  }

  // POST /admin/elections/{id}/voters/revoke
  revokeVoters(
    electionId: string,
    body: GrantRevokeRequest,
  ): Promise<TxResponse> {
    return firstValueFrom(
      this.http.post<TxResponse>(
        `${API_BASE}/admin/elections/${electionId}/voters/revoke`,
        body,
      ),
    );
  }

  // окремого GET списку виборців немає -> беремо з повної інформації про вибори
  async listVoters(electionId: string): Promise<string[]> {
    const e = await this.getElection(electionId);
    return (e as any).voters ?? [];
  }

  // POST /admin/elections/{id}/finalize
  finalizeElection(electionId: string): Promise<TxResponse> {
    return firstValueFrom(
      this.http.post<TxResponse>(
        `${API_BASE}/admin/elections/${electionId}/finalize`,
        {},
      ),
    );
  }

  // === НОВОЕ: проверка права голосу + фаза ===
  canVote(electionId: string, walletAddress: string): Promise<{ hasRight: boolean; address: string }> {
    return firstValueFrom(
      this.http.get<{ hasRight: boolean; address: string }>(
        `${API_BASE}/elections/${electionId}/voter/${walletAddress}`
      )
    );
  }

  // === НОВОЕ: подготовка commitHash + salt ===
  prepareCommit(electionId: string, candidateId: number): Promise<{
    electionId: number;
    candidateId: number;
    salt: string;
    commitHash: string;
  }> {
    return firstValueFrom(
      this.http.post<{
        electionId: number;
        candidateId: number;
        salt: string;
        commitHash: string;
      }>(`${API_BASE}/vote/prepare-commit`, {
        electionId: Number(electionId),
        candidateId,
      })
    );
  }

  // === НОВОЕ: данные для reveal (если бек их хранит) ===
  prepareReveal(electionId: string): Promise<{
    electionId: number;
    candidateId: number;
    salt: string;
  }> {
    return firstValueFrom(
      this.http.get<{
        electionId: number;
        candidateId: number;
        salt: string;
      }>(`${API_BASE}/vote/prepare-reveal?electionId=${electionId}`)
    );
  }

  // GET /elections/{id}/tally
  getResults(electionId: string): Promise<ResultRow[]> {
    return firstValueFrom(
      this.http.get<ResultRow[]>(
        `${API_BASE}/elections/${electionId}/tally`,
      ),
    );
  }

  // GET /elections/{id}/tally/{candidateId}
  getCandidateTally(
    electionId: string,
    candidateId: number,
  ): Promise<ResultRow> {
    return firstValueFrom(
      this.http.get<ResultRow>(
        `${API_BASE}/elections/${electionId}/tally/${candidateId}`,
      ),
    );
  }

  // GET /elections/{id}/status
  getElectionStatus(electionId: string): Promise<{ status: string }> {
    return firstValueFrom(
      this.http.get<{ status: string }>(
        `${API_BASE}/elections/${electionId}/status`,
      ),
    );
  }

  // GET /elections/{id}/times
  getElectionTimes(electionId: string): Promise<any> {
    return firstValueFrom(
      this.http.get<any>(`${API_BASE}/elections/${electionId}/times`),
    );
  }

  // GET /elections/{id}/candidates
  getCandidates(electionId: string): Promise<any[]> {
    return firstValueFrom(
      this.http.get<any[]>(`${API_BASE}/elections/${electionId}/candidates`),
    );
  }

  // GET /elections/{id}/hasRight/{address}
  hasRightToVote(
    electionId: string,
    address: string,
  ): Promise<{ hasRight: boolean }> {
    return firstValueFrom(
      this.http.get<{ hasRight: boolean }>(
        `${API_BASE}/elections/${electionId}/hasRight/${address}`,
      ),
    );
  }

  // -------- AUDIT --------

  // GET /audit/election/{id}
  listAuditLogs(electionId: string): Promise<AuditLog[]> {
    return firstValueFrom(
      this.http.get<AuditLog[]>(`${API_BASE}/audit/election/${electionId}`),
    );
  }

  // GET /audit
  listAllAudit(): Promise<AuditLog[]> {
    return firstValueFrom(
      this.http.get<AuditLog[]>(`${API_BASE}/audit`),
    );
  }

  // GET /audit/export
  exportAudit(): Promise<Blob> {
    return firstValueFrom(
      this.http.get(`${API_BASE}/audit/export`, {
        responseType: 'blob',
      }),
    );
  }

  // -------- ML / аномалії --------

  // GET /ml/anomalies[?electionId=...&method=...]
  getAnomalies(params?: { electionId?: number; method?: string }): Promise<any[]> {
    const search = new URLSearchParams();
    if (params?.electionId != null) search.set('electionId', String(params.electionId));
    if (params?.method) search.set('method', params.method);
    const query = search.toString();
    const url = query
      ? `${API_BASE}/ml/anomalies?${query}`
      : `${API_BASE}/ml/anomalies`;

    return firstValueFrom(this.http.get<any[]>(url));
  }

  // -------- ORGANIZER API --------

  // GET /organizer/elections
  listOrganizerElections(): Promise<any[]> {
    return firstValueFrom(
      this.http.get<any[]>(`${API_BASE}/organizer/elections`),
    );
  }

  // GET /organizer/my-elections
  listMyOrganizerElections(): Promise<any[]> {
    return firstValueFrom(
      this.http.get<any[]>(`${API_BASE}/organizer/my-elections`),
    );
  }

  // GET /my-elections
  listMyElections(): Promise<any[]> {
    return firstValueFrom(
      this.http
        .get<{ items: any[] }>(`${API_BASE}/my-elections`)
        .pipe(map(res => res.items ?? [])),
    );
  }

  // POST /organizer/elections/{id}/voters/grant
  organizerGrantVoters(
    electionId: string,
    body: GrantRevokeRequest,
  ): Promise<TxResponse> {
    return firstValueFrom(
      this.http.post<TxResponse>(
        `${API_BASE}/organizer/elections/${electionId}/voters/grant`,
        body,
      ),
    );
  }

  // POST /organizer/elections/{id}/voters/revoke
  organizerRevokeVoters(
    electionId: string,
    body: GrantRevokeRequest,
  ): Promise<TxResponse> {
    return firstValueFrom(
      this.http.post<TxResponse>(
        `${API_BASE}/organizer/elections/${electionId}/voters/revoke`,
        body,
      ),
    );
  }

  /**
   * Запрос на расчёт commitHash на бэкенде.
   * POST /vote/commit-hash
   */
  computeCommitHash(
    electionId: number,
    candidateId: number,
    salt: string,
  ): Promise<string> {
    return firstValueFrom(
      this.http
        .post<{ commitHash: string }>(`${API_BASE}/vote/commit-hash`, {
          electionId,
          candidateId,
          salt,
        })
        .pipe(map((res) => res.commitHash)),
    );
  }

  // POST /auth/become-organizer
  becomeOrganizer(): Promise<void> {
    return firstValueFrom(
      this.http.post<void>(`${API_BASE}/auth/become-organizer`, {})
    );
  }

}

// src/app/core/models/models.ts

export type ElectionStatus = 'Заплановано' | 'Commit' | 'Reveal' | 'Завершено';

export interface Election {
  Id: string;
  Name: string;
  StartTime: number;
  CommitDeadline: number;
  RevealDeadline: number;
  CandidateIds: number[];
  GatingEnabled: boolean;
  Finalized?: boolean;
  ContractAddress?: string;
  TokenAddress?: string;
  TxHashCreate?: string;
  StartTimeUnix?: string;
  CommitDeadlineUnix?: string;
  RevealDeadlineUnix?: string;
}

export interface NormalizedElection {
  id: string;
  name: string;
  startTime: number;
  commitDeadline: number;
  revealDeadline: number;
  candidateIds: number[];
  gatingEnabled: boolean;
  contractAddress?: string;
  tokenAddress?: string;
  finalized?: boolean;
  txHashCreate?: string;
}

export interface TxResponse {
  success: boolean;
  txHash: string;
  electionId?: string;
  contractAddress?: string;
  tokenAddress?: string;
}

export interface GrantRevokeRequest {
  addresses: string[];
}

export interface AuditLog {
  electionId: string;
  eventType:
    | 'ElectionCreated'
    | 'Grant'
    | 'Revoke'
    | 'VoteCommitted'
    | 'VoteRevealed';
  txHash: string;
  details: string;
  timestamp: number;
}

export interface CommitRecord {
  electionId: string;
  voter: string;
  commitHash: string;
  revealed: boolean;
  candidateId?: number;
  salt?: string;
}

export interface ResultRow {
  candidateId: number;
  votes: number;
}

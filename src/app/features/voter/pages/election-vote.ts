import { Component, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';

import { ApiClient } from '../../../core/services/api-client';
import { Wallet } from '../../../core/services/wallet';
import { Time } from '../../../core/services/time';
import { NormalizedElection, ResultRow } from '../../../core/models/models';
import { Web3Service } from '../../../core/services/web3.service';

import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDividerModule } from '@angular/material/divider';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import {hexlify, randomBytes, solidityPackedKeccak256} from 'ethers';

@Component({
  selector: 'app-election-vote',
  standalone: true,
  imports: [
    FormsModule,
    RouterLink,
    MatToolbarModule,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatChipsModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatDividerModule,
    MatSelectModule,
    MatTooltipModule,
  ],
  templateUrl: './election-vote.html',
  styleUrl: './election-vote.css',
})
export class ElectionVote implements OnInit {
  e = signal<NormalizedElection | undefined>(undefined);
  loading = signal<boolean>(false);

  candidateId = 0;
  salt = '';
  msg = signal<string>('');

  results = signal<ResultRow[]>([]);
  candidateMap: Record<number, string> = {};

  lastCommitHash = '';
  committing = false;
  revealing = false;
  connecting = false;

  constructor(
    private route: ActivatedRoute,
    private api: ApiClient,
    public wallet: Wallet,
    private time: Time,
    private web3: Web3Service,
  ) {}

  async ngOnInit() {
    this.wallet.load();
    const id = this.route.snapshot.paramMap.get('id')!;
    this.loading.set(true);

    try {
      // параллельно тянем выборы и список кандидатов
      const [el, candidates] = await Promise.all([
        this.api.getElection(id),
        this.api.getCandidates(id).catch(() => []),
      ]);

      this.e.set(el);

      // собираем мапу id -> имя кандидата из ответа бекенда
      const map: Record<number, string> = {};
      const ids: number[] = [];

      if (Array.isArray(candidates)) {
        for (const c of candidates) {
          const cidRaw =
            (c as any).id ??
            (c as any).candidateId ??
            (c as any).index;

          const cid = Number(cidRaw);
          if (!Number.isFinite(cid)) continue;

          ids.push(cid);

          const name =
            (c as any).name ??
            (c as any).label ??
            (c as any).title ??
            '';

          if (name) {
            map[cid] = name;
          }
        }
      }

      this.candidateMap = map;

      // если в election нет candidateIds – подставим из /candidates
      const current = this.e();
      if (current && (!current.candidateIds || !current.candidateIds.length) && ids.length) {
        this.e.set({ ...current, candidateIds: ids } as any);
      }

      if (el.finalized) {
        // результаты здесь особо не используешь, но пусть будут
        this.results.set(await this.api.getResults(id));
      } else {
        this.prefillVoteFromStorage(el.id);
      }
    } finally {
      this.loading.set(false);
    }
  }


  async connectWalletFromPage() {
    this.msg.set('');
    this.connecting = true;
    try {
      const addr = await this.web3.connectWallet();
      this.wallet.connect(addr);
      this.msg.set(`Підключено гаманець: ${addr}`);

      const el = this.e();
      if (el) {
        this.prefillVoteFromStorage(el.id);
      }
    } catch (e: any) {
      console.error(e);
      this.msg.set('Підключення MetaMask скасовано або сталася помилка.');
    } finally {
      this.connecting = false;
    }
  }

  private prefillVoteFromStorage(electionId: number | string) {
    if (!this.wallet.isConnected()) return;

    const addr = this.wallet.getAddress();
    const key = `vote:${electionId}:${addr}`;
    const saved = localStorage.getItem(key);
    if (!saved) return;

    try {
      const d = JSON.parse(saved);
      this.candidateId = d.candidateId ?? 0;
      this.salt = d.salt ?? '';
    } catch {
      console.warn('Broken saved vote in localStorage, ignoring');
      localStorage.removeItem(key);
    }
  }

  isFinalized(): boolean {
    return !!this.e()?.finalized;
  }

  period(): string {
    const x = this.e();
    if (!x) return '';
    const start = Number(x.startTime);
    const end = Number(x.revealDeadline);
    return `${this.time.unixToDate(start)} → ${this.time.unixToDate(end)}`;
  }

  private async ensureWalletConnected() {
    if (!this.wallet.isConnected()) {
      const addr = await this.web3.connectWallet();
      this.wallet.connect(addr);
    }
  }

  candidateLabel(id: number): string {
    return this.candidateMap[id] ?? `Кандидат ${id}`;
  }

  async sendCommit() {
    const x = this.e();
    if (!x || this.isFinalized()) return;

    await this.ensureWalletConnected();

    if (!this.candidateId) {
      this.msg.set('Оберіть кандидата перед commit.');
      return;
    }

    this.msg.set('');
    this.committing = true;

    try {
      console.log('X', x);
      const can = await this.api.canVote(x.id, this.wallet.getAddress());
      console.log('CAN', can);
      if (!can.hasRight) {
        this.msg.set('Зараз не commit-фаза або немає права голосу.');
        return;
      }

      const { salt, commitHash } = this.buildCommit(this.candidateId);

      this.salt = salt;
      this.lastCommitHash = commitHash;
console.log('SALT', salt);
console.log('COMMIT HASH', commitHash);
      const txHash = await this.web3.commitVote(Number(x.id), commitHash);

      const addr = this.wallet.getAddress();
      localStorage.setItem(
        `vote:${x.id}:${addr}`,
        JSON.stringify({
          candidateId: this.candidateId,
          salt: this.salt,
        }),
      );

      this.msg.set(`✅ Commit відправлено. Tx: ${txHash}`);
    } catch (e: any) {
      console.error(e);
      if (e?.code === 4001 || e?.name === 'AbortError') {
        this.msg.set('Операцію скасовано в MetaMask.');
      } else {
        this.msg.set('⚠️ Помилка commit. Перевірте гаманець та фазу голосування.');
      }
    } finally {
      this.committing = false;
    }
  }


  async sendReveal() {
    const x = this.e();
    if (!x || this.isFinalized()) return;

    await this.ensureWalletConnected();
    this.msg.set('');
    this.revealing = true;

    try {
      const addr = this.wallet.getAddress();
      const key = `vote:${x.id}:${addr}`;

      let candidateId = this.candidateId;
      let salt = this.salt;




      if (!candidateId || !salt) {
        this.msg.set('Немає даних для reveal. Вкажіть кандидата і salt або виконайте commit ще раз.');
        return;
      }

      const can = await this.api.canVote(x.id, this.wallet.getAddress());
      if (!can.hasRight) {
        this.msg.set('Зараз не reveal-фаза або немає права голосу.');
        return;
      }

     console.log('X', x.id);
     console.log('cand ID', candidateId);
     console.log('salt', salt);
      const txHash = await this.web3.revealVote(Number(x.id), candidateId, salt);

      this.msg.set(`✅ Голос розкрито. Tx: ${txHash}`);

      if (this.isFinalized()) {
        this.results.set(await this.api.getResults(x.id));
      }
    } catch (e) {
      console.error(e);
      this.msg.set('⚠️ Помилка reveal. Перевірте дані та гаманець.');
    } finally {
      this.revealing = false;
    }
  }



  private buildCommit(candidateId: number) {
    const salt = hexlify(randomBytes(32));              // bytes32 в hex-строке
    const commitHash = solidityPackedKeccak256(
      ['uint256', 'bytes32'],
      [candidateId, salt]
    );

    console.log('front commitHash', commitHash, 'salt', salt);
    return { salt, commitHash };
  }



  protected readonly Object = Object;
}

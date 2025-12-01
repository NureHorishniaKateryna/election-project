import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class Hash {
  hash(s: string): string {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    const x = h.toString(16).padStart(8, '0');
    return '0x' + x.repeat(8).slice(0, 64);
  }

  commit(candidateId: number, salt: string): string {
    return this.hash(String(candidateId) + ':' + salt);
  }
}

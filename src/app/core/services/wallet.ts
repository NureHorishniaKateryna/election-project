import { Injectable, signal } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class Wallet {
  address = signal<string>('');

  load(): void {
    const v = localStorage.getItem('wallet');
    if (v) this.address.set(v);
  }

  connect(addr: string): void {
    localStorage.setItem('wallet', addr);
    this.address.set(addr);
  }

  disconnect(): void {
    localStorage.removeItem('wallet');
    this.address.set('');
  }

  isConnected(): boolean {
    return !!this.address();
  }

  getAddress(): string {
    return this.address();
  }

  logout() {
    localStorage.clear();
    window.location.reload();
  }

}

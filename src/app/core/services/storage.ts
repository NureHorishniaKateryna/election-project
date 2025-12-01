import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class Storage {
  get<T>(key: string, def: T): T {
    const v = localStorage.getItem(key);
    if (!v) return def;
    try { return JSON.parse(v) as T; } catch { return def; }
  }

  set<T>(key: string, value: T): void {
    localStorage.setItem(key, JSON.stringify(value));
  }

  remove(key: string): void {
    localStorage.removeItem(key);
  }

  uid(prefix = ''): string {
    return (prefix ? prefix + '_' : '') + Math.random().toString(36).slice(2) + Date.now().toString(36);
  }
}

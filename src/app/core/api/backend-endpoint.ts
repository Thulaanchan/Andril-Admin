import { Injectable } from '@angular/core';
import { AdminBrowserConfig, parseAdminBrowserConfig } from '../services/auth/admin-browser-config';

export function parseBackendOrigin(value: unknown): string | null {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return null;
  const fields = value as Record<string, unknown>;
  if (Object.keys(fields).length !== 1 || typeof fields['apiBaseUrl'] !== 'string') return null;
  const raw = fields['apiBaseUrl'];
  if (raw.trim() !== raw) return null;
  try {
    const uri = new URL(raw);
    if (
      uri.protocol !== 'https:' ||
      !uri.hostname ||
      uri.username ||
      uri.password ||
      uri.pathname !== '/' ||
      uri.search ||
      uri.hash
    ) return null;
    return uri.origin;
  } catch {
    return null;
  }
}

@Injectable({ providedIn: 'root' })
export class BackendEndpoint {
  private origin: string | null = null;
  private reachable = false;
  private browserConfig: AdminBrowserConfig | null = null;

  get apiBaseUrl(): string | null { return this.origin; }
  get healthVerified(): boolean { return this.reachable; }
  get adminBrowserConfig(): AdminBrowserConfig | null { return this.browserConfig; }

  async load(): Promise<void> {
    this.origin = null;
    this.reachable = false;
    this.browserConfig = null;
    try {
      const response = await fetch('/backend-config.json', {
        credentials: 'omit',
        redirect: 'error',
        cache: 'no-store',
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) return;
      const raw: unknown = await response.json();
      if (raw && typeof raw === 'object' && !Array.isArray(raw) && Object.hasOwn(raw, 'adminAuth')) {
        const { apiBaseUrl, adminAuth, ...extra } = raw as Record<string, unknown>;
        if (Object.keys(extra).length) return;
        this.origin = parseBackendOrigin({ apiBaseUrl });
        if (this.origin) this.browserConfig = parseAdminBrowserConfig(adminAuth);
      } else {
        this.origin = parseBackendOrigin(raw);
      }
      if (this.origin !== null) this.reachable = await this.checkHealth();
    } catch {
      // Missing or invalid deployment configuration keeps Admin unavailable.
    }
  }

  async checkHealth(): Promise<boolean> {
    if (this.origin === null) return false;
    try {
      const response = await fetch(`${this.origin}/health`, {
        credentials: 'omit',
        redirect: 'error',
        cache: 'no-store',
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) return false;
      const body: unknown = await response.json();
      return body !== null && typeof body === 'object' &&
        (body as Record<string, unknown>)['status'] === 'ok';
    } catch {
      return false;
    }
  }
}

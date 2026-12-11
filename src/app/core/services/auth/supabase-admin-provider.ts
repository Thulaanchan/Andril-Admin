import { inject, Injectable, InjectionToken } from '@angular/core';
import type { AuthClient } from '@supabase/supabase-js';
import { AdminAuthApi } from '../../api/adapters/admin-auth-api';
import { BackendEndpoint } from '../../api/backend-endpoint';
import { AuthResult, Credentials, SessionResult, VerifiedSession, VerificationFactor } from '../../models/auth/auth-state';
import { PermissionGrant } from '../../models/permissions/permission';
import { AdminBrowserConfig } from './admin-browser-config';
import { AdminRead, adminReads } from './admin-reads';
import { AdminReadResult } from '../../api/adapters/admin-read-result';
import { AuthProvider } from './auth-provider';

type Identity = { subject: string; sessionId: string; expiresAt: number; token: string };
type Client = Pick<InstanceType<typeof AuthClient>, 'signInWithPassword' | 'getUser' | 'signOut' | 'dispose' | 'mfa'>;
type Attempt = {
  controller: AbortController;
  client: Client;
  identity?: Identity;
  factors: VerificationFactor[];
  selected?: string;
  challenge?: { id: string; expiresAt: number };
  enrollmentSecret?: string;
  verified: boolean;
  revision?: number;
};

const denied = { kind: 'denied' } as const;
const unavailable = { kind: 'unavailable' } as const;
const needsSession = { kind: 'session-check-required' } as const;
const uuid = /^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i;

async function sdkClient(config: AdminBrowserConfig, signal: AbortSignal): Promise<Client> {
  const { AuthClient } = await import('@supabase/supabase-js');
  signal.throwIfAborted();
  return new AuthClient({
    url: config.projectUrl + '/auth/v1',
    headers: { apikey: config.publishableKey, Authorization: 'Bearer ' + config.publishableKey },
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
    fetch: (input, init) => {
      const url = new URL(input instanceof Request ? input.url : String(input));
      if (url.origin !== config.projectUrl || !url.pathname.startsWith('/auth/v1/'))
        return Promise.reject(new Error('Unexpected authentication origin'));
      const signals = [signal, AbortSignal.timeout(8000)];
      if (init?.signal) signals.push(init.signal);
      return fetch(input, {
        ...init,
        credentials: 'omit',
        redirect: 'error',
        cache: 'no-store',
        signal: AbortSignal.any(signals),
      });
    },
  });
}

export const ADMIN_AUTH_SDK = new InjectionToken<typeof sdkClient>('Admin Supabase SDK', {
  providedIn: 'root',
  factory: () => sdkClient,
});

// Supabase supplies the bearer. Claims are used for correlation and local expiry only.
function correlate(token: string, subject: string): Identity | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3 || !uuid.test(subject)) return null;
    const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
    const expiresAt = payload.exp * 1000;
    if (payload.sub !== subject || typeof payload.session_id !== 'string' ||
        !uuid.test(payload.session_id) || typeof payload.exp !== 'number' ||
        !Number.isSafeInteger(expiresAt) || expiresAt <= Date.now()) return null;
    return { subject, sessionId: payload.session_id.toLowerCase(), expiresAt, token };
  } catch {
    return null;
  }
}

@Injectable({ providedIn: 'root' })
export class SupabaseAdminProvider implements AuthProvider {
  private readonly endpoint = inject(BackendEndpoint);
  private readonly api = inject(AdminAuthApi);
  private readonly makeClient = inject(ADMIN_AUTH_SDK);
  private pendingClient?: AbortController;
  private active?: Attempt;

  get available(): boolean {
    return !!this.config;
  }

  private get config(): AdminBrowserConfig | null {
    return this.endpoint.apiBaseUrl && this.endpoint.healthVerified ? this.endpoint.adminBrowserConfig : null;
  }

  get landingPath(): string | undefined {
    return this.config?.landingPath;
  }

  routePermission(path: string): PermissionGrant | undefined {
    return this.config?.routePermissions[path];
  }

  readEnabled(read: AdminRead): boolean {
    const config = this.config;
    const { route, permission } = adminReads[read];
    const grant = config?.routePermissions[route];
    return config?.readReviews?.includes(read) === true &&
      grant?.permission === permission && grant.module === undefined;
  }

  async readReview(read: AdminRead, session: VerifiedSession, signal: AbortSignal): Promise<AdminReadResult> {
    const attempt = this.active;
    const identity = attempt?.identity;
    const { permission } = adminReads[read];
    const authorized = () => this.readEnabled(read) && session.grants.some(
      (grant) => grant.permission === permission && grant.module === undefined,
    );
    if (!authorized()) return { kind: 'forbidden' };
    if (!attempt?.verified || !identity || identity.subject.toLowerCase() !== session.subject ||
        identity.sessionId !== session.sessionId || Math.min(identity.expiresAt, session.expiresAt) <= Date.now())
      return { kind: 'unauthorized' };

    const stillCurrent = () => !signal.aborted && authorized() && this.active === attempt &&
      attempt.identity === identity && Math.min(identity.expiresAt, session.expiresAt) > Date.now();
    if (!stillCurrent()) return { kind: 'unauthorized' };
    const before = await this.api.currentSession(identity.token, identity.sessionId);
    if (!stillCurrent() || before.kind === 'denied') return { kind: 'unauthorized' };
    if (before.kind !== 'verified') return unavailable;

    const result = await this.api.read(identity.token, read, AbortSignal.any([signal, attempt.controller.signal]));
    if (!stillCurrent()) return { kind: 'unauthorized' };
    if (result.kind !== 'ready' && result.kind !== 'empty') return result;

    const grant = await this.api.permission(identity.token, permission);
    if (!stillCurrent()) return { kind: 'unauthorized' };
    const after = await this.api.currentSession(identity.token, identity.sessionId);
    if (!stillCurrent() || after.kind === 'denied') return { kind: 'unauthorized' };
    if (after.kind !== 'verified') return unavailable;
    if (before.value.revision !== after.value.revision) return { kind: 'unauthorized' };
    if (grant.kind === 'unavailable') return unavailable;
    return grant.kind === 'verified' && grant.value ? result : { kind: 'forbidden' };
  }

  clear(): void {
    this.cancelClientLoad();
    const attempt = this.active;
    this.active = undefined;
    if (!attempt) return;
    attempt.controller.abort();
    void attempt.client.dispose().catch(() => {});
  }

  private cancelClientLoad(): void {
    const pending = this.pendingClient;
    this.pendingClient = undefined;
    pending?.abort();
  }

  async signIn(credentials: Credentials): Promise<AuthResult> {
    this.clear();
    const config = this.config;
    if (!config) return unavailable;
    const controller = new AbortController();
    this.pendingClient = controller;
    let client: Client;
    try {
      client = await this.makeClient(config, controller.signal);
    } catch {
      const cancelled = controller.signal.aborted;
      controller.abort();
      return cancelled ? denied : unavailable;
    } finally {
      if (this.pendingClient === controller) this.pendingClient = undefined;
    }
    if (controller.signal.aborted || this.config !== config) {
      controller.abort();
      void client.dispose().catch(() => {});
      return denied;
    }
    const attempt: Attempt = {
      controller, client, factors: [], verified: false,
    };
    this.active = attempt;
    const result = await attempt.client.signInWithPassword(credentials);
    if (this.active !== attempt) return denied;
    if (result.error) {
      return result.error.code === 'invalid_credentials' || result.error.code === 'email_not_confirmed'
        ? denied : unavailable;
    }
    const session = result.data.session;
    const identity = session && correlate(session.access_token, session.user.id);
    if (!identity) return denied;
    const synchronized = await this.api.synchronizeSession(identity.token);
    if (this.active !== attempt) return denied;
    if (synchronized.kind !== 'verified') return synchronized;
    const standing = await this.api.currentSession(identity.token, identity.sessionId);
    if (this.active !== attempt) return denied;
    if (standing.kind !== 'verified') return standing;
    attempt.identity = identity;
    attempt.revision = standing.value.revision;

    const factors = await attempt.client.mfa.listFactors();
    if (this.active !== attempt) return denied;
    if (factors.error) return unavailable;
    attempt.factors = factors.data.totp
      .filter((factor) => factor.status === 'verified' && uuid.test(factor.id))
      .map((factor, index) => ({ id: factor.id, label: 'Authenticator ' + (index + 1) }));
    if (!attempt.factors.length) {
      if (config.enrollment !== 'allow-totp-enrollment') return denied;
      const enrolled = await attempt.client.mfa.enroll({ factorType: 'totp' });
      if (this.active !== attempt) return denied;
      if (enrolled.error) return unavailable;
      if (!uuid.test(enrolled.data.id) || !/^[A-Z2-7]{16,128}$/i.test(enrolled.data.totp.secret))
        return unavailable;
      attempt.enrollmentSecret = enrolled.data.totp.secret;
      attempt.factors = [{ id: enrolled.data.id, label: 'New authenticator' }];
    }
    return this.beginChallenge(attempt, attempt.factors[0].id);
  }

  private challengeView(attempt: Attempt, invalidCode = false): AuthResult {
    const current = attempt.challenge!;
    return {
      kind: 'challenge',
      challenge: {
        label: 'Authenticator app', destination: 'Current Supabase account',
        length: 6, alphabet: 'numeric',
        expiresAt: current.expiresAt, resendAt: current.expiresAt,
        factors: attempt.factors,
        factorId: attempt.selected,
        enrollmentSecret: attempt.enrollmentSecret,
        invalidCode,
      },
    };
  }

  private async beginChallenge(attempt: Attempt, factorId: string): Promise<AuthResult> {
    const result = await attempt.client.mfa.challenge({ factorId });
    if (this.active !== attempt) return denied;
    if (result.error) return unavailable;
    const expiresAt = Math.min(result.data.expires_at * 1000, attempt.identity!.expiresAt);
    if (result.data.type !== 'totp' || !uuid.test(result.data.id) ||
        !Number.isSafeInteger(expiresAt) || expiresAt <= Date.now()) return denied;
    attempt.selected = factorId;
    attempt.challenge = { id: result.data.id, expiresAt };
    return this.challengeView(attempt);
  }

  selectFactor(factorId: string): Promise<AuthResult> {
    const attempt = this.active;
    if (!attempt?.challenge || !attempt.factors.some((factor) => factor.id === factorId))
      return Promise.resolve(denied);
    return this.beginChallenge(attempt, factorId);
  }

  async verify(code: string): Promise<AuthResult> {
    const attempt = this.active;
    if (!attempt?.challenge || !attempt.identity || !attempt.selected ||
        attempt.challenge.expiresAt <= Date.now() || !/^\d{6}$/.test(code)) return denied;
    const result = await attempt.client.mfa.verify({
      factorId: attempt.selected, challengeId: attempt.challenge.id, code,
    });
    if (this.active !== attempt || attempt.challenge.expiresAt <= Date.now()) return denied;
    if (result.error) {
      return result.error.status === 400 || result.error.status === 422
        ? this.challengeView(attempt, true) : unavailable;
    }
    const verified = correlate(result.data.access_token, result.data.user.id);
    if (!verified || verified.subject !== attempt.identity.subject ||
        verified.sessionId !== attempt.identity.sessionId) return denied;
    attempt.identity = verified;
    attempt.verified = true;
    attempt.challenge = undefined;
    attempt.enrollmentSecret = undefined;
    return needsSession;
  }

  async resend(): Promise<AuthResult> {
    // TOTP codes are generated by the authenticator. The provider sends no message.
    return denied;
  }

  async readSession(): Promise<SessionResult> {
    const attempt = this.active;
    const identity = attempt?.identity;
    const config = this.config;
    if (!attempt?.verified || !identity || !config || identity.expiresAt <= Date.now()) return denied;
    const { token, subject, sessionId } = identity;
    const user = await attempt.client.getUser(token);
    if (this.active !== attempt) return denied;
    if (user.error) return user.error.status === 401 || user.error.status === 403 ? denied : unavailable;
    if (user.data.user?.id !== subject) return denied;
    const standing = await this.api.currentSession(token, sessionId);
    if (this.active !== attempt) return denied;
    if (standing.kind !== 'verified') return standing;

    const unique = new Map<string, PermissionGrant>();
    for (const grant of Object.values(config.routePermissions))
      unique.set(grant.permission + '/' + (grant.module ?? ''), grant);
    const grants: PermissionGrant[] = [];
    for (const grant of unique.values()) {
      const result = await this.api.permission(token, grant.permission, grant.module);
      if (this.active !== attempt || identity.expiresAt <= Date.now()) return denied;
      if (result.kind !== 'verified') return result;
      if (result.value) grants.push(grant);
    }
    const latest = await this.api.currentSession(token, sessionId);
    if (this.active !== attempt) return denied;
    if (latest.kind !== 'verified') return latest;
    const landing = config.routePermissions[config.landingPath.slice(1)];
    if (standing.value.revision !== latest.value.revision ||
        !grants.some((grant) => grant.permission === landing.permission && grant.module === landing.module))
      return denied;
    const expiresAt = Math.min(identity.expiresAt, standing.value.validUntil ?? Infinity,
      latest.value.validUntil ?? Infinity);
    if (expiresAt <= Date.now()) return denied;
    attempt.revision = latest.value.revision;
    return { kind: 'verified', session: { subject, sessionId, expiresAt, grants } };
  }

  get currentToken(): string | null {
    return this.active?.identity?.token ?? null;
  }

  async logout(): Promise<boolean> {
    this.cancelClientLoad();
    const attempt = this.active;
    this.active = undefined;
    if (!attempt) return true;
    const identity = attempt.identity;
    const revision = attempt.revision;
    try {
      if (!identity || revision === undefined) {
        const result = await attempt.client.signOut({ scope: 'local' });
        return !result.error;
      }
      const standing = await this.api.currentSession(identity.token, identity.sessionId);
      if (standing.kind !== 'verified') return false;
      const revoked = await this.api.revoke(identity.token, standing.value, crypto.randomUUID());
      if (revoked.kind !== 'verified') return false;
      const confirmation = await this.api.currentSession(identity.token, identity.sessionId);
      return confirmation.kind === 'denied';
    } finally {
      attempt.controller.abort();
      await attempt.client.dispose();
    }
  }
}

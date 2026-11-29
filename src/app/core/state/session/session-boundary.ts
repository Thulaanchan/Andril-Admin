import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { AUTH_PROVIDER, PERMISSION_CATALOG } from '../../services/auth/auth-provider';
import {
  AuthResult,
  AuthState,
  Credentials,
  VerifiedSession,
  VerificationChallenge,
} from '../../models/auth/auth-state';
import { isModuleScope } from '../../models/module-scope/module-scope';

@Injectable({ providedIn: 'root' })
export class SessionBoundary {
  private readonly provider = inject(AUTH_PROVIDER);
  private readonly catalog = inject(PERMISSION_CATALOG);
  private readonly current = signal<AuthState>(
    Object.freeze({ status: this.provider.available ? 'unauthenticated' : 'unavailable' }),
  );
  readonly state = this.current.asReadonly();
  readonly available = this.provider.available;
  private generation = 0;
  private timer?: ReturnType<typeof setTimeout>;
  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.generation++;
      this.clearTimer();
    });
  }

  private clearTimer(): void {
    if (this.timer !== undefined) clearTimeout(this.timer);
    this.timer = undefined;
  }
  private replace(state: AuthState): void {
    this.clearTimer();
    this.current.set(Object.freeze(state));
  }
  private invalidate(status: AuthState['status']): void {
    this.generation++;
    this.replace({ status });
  }
  logout(): void {
    this.invalidate(this.available ? 'unauthenticated' : 'unavailable');
  }
  deny(): void {
    this.invalidate('denied');
  }
  hasSession(): boolean {
    const session = this.current().session;
    if (this.current().status !== 'authenticated' || !session) return false;
    if (!Number.isFinite(session.expiresAt) || session.expiresAt <= Date.now()) {
      this.invalidate('expired');
      return false;
    }
    return true;
  }
  hasChallenge(): boolean {
    const state = this.current();
    if (state.status !== 'verification-required' || !state.challenge) return false;
    if (state.challenge.expiresAt <= Date.now()) {
      this.invalidate('expired');
      return false;
    }
    return true;
  }
  allows(permission: unknown, module?: unknown): boolean {
    if (!this.hasSession() || typeof permission !== 'string' || permission === '*') return false;
    const definition = this.catalog.find((item) => item.permission === permission);
    if (!definition) return false;
    if (definition.moduleScoped ? !isModuleScope(module) : module !== undefined) return false;
    return this.current().session!.grants.some(
      (grant) => grant.permission === permission && grant.module === module,
    );
  }
  private schedule(expiresAt: number): void {
    const epoch = this.generation;
    this.timer = setTimeout(
      () => {
        if (epoch !== this.generation) return;
        if (Date.now() >= expiresAt) this.invalidate('expired');
        else this.schedule(expiresAt);
      },
      Math.min(Math.max(0, expiresAt - Date.now()), 2_147_483_647),
    );
  }
  private validChallenge(challenge: VerificationChallenge): boolean {
    return (
      !!challenge &&
      Number.isInteger(challenge.length) &&
      challenge.length > 0 &&
      challenge.length <= 32 &&
      ['numeric', 'alphanumeric'].includes(challenge.alphabet) &&
      typeof challenge.label === 'string' &&
      typeof challenge.destination === 'string' &&
      Number.isFinite(challenge.expiresAt) &&
      challenge.expiresAt > Date.now() &&
      Number.isFinite(challenge.resendAt) &&
      challenge.resendAt <= challenge.expiresAt
    );
  }
  private acceptSession(session: VerifiedSession): boolean {
    if (
      !session ||
      typeof session.subject !== 'string' ||
      !session.subject.trim() ||
      !Number.isFinite(session.expiresAt) ||
      session.expiresAt <= Date.now() ||
      !Array.isArray(session.grants)
    )
      return false;
    const grants = session.grants
      .filter(
        (grant) =>
          grant &&
          typeof grant.permission === 'string' &&
          grant.permission !== '*' &&
          this.catalog.some(
            (def) =>
              def.permission === grant.permission &&
              (def.moduleScoped ? isModuleScope(grant.module) : grant.module === undefined),
          ),
      )
      .map((grant) =>
        Object.freeze({
          permission: grant.permission,
          ...(grant.module === undefined ? {} : { module: grant.module }),
        }),
      );
    this.replace({
      status: 'authenticated',
      session: Object.freeze({
        subject: session.subject,
        expiresAt: session.expiresAt,
        grants: Object.freeze(grants),
      }),
    });
    this.schedule(session.expiresAt);
    return true;
  }
  private async apply(result: AuthResult, epoch: number, deadline?: number): Promise<void> {
    if (epoch !== this.generation) return;
    if (deadline !== undefined && deadline <= Date.now()) {
      this.invalidate('expired');
      return;
    }
    if (result.kind === 'challenge' && this.validChallenge(result.challenge)) {
      const challenge = Object.freeze({ ...result.challenge });
      this.replace({ status: 'verification-required', challenge });
      this.schedule(challenge.expiresAt);
      return;
    }
    if (result.kind === 'session-check-required') {
      // Completing verification alone never creates authority. A separate trusted adapter must resolve a session.
      const resolved = await this.provider.readSession();
      if (epoch !== this.generation) return;
      if (deadline !== undefined && deadline <= Date.now()) {
        this.invalidate('expired');
        return;
      }
      if (resolved.kind === 'verified' && this.acceptSession(resolved.session)) return;
      this.replace({ status: resolved.kind === 'unavailable' ? 'unavailable' : 'denied' });
      return;
    }
    this.replace({ status: result.kind === 'unavailable' ? 'unavailable' : 'denied' });
  }
  async signIn(credentials: Credentials): Promise<void> {
    this.invalidate(this.available ? 'authenticating' : 'unavailable');
    if (!this.available) return;
    const epoch = this.generation;
    try {
      await this.apply(await this.provider.signIn(credentials), epoch);
    } catch {
      if (epoch === this.generation) this.invalidate('unavailable');
    }
  }
  async verify(code: string): Promise<void> {
    if (!this.available || !this.hasChallenge()) return;
    const challenge = this.current().challenge!;
    const pattern = challenge.alphabet === 'numeric' ? /^[0-9]+$/ : /^[a-zA-Z0-9]+$/;
    if (code.length !== challenge.length || !pattern.test(code)) return;
    this.invalidate('authenticating');
    this.schedule(challenge.expiresAt);
    const epoch = this.generation;
    try {
      await this.apply(await this.provider.verify(code), epoch, challenge.expiresAt);
    } catch {
      if (epoch === this.generation) this.invalidate('unavailable');
    }
  }
  async resend(): Promise<void> {
    if (!this.available || !this.hasChallenge() || Date.now() < this.current().challenge!.resendAt)
      return;
    const expiresAt = this.current().challenge!.expiresAt;
    this.invalidate('authenticating');
    this.schedule(expiresAt);
    const epoch = this.generation;
    try {
      await this.apply(await this.provider.resend(), epoch, expiresAt);
    } catch {
      if (epoch === this.generation) this.invalidate('unavailable');
    }
  }
}

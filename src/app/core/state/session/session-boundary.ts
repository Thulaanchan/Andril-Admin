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

const providerId = /^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i;
const emptyProviderId = '00000000-0000-0000-0000-000000000000';

@Injectable({ providedIn: 'root' })
export class SessionBoundary {
  private readonly provider = inject(AUTH_PROVIDER);
  private readonly catalog = inject(PERMISSION_CATALOG);
  private readonly current = signal<AuthState>(
    Object.freeze({ status: this.provider.available ? 'unauthenticated' : 'unavailable' }),
  );
  readonly state = this.current.asReadonly();
  readonly available = this.provider.available;
  private readonly revokeWarning = signal(false);
  readonly logoutWarning = this.revokeWarning.asReadonly();

  get landingPath(): string | undefined {
    return this.provider.landingPath;
  }

  allowsRoute(path: string): boolean {
    if (!this.provider.routePermission) return true;
    const grant = this.provider.routePermission(path);
    return !!grant && this.allows(grant.permission, grant.module);
  }
  private generation = 0;
  private timer?: ReturnType<typeof setTimeout>;
  private pendingRevalidation?: Promise<boolean>;
  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.generation++;
      this.pendingRevalidation = undefined;
      this.clearTimer();
      this.provider.clear?.();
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
    this.pendingRevalidation = undefined;
    this.replace({ status });
    if (status !== 'authenticating') this.provider.clear?.();
  }
  logout(): void {
    let remote: Promise<boolean> | undefined;
    try {
      remote = this.provider.logout?.();
    } catch {
      remote = Promise.resolve(false);
    }
    this.invalidate(this.available ? 'unauthenticated' : 'unavailable');
    this.revokeWarning.set(false);
    const epoch = this.generation;
    const report = (revoked: boolean) => {
      if (epoch === this.generation && !revoked) this.revokeWarning.set(true);
    };
    void remote?.then(report, () => report(false));
  }
  deny(): void {
    this.invalidate('denied');
  }
  hasSession(): boolean {
    const state = this.current();
    const session = state.session;
    if (state.status !== 'authenticated' || !session) return false;
    if (!Number.isFinite(session.expiresAt) || session.expiresAt <= Date.now()) {
      this.clearExpiredState(state);
      return false;
    }
    return true;
  }
  hasChallenge(): boolean {
    const state = this.current();
    if (state.status !== 'verification-required' || !state.challenge) return false;
    if (state.challenge.expiresAt <= Date.now()) {
      this.clearExpiredState(state);
      return false;
    }
    return true;
  }

  private clearExpiredState(state: AuthState): void {
    const epoch = this.generation;
    // Permission checks can run in computed signals. Deny immediately and clear after the read.
    queueMicrotask(() => {
      if (this.generation === epoch && this.current() === state) this.invalidate('expired');
    });
  }
  allows(permission: unknown, module?: unknown): boolean {
    return (
      this.hasSession() &&
      this.matchesPermissionScope(permission, module) &&
      this.current().session!.grants.some(
        (grant) => grant.permission === permission && grant.module === module,
      )
    );
  }

  private matchesPermissionScope(permission: unknown, module: unknown): boolean {
    if (typeof permission !== 'string' || permission === '*') return false;
    const definition = this.catalog.find((item) => item.permission === permission);
    if (!definition) return false;
    if (!definition.moduleScoped) return module === undefined;
    if (module === undefined) return definition.accountWideAllowed === true && !definition.fixedModule;
    return isModuleScope(module) && (!definition.fixedModule || definition.fixedModule === module);
  }

  revalidate(): Promise<boolean> {
    if (!this.hasSession()) return Promise.resolve(false);
    if (this.pendingRevalidation) return this.pendingRevalidation;
    const current = this.current().session!;
    const pending = this.checkCurrentSession(current, this.generation).finally(() => {
      if (this.pendingRevalidation === pending) this.pendingRevalidation = undefined;
    });
    this.pendingRevalidation = pending;
    return pending;
  }

  private async checkCurrentSession(current: VerifiedSession, epoch: number): Promise<boolean> {
    try {
      const result = await this.provider.readSession();
      if (epoch !== this.generation || !this.hasSession()) return false;
      if (result.kind !== 'verified') {
        this.invalidate(result.kind === 'unavailable' ? 'unavailable' : 'denied');
        return false;
      }
      const refreshed = this.normalizeSession(result.session);
      if (
        !refreshed ||
        refreshed.subject !== current.subject ||
        refreshed.sessionId !== current.sessionId
      ) {
        this.invalidate('denied');
        return false;
      }
      const expiresAt = Math.min(current.expiresAt, refreshed.expiresAt);
      const grants = refreshed.grants;
      if (
        expiresAt !== current.expiresAt ||
        grants.length !== current.grants.length ||
        grants.some((grant, index) =>
          grant.permission !== current.grants[index].permission ||
          grant.module !== current.grants[index].module
        )
      ) {
        this.setSession(Object.freeze({ ...refreshed, expiresAt }));
      }
      return true;
    } catch {
      if (epoch === this.generation) this.invalidate('unavailable');
      return false;
    }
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
  private normalizeSession(session: VerifiedSession): VerifiedSession | null {
    if (
      !session ||
      typeof session.subject !== 'string' ||
      !providerId.test(session.subject) ||
      session.subject === emptyProviderId ||
      typeof session.sessionId !== 'string' ||
      !providerId.test(session.sessionId) ||
      session.sessionId === emptyProviderId ||
      !Number.isFinite(session.expiresAt) ||
      session.expiresAt <= Date.now() ||
      !Array.isArray(session.grants)
    ) return null;
    const grants = session.grants
      .filter((grant) => grant && this.matchesPermissionScope(grant.permission, grant.module))
      .map((grant) => Object.freeze({
        permission: grant.permission,
        ...(grant.module === undefined ? {} : { module: grant.module }),
      }));
    if (!grants.length) return null;
    return Object.freeze({
      subject: session.subject.toLowerCase(),
      sessionId: session.sessionId.toLowerCase(),
      expiresAt: session.expiresAt,
      grants: Object.freeze(grants),
    });
  }

  private setSession(session: VerifiedSession): void {
    this.replace({ status: 'authenticated', session });
    this.schedule(session.expiresAt);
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
      if (resolved.kind === 'verified') {
        const session = this.normalizeSession(resolved.session);
        if (session) {
          this.setSession(session);
          return;
        }
      }
      this.invalidate(resolved.kind === 'unavailable' ? 'unavailable' : 'denied');
      return;
    }
    this.invalidate(result.kind === 'unavailable' ? 'unavailable' : 'denied');
  }
  async signIn(credentials: Credentials): Promise<void> {
    this.revokeWarning.set(false);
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
  async selectFactor(factorId: string): Promise<void> {
    if (!this.available || !this.provider.selectFactor || !this.hasChallenge()) return;
    const challenge = this.current().challenge!;
    if (challenge.factorId === factorId || !challenge.factors?.some((factor) => factor.id === factorId))
      return;
    this.invalidate('authenticating');
    this.schedule(challenge.expiresAt);
    const epoch = this.generation;
    try {
      await this.apply(await this.provider.selectFactor(factorId), epoch, challenge.expiresAt);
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

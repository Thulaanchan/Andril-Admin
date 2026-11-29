import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AUTH_PROVIDER, AuthProvider, PERMISSION_CATALOG } from '../../services/auth/auth-provider';
import { AuthResult, SessionResult, VerificationChallenge } from '../../models/auth/auth-state';
import { SessionBoundary } from './session-boundary';
describe('Authoritative local session boundary', () => {
  let provider: AuthProvider;
  let boundary: SessionBoundary;
  const challenge = (): VerificationChallenge => ({
    label: 'Isolated test challenge',
    destination: 'test.invalid',
    length: 6,
    alphabet: 'numeric',
    expiresAt: Date.now() + 1000,
    resendAt: Date.now(),
  });
  const credentials = { email: 'test@example.invalid', password: 'isolated-input' };
  beforeEach(() => {
    vi.useFakeTimers();
    provider = {
      available: true,
      signIn: vi.fn(async (): Promise<AuthResult> => ({ kind: 'session-check-required' })),
      verify: vi.fn(async (): Promise<AuthResult> => ({ kind: 'session-check-required' })),
      resend: vi.fn(async (): Promise<AuthResult> => ({
        kind: 'challenge',
        challenge: challenge(),
      })),
      readSession: vi.fn(async (): Promise<SessionResult> => ({
        kind: 'verified',
        session: {
          subject: 'isolated-test-subject',
          expiresAt: Date.now() + 1000,
          grants: [
            { permission: 'test.module.read', module: 'learning' },
            { permission: 'test.account.read' },
          ],
        },
      })),
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: AUTH_PROVIDER, useValue: provider },
        {
          provide: PERMISSION_CATALOG,
          useValue: [
            { permission: 'test.module.read', moduleScoped: true },
            { permission: 'test.account.read', moduleScoped: false },
          ],
        },
      ],
    });
    boundary = TestBed.inject(SessionBoundary);
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });
  it('denies missing sessions and permissions', () => {
    expect(boundary.state().status).toBe('unauthenticated');
    expect(boundary.hasSession()).toBe(false);
    expect(boundary.allows('test.account.read')).toBe(false);
  });
  it('resolves a session only through the isolated trusted provider seam', async () => {
    await boundary.signIn(credentials);
    expect(provider.readSession).toHaveBeenCalledOnce();
    expect(boundary.hasSession()).toBe(true);
  });
  it('requires exact known permission and module grants', async () => {
    await boundary.signIn(credentials);
    expect(boundary.allows('test.module.read', 'learning')).toBe(true);
    for (const scope of [undefined, null, '', 'admin', 'Learning', 'social', 'hobbies'])
      expect(boundary.allows('test.module.read', scope)).toBe(false);
    expect(boundary.allows('*')).toBe(false);
    expect(boundary.allows('unknown')).toBe(false);
    expect(boundary.allows('test.account.read', 'learning')).toBe(false);
    expect(boundary.allows('test.account.read')).toBe(true);
  });
  it('expires sessions and invalidates permissions exactly at deadline', async () => {
    await boundary.signIn(credentials);
    vi.advanceTimersByTime(999);
    expect(boundary.hasSession()).toBe(true);
    vi.advanceTimersByTime(1);
    expect(boundary.hasSession()).toBe(false);
    expect(boundary.state().status).toBe('expired');
    expect(boundary.state().session).toBeUndefined();
    expect(boundary.allows('test.account.read')).toBe(false);
  });
  it('checks wall-clock expiry even if a timer has not fired', async () => {
    await boundary.signIn(credentials);
    vi.setSystemTime(Date.now() + 1000);
    expect(boundary.hasSession()).toBe(false);
  });
  it('logout clears session, permissions, challenge and pending work', async () => {
    await boundary.signIn(credentials);
    boundary.logout();
    expect(boundary.state()).toEqual({ status: 'unauthenticated' });
    expect(boundary.allows('test.account.read')).toBe(false);
  });
  it('does not restore browser-stored administrator claims', () => {
    sessionStorage.setItem('test-untrusted-role', 'administrator');
    expect(boundary.hasSession()).toBe(false);
    sessionStorage.removeItem('test-untrusted-role');
  });
  it('rejects a late login after logout', async () => {
    let finish!: (value: AuthResult) => void;
    vi.mocked(provider.signIn).mockReturnValue(new Promise((resolve) => (finish = resolve)));
    const pending = boundary.signIn(credentials);
    boundary.logout();
    finish({ kind: 'session-check-required' });
    await pending;
    expect(provider.readSession).not.toHaveBeenCalled();
    expect(boundary.hasSession()).toBe(false);
  });
  it('rejects a stale session resolution after logout', async () => {
    let finish!: (value: SessionResult) => void;
    vi.mocked(provider.readSession).mockReturnValue(new Promise((resolve) => (finish = resolve)));
    const pending = boundary.signIn(credentials);
    await Promise.resolve();
    boundary.logout();
    finish({
      kind: 'verified',
      session: { subject: 'test', expiresAt: Date.now() + 10000, grants: [] },
    });
    await pending;
    expect(boundary.hasSession()).toBe(false);
  });
  it('keeps the latest request authoritative', async () => {
    let finish!: (value: AuthResult) => void;
    vi.mocked(provider.signIn)
      .mockReturnValueOnce(new Promise((resolve) => (finish = resolve)))
      .mockResolvedValueOnce({ kind: 'denied' });
    const first = boundary.signIn(credentials);
    await boundary.signIn(credentials);
    finish({ kind: 'session-check-required' });
    await first;
    expect(boundary.state().status).toBe('denied');
    expect(provider.readSession).not.toHaveBeenCalled();
  });
  it('a challenge does not establish identity or permissions', async () => {
    vi.mocked(provider.signIn).mockResolvedValue({ kind: 'challenge', challenge: challenge() });
    await boundary.signIn(credentials);
    expect(boundary.hasChallenge()).toBe(true);
    expect(boundary.hasSession()).toBe(false);
    expect(boundary.allows('test.account.read')).toBe(false);
  });
  it('does not verify without a valid challenge', async () => {
    await boundary.verify('123456');
    expect(provider.verify).not.toHaveBeenCalled();
  });
  it('expires a challenge and prevents verification', async () => {
    vi.mocked(provider.signIn).mockResolvedValue({ kind: 'challenge', challenge: challenge() });
    await boundary.signIn(credentials);
    vi.advanceTimersByTime(1000);
    await boundary.verify('123456');
    expect(provider.verify).not.toHaveBeenCalled();
    expect(boundary.state().status).toBe('expired');
  });
  it('validates code format from the challenge without granting authority', async () => {
    vi.mocked(provider.signIn).mockResolvedValue({ kind: 'challenge', challenge: challenge() });
    await boundary.signIn(credentials);
    await boundary.verify('abc123');
    await boundary.verify('123');
    expect(provider.verify).not.toHaveBeenCalled();
    vi.mocked(provider.readSession).mockResolvedValue({ kind: 'denied' });
    await boundary.verify('123456');
    expect(boundary.hasSession()).toBe(false);
  });
  it('rejects verification responses arriving after challenge expiry', async () => {
    vi.mocked(provider.signIn).mockResolvedValue({ kind: 'challenge', challenge: challenge() });
    await boundary.signIn(credentials);
    let finish!: (value: AuthResult) => void;
    vi.mocked(provider.verify).mockReturnValue(new Promise((resolve) => (finish = resolve)));
    const pending = boundary.verify('123456');
    vi.advanceTimersByTime(1000);
    finish({ kind: 'session-check-required' });
    await pending;
    expect(boundary.state().status).toBe('expired');
    expect(provider.readSession).not.toHaveBeenCalled();
  });
  it('respects server-adapter resend availability', async () => {
    vi.mocked(provider.signIn).mockResolvedValue({
      kind: 'challenge',
      challenge: { ...challenge(), resendAt: Date.now() + 500 },
    });
    await boundary.signIn(credentials);
    await boundary.resend();
    expect(provider.resend).not.toHaveBeenCalled();
    vi.advanceTimersByTime(500);
    await boundary.resend();
    expect(provider.resend).toHaveBeenCalledOnce();
    expect(boundary.hasSession()).toBe(false);
  });
  it('denies malformed, expired and wildcard session grants', async () => {
    vi.mocked(provider.readSession).mockResolvedValue({
      kind: 'verified',
      session: { subject: 'test', expiresAt: Date.now() - 1, grants: [] },
    });
    await boundary.signIn(credentials);
    expect(boundary.state().status).toBe('denied');
    vi.mocked(provider.readSession).mockResolvedValue({
      kind: 'verified',
      session: {
        subject: 'test',
        expiresAt: Date.now() + 1000,
        grants: [{ permission: '*' }, { permission: 'unknown' }],
      },
    });
    await boundary.signIn(credentials);
    expect(boundary.state().session?.grants).toEqual([]);
  });
  it('copies and freezes provider grants against later mutation', async () => {
    const grant = { permission: 'test.account.read' };
    const session = { subject: 'test', expiresAt: Date.now() + 1000, grants: [grant] };
    vi.mocked(provider.readSession).mockResolvedValue({ kind: 'verified', session });
    await boundary.signIn(credentials);
    grant.permission = 'other';
    expect(boundary.allows('test.account.read')).toBe(true);
    expect(Object.isFrozen(boundary.state().session?.grants[0])).toBe(true);
  });
  it('fails closed on provider exceptions without exposing details', async () => {
    vi.mocked(provider.signIn).mockRejectedValue(new Error('private provider detail'));
    await boundary.signIn(credentials);
    expect(boundary.state()).toEqual({ status: 'unavailable' });
  });
  it('unavailable provider never receives credentials or codes', async () => {
    TestBed.resetTestingModule();
    provider = { ...provider, available: false };
    TestBed.configureTestingModule({ providers: [{ provide: AUTH_PROVIDER, useValue: provider }] });
    boundary = TestBed.inject(SessionBoundary);
    await boundary.signIn(credentials);
    await boundary.verify('123456');
    expect(provider.signIn).not.toHaveBeenCalled();
    expect(provider.verify).not.toHaveBeenCalled();
    expect(boundary.state().status).toBe('unavailable');
  });
  it('production default provider remains unavailable with an empty catalog', async () => {
    TestBed.resetTestingModule();
    boundary = TestBed.inject(SessionBoundary);
    expect(boundary.available).toBe(false);
    expect(TestBed.inject(PERMISSION_CATALOG)).toEqual([]);
    await boundary.signIn(credentials);
    expect(boundary.state().status).toBe('unavailable');
  });
  it('rejects verification after a wall-clock deadline even before timers run', async () => {
    vi.mocked(provider.signIn).mockResolvedValue({ kind: 'challenge', challenge: challenge() });
    await boundary.signIn(credentials);
    let finish!: (value: AuthResult) => void;
    vi.mocked(provider.verify).mockReturnValue(new Promise((resolve) => (finish = resolve)));
    const pending = boundary.verify('123456');
    vi.setSystemTime(Date.now() + 1000);
    finish({ kind: 'session-check-required' });
    await pending;
    expect(boundary.state().status).toBe('expired');
    expect(provider.readSession).not.toHaveBeenCalled();
  });
});

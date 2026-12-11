import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminAuthApi } from '../../api/adapters/admin-auth-api';
import { BackendEndpoint } from '../../api/backend-endpoint';
import { parseAdminBrowserConfig } from './admin-browser-config';
import { ADMIN_AUTH_SDK, SupabaseAdminProvider } from './supabase-admin-provider';

const subject = 'e710d125-82e4-4a61-89c7-eec3ac93c683';
const sessionId = 'c089a298-06cb-4f48-8eb2-be19eee96f84';
const factorId = '78d265bf-a38e-4a5b-b9fd-523a14bfd7e0';
const otherFactor = '92a5b83c-bc0e-4076-8f52-cf494dcb1258';
const challengeId = 'ffdad712-b244-407a-8b49-454759a6ce7f';
const expiry = () => Math.floor(Date.now() / 1000) + 600;
const token = (session_id = sessionId, exp = expiry()) =>
  'header.' + btoa(JSON.stringify({ sub: subject, session_id, exp })).replace(/=+$/, '') + '.signature';
const publicConfig = {
  projectUrl: 'https://test-project.supabase.co',
  publishableKey: 'sb_publishable_synthetic_public_fixture',
  enrollment: 'pre-enrolled',
  landingPath: '/settings/system',
  routePermissions: { 'settings/system': { permission: 'system.health.read' } },
};
const credentials = { email: 'person@example.invalid', password: 'isolated-input' };
const standing = { kind: 'verified', value: { sessionId, revision: 8, validUntil: null } };
const ok = (data: unknown) => ({ data, error: null });
const fail = (status: number, code?: string) => ({ data: null, error: { status, code } });

describe('Supabase Admin configuration', () => {
  it('requires a hosted project, public key, allowed factor policy and an approved landing grant', () => {
    expect(parseAdminBrowserConfig(publicConfig)?.landingPath).toBe('/settings/system');
    for (const change of [
      { projectUrl: 'https://test-project.supabase.co.example.invalid' },
      { publishableKey: 'sb_secret_private' },
      { enrollment: 'optional' },
      { landingPath: '/unmapped' },
      { routePermissions: { 'settings/system': { permission: 'unknown.read' } } },
      { routePermissions: { 'settings/system': { permission: 'system.health.read', module: 'hobbies' } } },
      { routePermissions: { 'settings/system': { permission: 'learning.catalogue.publish', module: 'hobbies' } } },
      { routePermissions: { 'settings/system': { permission: 'safety.ai.review' } } },
    ]) expect(parseAdminBrowserConfig({ ...publicConfig, ...change })).toBeNull();
  });

  it('enables AI Safety only with explicit opt-in and exact Social route grants', () => {
    const routePermissions = {
      ...publicConfig.routePermissions,
      'ai-safety': { permission: 'safety.ai.review', module: 'social' },
      'ai-safety/:id': { permission: 'safety.ai.review', module: 'social' },
      'ai-safety/:id/review': { permission: 'safety.ai.review', module: 'social' },
    };
    expect(parseAdminBrowserConfig(publicConfig)?.aiSafetyReviewEnabled).toBe(false);
    expect(parseAdminBrowserConfig({ ...publicConfig, aiSafetyReviewEnabled: true })).toBeNull();
    expect(parseAdminBrowserConfig({ ...publicConfig, aiSafetyReviewEnabled: 'true' })).toBeNull();
    expect(parseAdminBrowserConfig({ ...publicConfig, routePermissions, aiSafetyReviewEnabled: true })?.aiSafetyReviewEnabled).toBe(true);
    expect(parseAdminBrowserConfig({
      ...publicConfig,
      routePermissions: { ...routePermissions, 'ai-safety/:id': { permission: 'safety.ai.review', module: 'learning' } },
      aiSafetyReviewEnabled: true,
    })).toBeNull();
  });
});

describe('Supabase Admin provider through controlled SDK and API seams', () => {
  let provider: SupabaseAdminProvider;
  let endpoint: { apiBaseUrl: string; healthVerified: boolean; adminBrowserConfig: ReturnType<typeof parseAdminBrowserConfig> };
  const sdk = {
    signInWithPassword: vi.fn(), getUser: vi.fn(), dispose: vi.fn(), signOut: vi.fn(),
    mfa: { listFactors: vi.fn(), enroll: vi.fn(), challenge: vi.fn(), verify: vi.fn() },
  };
  const api = {
    synchronizeSession: vi.fn(),
    currentSession: vi.fn(),
    permission: vi.fn(),
    revoke: vi.fn(),
    read: vi.fn(),
  };
  const create = vi.fn(
    (_config: NonNullable<ReturnType<typeof parseAdminBrowserConfig>>, _signal: AbortSignal):
      typeof sdk | Promise<typeof sdk> => sdk,
  );

  beforeEach(() => {
    vi.resetAllMocks();
    create.mockReturnValue(sdk);
    sdk.dispose.mockResolvedValue(undefined);
    sdk.signOut.mockResolvedValue(ok(null));
    sdk.signInWithPassword.mockResolvedValue(ok({ session: { access_token: token(), user: { id: subject } } }));
    sdk.getUser.mockResolvedValue(ok({ user: { id: subject } }));
    sdk.mfa.listFactors.mockResolvedValue(ok({ totp: [{ id: factorId, status: 'verified' }] }));
    sdk.mfa.challenge.mockResolvedValue(ok({ id: challengeId, expires_at: expiry(), type: 'totp' }));
    sdk.mfa.verify.mockResolvedValue(ok({ access_token: token(), user: { id: subject } }));
    api.synchronizeSession.mockResolvedValue({ kind: 'verified', value: 7 });
    api.currentSession.mockResolvedValue(standing);
    api.permission.mockResolvedValue({ kind: 'verified', value: true });
    api.revoke.mockResolvedValue({ kind: 'verified', value: true });
    endpoint = {
      apiBaseUrl: 'https://api.example.invalid', healthVerified: true,
      adminBrowserConfig: parseAdminBrowserConfig(publicConfig),
    };
    TestBed.configureTestingModule({ providers: [
      { provide: BackendEndpoint, useValue: endpoint },
      { provide: AdminAuthApi, useValue: api },
      { provide: ADMIN_AUTH_SDK, useValue: create },
    ] });
    provider = TestBed.inject(SupabaseAdminProvider);
  });

  it('never initializes the SDK or accepts credentials without verified configuration', async () => {
    endpoint.adminBrowserConfig = null;
    expect(provider.available).toBe(false);
    expect(await provider.signIn(credentials)).toEqual({ kind: 'unavailable' });
    expect(create).not.toHaveBeenCalled();
  });

  it.each(['clear', 'logout'] as const)('%s cancels a pending SDK load and disposes a late client', async (action) => {
    let resolveClient!: (client: typeof sdk) => void;
    create.mockReturnValueOnce(new Promise((resolve) => { resolveClient = resolve; }));
    const attempt = provider.signIn(credentials);
    const signal = create.mock.calls[0][1];
    await provider[action]();
    expect(signal.aborted).toBe(true);
    resolveClient(sdk);
    expect(await attempt).toEqual({ kind: 'denied' });
    expect(sdk.dispose).toHaveBeenCalledOnce();
    expect(sdk.signInWithPassword).not.toHaveBeenCalled();
    expect(api.synchronizeSession).not.toHaveBeenCalled();
    expect(provider.currentToken).toBeNull();
  });

  it('keeps the newer sign-in when an obsolete SDK load resolves last', async () => {
    let resolveClient!: (client: typeof sdk) => void;
    const obsolete = { ...sdk, signInWithPassword: vi.fn(), dispose: vi.fn().mockResolvedValue(undefined) };
    create.mockReturnValueOnce(new Promise((resolve) => { resolveClient = resolve; }));
    const first = provider.signIn(credentials);
    const signal = create.mock.calls[0][1];
    expect(await provider.signIn(credentials)).toMatchObject({ kind: 'challenge' });
    expect(signal.aborted).toBe(true);
    resolveClient(obsolete);
    expect(await first).toEqual({ kind: 'denied' });
    expect(obsolete.dispose).toHaveBeenCalledOnce();
    expect(obsolete.signInWithPassword).not.toHaveBeenCalled();
    expect(sdk.dispose).not.toHaveBeenCalled();
    expect(api.synchronizeSession).toHaveBeenCalledOnce();
  });

  it('discards a late SDK client when deployment configuration becomes unavailable', async () => {
    let resolveClient!: (client: typeof sdk) => void;
    create.mockReturnValueOnce(new Promise((resolve) => { resolveClient = resolve; }));
    const attempt = provider.signIn(credentials);
    endpoint.healthVerified = false;
    resolveClient(sdk);
    expect(await attempt).toEqual({ kind: 'denied' });
    expect(sdk.dispose).toHaveBeenCalledOnce();
    expect(sdk.signInWithPassword).not.toHaveBeenCalled();
  });

  it('reports a failed SDK load as unavailable and allows a fresh attempt', async () => {
    create.mockRejectedValueOnce(new Error('SDK load failed'));
    expect(await provider.signIn(credentials)).toEqual({ kind: 'unavailable' });
    expect(sdk.signInWithPassword).not.toHaveBeenCalled();
    expect(create.mock.calls[0][1].aborted).toBe(true);
    expect(await provider.signIn(credentials)).toMatchObject({ kind: 'challenge' });
  });

  it('requires explicit opt-in, an exact global grant and stable owned-session standing', async () => {
    const routePermissions = {
      ...publicConfig.routePermissions, 'admin/system/health-monitoring': { permission: 'system.health.read' },
    };
    const config = { ...publicConfig, routePermissions };
    const attempt = {
      subject, sessionId, expiresAt: Date.now() + 60000, grants: [{ permission: 'system.health.read' }],
    };
    const signal = new AbortController().signal;
    expect(parseAdminBrowserConfig({ ...config, readReviews: ['grantAudit'] })).toBeNull();
    expect(provider.readEnabled('health')).toBe(false);
    expect(await provider.readReview('health', attempt, signal)).toEqual({ kind: 'forbidden' });
    endpoint.adminBrowserConfig = parseAdminBrowserConfig({ ...config, readReviews: ['health'] });
    expect(provider.readEnabled('health')).toBe(true);
    expect(await provider.readReview('health', attempt, signal)).toEqual({ kind: 'unauthorized' });

    await provider.signIn(credentials);
    await provider.verify('123456');
    const scoped = { ...attempt, grants: [{ permission: 'system.health.read', module: 'social' as const }] };
    expect(await provider.readReview('health', scoped, signal)).toEqual({ kind: 'forbidden' });
    expect(await provider.readReview('health', { ...attempt, expiresAt: 0 }, signal)).toEqual({ kind: 'unauthorized' });
    expect(api.read).not.toHaveBeenCalled();

    const response = { kind: 'ready', health: { checkedAtUtc: '2026-12-07T03:00:00Z', modules: [] } };
    api.read.mockResolvedValue(response);
    expect(await provider.readReview('health', attempt, signal)).toEqual(response);

    api.currentSession.mockResolvedValueOnce(standing).mockResolvedValueOnce({ kind: 'denied' });
    expect(await provider.readReview('health', attempt, signal)).toEqual({ kind: 'unauthorized' });

    api.read.mockImplementationOnce(async () => {
      provider.clear();
      return response;
    });
    expect(await provider.readReview('health', attempt, signal)).toEqual({ kind: 'unauthorized' });
  });

  it('requires the global audit grant, a verified session, and unchanged authorization across an audit read', async () => {
    const config = {
      ...publicConfig,
      routePermissions: { ...publicConfig.routePermissions, 'security/audit-logs': { permission: 'admin.audit.read' } },
      readReviews: ['grantAudit'],
    };
    endpoint.adminBrowserConfig = parseAdminBrowserConfig(config);
    const session = { subject, sessionId, expiresAt: Date.now() + 60000,
      grants: [{ permission: 'admin.audit.read' }] };
    const signal = new AbortController().signal;
    expect(await provider.readReview('grantAudit', session, signal)).toEqual({kind: 'unauthorized'});
    await provider.signIn(credentials);
    await provider.verify('123456');
    for (const grants of [[], [{permission: 'system.health.read'}],
      [{permission: 'admin.audit.read', module: 'social' as const}]]) {
      expect(await provider.readReview('grantAudit', {...session, grants}, signal)).toEqual({kind: 'forbidden'});
    }
    expect(await provider.readReview('grantAudit', {...session, expiresAt: 0}, signal))
      .toEqual({kind: 'unauthorized'});
    expect(api.read).not.toHaveBeenCalled();
    api.read.mockResolvedValueOnce({kind: 'empty'});
    expect(await provider.readReview('grantAudit', session, signal)).toEqual({kind: 'empty'});
    api.read.mockImplementationOnce(async () => {
      endpoint.adminBrowserConfig = parseAdminBrowserConfig({...config, readReviews: []});
      return {kind: 'empty'};
    });
    expect(await provider.readReview('grantAudit', session, signal)).toEqual({kind: 'unauthorized'});
  });

  it.each([
    ['grantAudit', 'security/audit-logs', 'admin.audit.read', { kind: 'empty' }],
    ['health', 'admin/system/health-monitoring', 'system.health.read', {
      kind: 'ready', health: { checkedAtUtc: '2026-12-07T03:00:00Z', modules: ['learning'] },
    }],
  ] as const)('discards %s data if its global grant is revoked while the owned session remains active', async (read, route, permission, response) => {
    endpoint.adminBrowserConfig = parseAdminBrowserConfig({
      ...publicConfig,
      routePermissions: { ...publicConfig.routePermissions, [route]: { permission } },
      readReviews: [read],
    });
    await provider.signIn(credentials);
    await provider.verify('123456');
    const session = { subject, sessionId, expiresAt: Date.now() + 60_000, grants: [{ permission }] };
    api.read.mockImplementationOnce(async () => {
      api.permission.mockResolvedValue({ kind: 'verified', value: false });
      return response;
    });

    expect(await provider.readReview(read, session, new AbortController().signal)).toEqual({ kind: 'forbidden' });
    expect(api.permission).toHaveBeenLastCalledWith(expect.any(String), permission);
  });
  it('denies invalid credentials and keeps provider errors unavailable', async () => {
    sdk.signInWithPassword.mockResolvedValueOnce(fail(400, 'invalid_credentials')).mockResolvedValueOnce(fail(503));
    expect(await provider.signIn(credentials)).toEqual({ kind: 'denied' });
    expect(await provider.signIn(credentials)).toEqual({ kind: 'unavailable' });
    expect(api.synchronizeSession).not.toHaveBeenCalled();
    expect(api.currentSession).not.toHaveBeenCalled();

    api.synchronizeSession.mockResolvedValueOnce({ kind: 'unavailable' });
    expect(await provider.signIn(credentials)).toEqual({ kind: 'unavailable' });
    expect(api.currentSession).not.toHaveBeenCalled();
  });

  it('requires a challenge, current standing and an exact server landing grant', async () => {
    endpoint.adminBrowserConfig = parseAdminBrowserConfig({
      ...publicConfig,
      routePermissions: { ...publicConfig.routePermissions, 'system-health': { permission: 'system.health.read' } },
    });
    expect(await provider.signIn(credentials)).toMatchObject({ kind: 'challenge' });
    expect(await provider.readSession()).toEqual({ kind: 'denied' });
    expect(await provider.verify('123456')).toEqual({ kind: 'session-check-required' });
    expect(await provider.readSession()).toMatchObject({
      kind: 'verified', session: { subject, sessionId, grants: [{ permission: 'system.health.read' }] },
    });
    expect(api.permission).toHaveBeenCalledWith(expect.any(String), 'system.health.read', undefined);
    expect(provider.routePermission('users')).toBeUndefined();
    endpoint.adminBrowserConfig = parseAdminBrowserConfig({
      ...publicConfig,
      routePermissions: { ...publicConfig.routePermissions, users: { permission: 'users.standing.read' } },
    });
    api.permission.mockImplementation((_bearer, permission) =>
      Promise.resolve({ kind: 'verified', value: permission === 'users.standing.read' }));
    expect(await provider.readSession()).toEqual({ kind: 'denied' });
  });

  it('keeps controlled factor selection and allows retry for a rejected OTP', async () => {
    sdk.mfa.listFactors.mockResolvedValue(ok({ totp: [
      { id: factorId, status: 'verified' }, { id: otherFactor, status: 'verified' },
    ] }));
    await provider.signIn(credentials);
    expect(await provider.selectFactor(otherFactor)).toMatchObject({ kind: 'challenge', challenge: { factorId: otherFactor } });
    sdk.mfa.verify.mockResolvedValueOnce(fail(422));
    expect(await provider.verify('123456')).toMatchObject({ kind: 'challenge', challenge: { invalidCode: true } });
  });

  it('requires explicit enrollment policy when the account has no verified TOTP factor', async () => {
    sdk.mfa.listFactors.mockResolvedValue(ok({ totp: [] }));
    expect(await provider.signIn(credentials)).toEqual({ kind: 'denied' });
    expect(sdk.mfa.enroll).not.toHaveBeenCalled();
    endpoint.adminBrowserConfig = parseAdminBrowserConfig({ ...publicConfig, enrollment: 'allow-totp-enrollment' });
    sdk.mfa.enroll.mockResolvedValue(ok({ id: factorId, totp: { secret: 'ABCDEFGHIJKLMNOP' } }));
    expect(await provider.signIn(credentials)).toMatchObject({
      kind: 'challenge', challenge: { enrollmentSecret: 'ABCDEFGHIJKLMNOP' },
    });
    expect(sdk.mfa.enroll).toHaveBeenCalledWith({ factorType: 'totp' });
  });

  it('denies an expired challenge or a substituted provider session', async () => {
    sdk.mfa.challenge.mockResolvedValueOnce(ok({ id: challengeId, expires_at: 1, type: 'totp' }));
    expect(await provider.signIn(credentials)).toEqual({ kind: 'denied' });
    await provider.signIn(credentials);
    sdk.mfa.verify.mockResolvedValueOnce(ok({ access_token: token(otherFactor), user: { id: subject } }));
    expect(await provider.verify('123456')).toEqual({ kind: 'denied' });
    expect(api.permission).not.toHaveBeenCalled();
  });

  it('rejects standing changes during permission evaluation', async () => {
    await provider.signIn(credentials);
    await provider.verify('123456');
    api.currentSession.mockResolvedValueOnce(standing).mockResolvedValueOnce({
      ...standing, value: { ...standing.value, revision: 9 },
    });
    expect(await provider.readSession()).toEqual({ kind: 'denied' });
    api.permission.mockResolvedValue({ kind: 'unavailable' });
    expect(await provider.readSession()).toEqual({ kind: 'unavailable' });
  });

  it('clears the bearer immediately and requires server denial on old-token readback', async () => {
    await provider.signIn(credentials);
    await provider.verify('123456');
    api.currentSession.mockResolvedValueOnce(standing).mockResolvedValueOnce({ kind: 'denied' });
    const logout = provider.logout();
    expect(await provider.readSession()).toEqual({ kind: 'denied' });
    expect(await logout).toBe(true);
    expect(api.revoke).toHaveBeenCalledWith(expect.any(String), standing.value, expect.stringMatching(/^[a-f0-9-]{36}$/));
    expect(sdk.dispose).toHaveBeenCalledOnce();
  });

  it('reports failed revocation without retaining local authority', async () => {
    await provider.signIn(credentials);
    await provider.verify('123456');
    api.revoke.mockResolvedValue({ kind: 'unavailable' });
    expect(await provider.logout()).toBe(false);
    expect(await provider.readSession()).toEqual({ kind: 'denied' });
  });
});

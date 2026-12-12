import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { BackendEndpoint } from '../backend-endpoint';
import { ADMIN_ACCESS_TOKEN } from './http-admin-review-provider';
import { HttpDashboardProvider } from './http-dashboard-provider';
import { AUTH_PROVIDER, PERMISSION_CATALOG } from '../../services/auth/auth-provider';
import { SessionBoundary } from '../../state/session/session-boundary';
import { PermissionGrant } from '../../models/permissions/permission';
import {
  DASHBOARD_PROVIDER,
  DASHBOARD_REQUIREMENT,
} from '../../../features/admin/dashboard/services/dashboard-boundary';
import { appConfig } from '../../../app.config';

const at = '2026-12-08T08:00:00.123456+00:00';
const payload = { status: 'ready', checkedAtUtc: at, modules: ['learning', 'hobbies', 'social'] };
const grant = [{ permission: 'system.health.read' }];

describe('HttpDashboardProvider', () => {
  const originalFetch = globalThis.fetch;
  const readSession = vi.fn();

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  function setup(token: string | null = 'aaa.bbb.ccc') {
    TestBed.configureTestingModule({
      providers: [
        HttpDashboardProvider,
        { provide: BackendEndpoint, useValue: { apiBaseUrl: 'https://api.example.invalid' } },
        { provide: ADMIN_ACCESS_TOKEN, useValue: () => token },
        {
          provide: AUTH_PROVIDER,
          useValue: {
            available: true,
            signIn: async () => ({ kind: 'session-check-required' }),
            readSession,
          },
        },
        {
          provide: PERMISSION_CATALOG,
          useValue: [
            { permission: 'system.health.read', moduleScoped: false },
            { permission: 'users.standing.read', moduleScoped: false },
          ],
        },
      ],
    });
    return TestBed.inject(HttpDashboardProvider);
  }

  async function signIn(
    grants: readonly PermissionGrant[] = grant,
    sessionId = '22222222-2222-4222-8222-222222222222',
  ) {
    readSession.mockResolvedValue({
      kind: 'verified',
      session: {
        subject: '11111111-1111-4111-8111-111111111111',
        sessionId,
        expiresAt: Date.now() + 60_000,
        grants,
      },
    });
    await TestBed.inject(SessionBoundary).signIn({
      email: 'qa@example.invalid',
      password: 'dummy',
    });
  }

  it('registers the Dashboard provider and requirement in appConfig', () => {
    const registrations = appConfig.providers?.filter(
      (provider) => typeof provider === 'object' && provider !== null && 'provide' in provider,
    );
    expect(registrations).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ provide: DASHBOARD_PROVIDER }),
        expect.objectContaining({
          provide: DASHBOARD_REQUIREMENT,
          useValue: { permission: 'system.health.read' },
        }),
      ]),
    );
  });

  it('reads readiness with the exact global grant and projects only the verified fields', async () => {
    const provider = setup();
    await signIn();
    const request = vi.fn().mockResolvedValueOnce(
      Response.json({
        ...payload,
        connectionString: 'private-db',
        stack: 'private-stack',
        dependencies: [{ name: 'private-host', status: 'healthy' }],
      }),
    ).mockResolvedValueOnce(Response.json({ permission: 'system.health.read', moduleScope: null, allowed: true }));
    globalThis.fetch = request;
    const result = await provider.load();
    expect(result).toEqual({
      status: 'ready',
      readiness: { checkedAtUtc: at, modules: payload.modules },
    });
    const [url, options] = request.mock.calls[0];
    expect(url).toBe('https://api.example.invalid/api/v1/admin/system/health');
    expect(options.method).toBe('GET');
    expect(new Headers(options.headers).get('Authorization')).toBe('Bearer aaa.bbb.ccc');
  });

  it.each([
    { grants: [] },
    { grants: [{ permission: 'system.health.read', module: 'social' }] },
    { grants: [{ permission: 'users.standing.read' }] },
  ] satisfies { grants: readonly PermissionGrant[] }[])(
    'blocks a lookup without the exact global grant (%j)',
    async ({ grants }) => {
      const request = vi.fn();
      globalThis.fetch = request;
      const provider = setup();
      await signIn(grants);
      expect(await provider.load()).toEqual({ status: 'denied' });
      expect(request).not.toHaveBeenCalled();
    },
  );

  it('blocks a lookup with no active session', async () => {
    const request = vi.fn();
    globalThis.fetch = request;
    expect(await setup().load()).toEqual({ status: 'denied' });
    expect(request).not.toHaveBeenCalled();
  });

  it('blocks a lookup without a bearer even with an authorized session', async () => {
    const request = vi.fn();
    globalThis.fetch = request;
    const provider = setup(null);
    await signIn();
    expect(await provider.load()).toEqual({ status: 'denied' });
    expect(request).not.toHaveBeenCalled();
  });

  it('blocks a lookup for an expired session', async () => {
    vi.useFakeTimers();
    try {
      const request = vi.fn();
      globalThis.fetch = request;
      const provider = setup();
      await signIn();
      vi.setSystemTime(Date.now() + 60_001);
      expect(await provider.load()).toEqual({ status: 'denied' });
      expect(request).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it.each([
    {},
    { status: 'degraded' },
    { status: 'healthy' },
    { status: 1 },
    { checkedAtUtc: undefined },
    { checkedAtUtc: '2026-02-30T05:05:05Z' },
    { checkedAtUtc: '2026-12-08T05:05:05+01:00' },
    { modules: undefined },
    { modules: 'social' },
    { modules: ['private-host'] },
  ])('withholds invalid readiness for %j', async (override) => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValue(
        Response.json(Object.keys(override).length ? { ...payload, ...override } : {}),
      );
    const provider = setup();
    await signIn();
    expect(await provider.load()).toEqual({ status: 'invalid-response' });
  });

  it.each([
    { http: 200, outcome: 'invalid-response' },
    { http: 401, outcome: 'denied' },
    { http: 403, outcome: 'denied' },
    { http: 503, outcome: 'unavailable' },
  ])('safely reports HTTP $http as $outcome', async ({ http, outcome }) => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValue(new Response('private exception text', { status: http }));
    const provider = setup();
    await signIn();
    expect(await provider.load()).toEqual({ status: outcome });
  });

  it.each(['logout', 'replacement', 'revocation'])(
    'discards a late readiness response after %s',
    async (change) => {
      let finish!: (response: Response) => void;
      globalThis.fetch = vi.fn().mockReturnValue(
        new Promise<Response>((resolve) => {
          finish = resolve;
        }),
      );
      const provider = setup();
      await signIn();
      const pending = provider.load();
      const session = TestBed.inject(SessionBoundary);
      if (change === 'logout') session.logout();
      if (change === 'replacement') await signIn(grant, '33333333-3333-4333-8333-333333333333');
      if (change === 'revocation') {
        readSession.mockResolvedValue({
          kind: 'verified',
          session: { ...session.state().session, grants: [] },
        });
        await session.revalidate();
      }
      finish(Response.json(payload));
      expect(await pending).toEqual({ status: 'denied' });
    },
  );

  it('withholds completed readiness when the current session no longer has the global health grant', async () => {
    const provider = setup();
    await signIn();
    const request = vi.fn()
      .mockResolvedValueOnce(Response.json(payload))
      .mockResolvedValueOnce(Response.json({ permission: 'system.health.read', moduleScope: null, allowed: false }));
    globalThis.fetch = request;
    expect(await provider.load()).toEqual({ status: 'denied' });
    expect(request.mock.calls[1][0]).toBe('https://api.example.invalid/api/v1/admin/access-control/me/permissions?permission=system.health.read');
  });

  it('keeps a ready response unavailable if the current permission cannot be verified', async () => {
    const provider = setup();
    await signIn();
    globalThis.fetch = vi.fn().mockResolvedValueOnce(Response.json(payload))
      .mockResolvedValueOnce(new Response(null, { status: 503 }));
    expect(await provider.load()).toEqual({ status: 'unavailable' });
  });
});

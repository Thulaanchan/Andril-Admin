import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BackendEndpoint } from '../backend-endpoint';
import { AUTH_PROVIDER, PERMISSION_CATALOG } from '../../services/auth/auth-provider';
import { PermissionGrant } from '../../models/permissions/permission';
import { SessionBoundary } from '../../state/session/session-boundary';
import { ADMIN_ACCESS_TOKEN } from './http-admin-review-provider';
import { HttpAiSafetyDecisionApi } from './http-ai-safety-decision-api';

const flagId = '11111111-1111-4111-8111-111111111111';
const decisionId = '22222222-2222-4222-8222-222222222222';
const sessionId = '33333333-3333-4333-8333-333333333333';
const subject = '44444444-4444-4444-8444-444444444444';
const token = 'aaa.bbb.ccc';
const time = '2026-12-09T08:00:00Z';
const decisionBody = {
  flagId,
  moduleScope: 'social',
  decisionStatus: 'ContentRemoved',
  decisionId,
  revision: 8,
  decidedAtUtc: time,
};
const detail = {
  flagId,
  moduleScope: 'social',
  stage: 'UserInput',
  contentDigest: 'hidden',
  evidenceRevision: 3,
  revision: 8,
  decisionStatus: 'ContentRemoved',
  decisionId,
  decidedAtUtc: time,
  createdAtUtc: '2026-12-08T08:00:00Z',
};

describe('HttpAiSafetyDecisionApi', () => {
  const originalFetch = globalThis.fetch;
  const readSession = vi.fn();

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.useRealTimers();
  });

  function setup(optedIn = true) {
    TestBed.resetTestingModule();
    readSession.mockResolvedValue({
      kind: 'verified',
      session: {
        subject,
        sessionId,
        expiresAt: Date.now() + 60_000,
        grants: [{ permission: 'safety.ai.review', module: 'social' }],
      },
    });
    TestBed.configureTestingModule({
      providers: [
        { provide: BackendEndpoint, useValue: {
          apiBaseUrl: 'https://api.example.invalid',
          healthVerified: true,
          adminBrowserConfig: { aiSafetyReviewEnabled: optedIn },
        } },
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
            { permission: 'safety.ai.review', moduleScoped: true },
            { permission: 'system.health.read', moduleScoped: false },
          ],
        },
        { provide: ADMIN_ACCESS_TOKEN, useValue: () => token },
      ],
    });
    return TestBed.inject(HttpAiSafetyDecisionApi);
  }

  async function signIn(grants: readonly PermissionGrant[] = [
    { permission: 'safety.ai.review', module: 'social' },
  ]) {
    readSession.mockResolvedValue({
      kind: 'verified',
      session: { subject, sessionId, expiresAt: Date.now() + 60_000, grants },
    });
    await TestBed.inject(SessionBoundary).signIn({ email: 'reviewer@example.invalid', password: 'synthetic' });
  }

  it('posts only the exact scoped decision and accepts a redacted fresh-read receipt', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(Response.json(decisionBody))
      .mockResolvedValueOnce(Response.json({ ...detail, contentDigest: 'must-not-escape' }));
    globalThis.fetch = fetchMock;
    const api = setup();
    await signIn();
    const result = await api.record({
      flagId,
      moduleScope: 'social',
      decisionStatus: 'ContentRemoved',
      expectedRevision: 7,
      decisionId,
    });
    expect(result).toEqual({
      kind: 'verified',
      receipt: { decisionStatus: 'ContentRemoved', revision: 8, decidedAtUtc: time },
    });
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toBe(`https://api.example.invalid/api/v1/admin/ai-safety/flags/${flagId}/decisions`);
    expect(init.method).toBe('POST');
    expect(new Headers(init.headers).get('Idempotency-Key')).toBe(decisionId);
    expect(JSON.parse(String(init.body))).toEqual({
      moduleScope: 'social',
      decisionId,
      decisionStatus: 'ContentRemoved',
      expectedRevision: 7,
    });
    expect(String(fetchMock.mock.calls[1][0])).toBe(
      `https://api.example.invalid/api/v1/admin/ai-safety/flags/${flagId}?moduleScope=social`,
    );
    expect(JSON.stringify(result)).not.toContain('must-not-escape');
  });

  it('denies missing opt-in, missing grant, foreign scope and unsupported decisions before HTTP', async () => {
    const fetchMock = vi.fn();
    globalThis.fetch = fetchMock;
    const api = setup(false);
    await signIn();
    expect(api.enabled).toBe(false);
    expect((await api.record({ flagId, moduleScope: 'social', decisionStatus: 'Cleared', expectedRevision: 7, decisionId })).kind).toBe('unavailable');

    TestBed.resetTestingModule();
    const scopedApi = setup();
    await signIn([{ permission: 'safety.ai.review', module: 'social' }]);
    expect((await scopedApi.record({ flagId, moduleScope: 'hobbies', decisionStatus: 'Cleared', expectedRevision: 7, decisionId })).kind).toBe('denied');
    expect((await scopedApi.record({ flagId, moduleScope: 'social', decisionStatus: 'Unknown' as never, expectedRevision: 7, decisionId })).kind).toBe('denied');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([401, 403])('maps server denial %s to a safe denied result', async (status) => {
    globalThis.fetch = vi.fn().mockResolvedValue(new Response(null, { status }));
    const api = setup();
    await signIn();
    expect(await api.record({ flagId, moduleScope: 'social', decisionStatus: 'Cleared', expectedRevision: 7, decisionId })).toEqual({ kind: 'denied' });
  });

  it('returns conflict for a stale revision and does not present the server body', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(Response.json({ error: 'private-current-status' }, { status: 409 }));
    const api = setup();
    await signIn();
    expect(await api.record({ flagId, moduleScope: 'social', decisionStatus: 'Cleared', expectedRevision: 7, decisionId })).toEqual({ kind: 'conflict' });
  });

  it('keeps the Admin decision adapter Social-only even with a verified foreign-module grant', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 403 }));
    globalThis.fetch = fetchMock;
    const api = setup();
    await signIn([{ permission: 'safety.ai.review', module: 'hobbies' }]);
    expect(await api.record({ flagId, moduleScope: 'hobbies', decisionStatus: 'Cleared', expectedRevision: 7, decisionId }))
      .toEqual({ kind: 'denied' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    { ...decisionBody, flagId: '55555555-5555-4555-8555-555555555555' },
    { ...decisionBody, moduleScope: 'learning' },
    { ...decisionBody, decisionStatus: 'Escalated' },
    { ...decisionBody, decisionId: '55555555-5555-4555-8555-555555555555' },
    { ...decisionBody, revision: 9 },
    { ...decisionBody, decidedAtUtc: '2026-02-30T08:00:00Z' },
  ])('withholds malformed or substituted POST receipts', async (response) => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json(response));
    globalThis.fetch = fetchMock;
    const api = setup();
    await signIn();
    expect(await api.record({ flagId, moduleScope: 'social', decisionStatus: 'ContentRemoved', expectedRevision: 7, decisionId })).toEqual({ kind: 'unavailable' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('requires a matching fresh detail read before showing a decision receipt', async () => {
    globalThis.fetch = vi.fn()
      .mockResolvedValueOnce(Response.json(decisionBody))
      .mockResolvedValueOnce(Response.json({ ...detail, revision: 9 }));
    const api = setup();
    await signIn();
    expect(await api.record({ flagId, moduleScope: 'social', decisionStatus: 'ContentRemoved', expectedRevision: 7, decisionId })).toEqual({ kind: 'unavailable' });
  });

  it('discards a successful-looking POST response after local session revocation', async () => {
    let complete!: (response: Response) => void;
    const fetchMock = vi.fn().mockReturnValue(new Promise<Response>((resolve) => { complete = resolve; }));
    globalThis.fetch = fetchMock;
    const api = setup();
    await signIn();
    const pending = api.record({ flagId, moduleScope: 'social', decisionStatus: 'ContentRemoved', expectedRevision: 7, decisionId });
    TestBed.inject(SessionBoundary).logout();
    complete(Response.json(decisionBody));
    expect(await pending).toEqual({ kind: 'denied' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('withholds the receipt if reviewer permission is revoked during the fresh read', async () => {
    let complete!: (response: Response) => void;
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(Response.json(decisionBody))
      .mockImplementationOnce(() => new Promise<Response>((resolve) => { complete = resolve; }));
    globalThis.fetch = fetchMock;
    const api = setup();
    const healthGrant = { permission: 'system.health.read' };
    await signIn([{ permission: 'safety.ai.review', module: 'social' }, healthGrant]);
    const session = TestBed.inject(SessionBoundary);
    const pending = api.record({ flagId, moduleScope: 'social', decisionStatus: 'ContentRemoved', expectedRevision: 7, decisionId });
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    readSession.mockResolvedValue({
      kind: 'verified', session: { subject, sessionId, expiresAt: Date.now() + 60_000, grants: [healthGrant] },
    });
    expect(await session.revalidate()).toBe(true);
    expect(session.allows('safety.ai.review', 'social')).toBe(false);
    complete(Response.json(detail));
    expect(await pending).toEqual({ kind: 'denied' });
  });

  it('sends no decision when the local session has expired', async () => {
    vi.useFakeTimers();
    const api = setup();
    const fetchMock = vi.fn();
    globalThis.fetch = fetchMock;
    await signIn();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(await api.record({ flagId, moduleScope: 'social', decisionStatus: 'ContentRemoved', expectedRevision: 7, decisionId }))
      .toEqual({ kind: 'denied' });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

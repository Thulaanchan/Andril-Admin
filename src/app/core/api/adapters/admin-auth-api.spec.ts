import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BackendEndpoint } from '../backend-endpoint';
import { AdminAuthApi } from './admin-auth-api';

const sessionId = 'c089a298-06cb-4f48-8eb2-be19eee96f84';
const requestId = 'e710d125-82e4-4a61-89c7-eec3ac93c683';
const bearer = 'synthetic.test.bearer';
const origin = 'https://acceptance.example.invalid';
const record = { sessionId, valid: true, validUntilUtc: null, checkpoint: 'verified', revision: 7 };
const reply = (value: unknown, status = 200) => Response.json(value, { status });

describe('Admin authentication endpoint contracts', () => {
  let api: AdminAuthApi;
  let endpoint: { apiBaseUrl: string | null };
  const request = vi.fn<typeof fetch>();

  beforeEach(() => {
    request.mockReset();
    vi.stubGlobal('fetch', request);
    endpoint = { apiBaseUrl: origin };
    TestBed.configureTestingModule({ providers: [{ provide: BackendEndpoint, useValue: endpoint }] });
    api = TestBed.inject(AdminAuthApi);
  });
  afterEach(() => vi.unstubAllGlobals());

  it('keeps the transport inactive until a backend origin is configured', async () => {
    endpoint.apiBaseUrl = null;
    expect(await api.currentSession(bearer, sessionId)).toEqual({ kind: 'unavailable' });
    expect(request).not.toHaveBeenCalled();
  });

  it('binds current standing to the same provider session and protects bearer transport', async () => {
    request.mockResolvedValueOnce(reply(record));
    expect(await api.currentSession(bearer, sessionId)).toEqual({
      kind: 'verified', value: { sessionId, validUntil: null, revision: 7 },
    });
    const [url, options] = request.mock.calls[0];
    expect(url).toBe(origin + '/api/v1/account/sessions/current');
    expect(options).toMatchObject({ method: 'GET', credentials: 'omit', redirect: 'error', cache: 'no-store' });
    expect(new Headers(options?.headers).get('Authorization')).toBe('Bearer ' + bearer);
  });

  it.each([
    { ...record, valid: false },
    { ...record, sessionId: requestId },
    { ...record, validUntilUtc: '2000-01-01T00:00:00Z' },
  ])('denies a revoked, substituted or expired session', async (body) => {
    request.mockResolvedValueOnce(reply(body));
    expect(await api.currentSession(bearer, sessionId)).toEqual({ kind: 'denied' });
  });

  it('binds the server decision to the requested permission and exact module', async () => {
    const permission = 'safety.ai.review';
    request
      .mockResolvedValueOnce(reply({ permission, moduleScope: 'learning', allowed: true }))
      .mockResolvedValueOnce(reply({ permission, moduleScope: 'learning', allowed: false }))
      .mockResolvedValueOnce(reply({ permission, moduleScope: 'social', allowed: true }))
      .mockResolvedValueOnce(reply({}, 400));
    expect(await api.permission(bearer, permission, 'learning')).toEqual({ kind: 'verified', value: true });
    expect(await api.permission(bearer, permission, 'learning')).toEqual({ kind: 'verified', value: false });
    expect(await api.permission(bearer, permission, 'learning')).toEqual({ kind: 'unavailable' });
    expect(await api.permission(bearer, 'unknown.permission')).toEqual({ kind: 'denied' });
    expect(request.mock.calls[0][0]).toBe(origin + '/api/v1/admin/access-control/me/permissions?permission=safety.ai.review&moduleScope=learning');
  });

  it('uses the authenticated transport for both fixed read endpoints and minimizes audit data', async () => {
    const at = '2026-12-07T03:10:00Z';
    request.mockResolvedValueOnce(reply({ status: 'ready', checkedAtUtc: at, modules: ['social'] }))
      .mockResolvedValueOnce(reply({ entries: [{
        permission: 'safety.ai.review', moduleScope: 'social', operation: 'Revoke', recordedAtUtc: at,
        intentHash: 'A'.repeat(64), subjectId: requestId, operatorSubjectId: sessionId, requestKey: requestId, resultingRevision: 2,
      }] }));
    const signal = new AbortController().signal;
    expect(await api.read(bearer, 'health', signal)).toEqual({
      kind: 'ready', health: { checkedAtUtc: at, modules: ['social'] },
    });
    expect(await api.read(bearer, 'grantAudit', signal)).toEqual({
      kind: 'ready', entries: [{ permission: 'safety.ai.review', moduleScope: 'social',
        operation: 'Revoke', recordedAtUtc: at }],
    });
    expect(request.mock.calls.map(([url]) => url)).toEqual([
      origin + '/api/v1/admin/system/health', origin + '/api/v1/admin/access-control/audit',
    ]);
    for (const [, options] of request.mock.calls) {
      expect(options).toMatchObject({ method: 'GET', credentials: 'omit', redirect: 'error', cache: 'no-store' });
      expect(new Headers(options?.headers).get('Authorization')).toBe('Bearer ' + bearer);
    }
  });

  it('distinguishes read denial, empty data and malformed or failing responses', async () => {
    const signal = new AbortController().signal;
    request.mockResolvedValueOnce(reply({ message: 'hidden' }, 401))
      .mockResolvedValueOnce(reply({}, 403)).mockResolvedValueOnce(reply({}, 503))
      .mockResolvedValueOnce(reply({ entries: [] }))
      .mockResolvedValueOnce(reply({ entries: [{ operation: 'Other' }] }));
    for (const kind of ['unauthorized', 'forbidden', 'unavailable', 'empty', 'invalid-response'])
      expect(await api.read(bearer, 'grantAudit', signal)).toEqual({ kind });
    expect(await api.read('', 'health', signal)).toEqual({ kind: 'unavailable' });
    expect(request).toHaveBeenCalledTimes(5);
  });

  const auditEntry = {
    requestKey: requestId, subjectId: requestId, operatorSubjectId: sessionId,
    intentHash: 'A'.repeat(64), resultingRevision: 1, operation: 'Grant',
    permission: 'admin.grant.issue', moduleScope: null, recordedAtUtc: '2026-12-07T03:10:00.123456+00:00',
  };

  it('accepts a global Grant while dropping all correlation and identity fields', async () => {
    request.mockResolvedValueOnce(reply({entries: [{ ...auditEntry, token: 'private token' }]}));
    expect(await api.read(bearer, 'grantAudit', new AbortController().signal)).toEqual({
      kind: 'ready', entries: [{ permission: auditEntry.permission, moduleScope: null,
        operation: 'Grant', recordedAtUtc: auditEntry.recordedAtUtc }],
    });
  });

  it.each([
    {requestKey: null}, {subjectId: 'malformed'}, {operatorSubjectId: undefined},
    {resultingRevision: 0}, {intentHash: 'invalid'}, {operation: 'Update'},
    {permission: 'unknown.permission'}, {recordedAtUtc: '2026-02-30T03:10:00Z'},
    {recordedAtUtc: '2026-12-07T03:10:00+01:00'}, {moduleScope: undefined},
    {permission: 'admin.audit.read', moduleScope: 'social'},
    {permission: 'moderation.case.read', moduleScope: null},
    {permission: 'hobbies.map.moderation', moduleScope: 'social'},
  ])('rejects a batch containing a malformed audit row %j', async (override) => {
    request.mockResolvedValueOnce(reply({entries:[auditEntry, {
      ...auditEntry, requestKey: sessionId, ...override,
    }]}));
    expect(await api.read(bearer, 'grantAudit', new AbortController().signal))
      .toEqual({kind: 'invalid-response'});
  });

  it('rejects malformed JSON, duplicate record keys and an oversized audit window', async () => {
    request.mockResolvedValueOnce(new Response('internal details', { status: 200 }))
      .mockResolvedValueOnce(reply({entries: [auditEntry, {...auditEntry, requestKey: requestId.toUpperCase()}]}))
      .mockResolvedValueOnce(reply({entries: Array(101).fill(auditEntry)}));
    for (let index = 0; index < 3; index++) {
      expect(await api.read(bearer, 'grantAudit', new AbortController().signal))
        .toEqual({kind: 'invalid-response'});
    }
  });
  it.each([
    { status: 'degraded', checkedAtUtc: '2026-12-07T03:10:00Z', modules: [] },
    { status: 'ready', checkedAtUtc: '2026-02-30T03:10:00Z', modules: [] },
    { status: 'ready', checkedAtUtc: '2026-12-07T03:10:00Z', modules: ['unknown'] },
    { status: 'ready' },
    null,
  ])('distinguishes malformed health payloads from transport failure %j', async (value) => {
    request.mockResolvedValueOnce(reply(value)).mockResolvedValueOnce(reply({}, 503));
    const signal = new AbortController().signal;
    expect(await api.read(bearer, 'health', signal)).toEqual({kind: 'invalid-response'});
    expect(await api.read(bearer, 'health', signal)).toEqual({kind: 'unavailable'});
  });
  it('requires a matching revisioned revocation receipt', async () => {
    const session = { sessionId, validUntil: null, revision: 7 };
    request.mockResolvedValueOnce(reply({ sessionId, operation: 'revoke', revision: 8 }));
    expect(await api.revoke(bearer, session, requestId)).toEqual({ kind: 'verified', value: true });
    const [url, options] = request.mock.calls[0];
    expect(url).toBe(origin + '/api/v1/account/sessions/revoke');
    expect(options?.method).toBe('POST');
    expect(new Headers(options?.headers).get('Idempotency-Key')).toBe(requestId);
    expect(JSON.parse(String(options?.body))).toEqual({ expectedRevision: 7, operation: 'revoke' });
    request.mockResolvedValueOnce(reply({ sessionId: requestId, operation: 'revoke', revision: 8 }));
    expect(await api.revoke(bearer, session, requestId)).toEqual({ kind: 'unavailable' });
  });

  it('fails closed on missing MFA, provider failure, and rate limits', async () => {
    request.mockResolvedValueOnce(reply({}, 403)).mockRejectedValueOnce(new Error('network')).mockResolvedValueOnce(reply({}, 429));
    expect(await api.currentSession(bearer, sessionId)).toEqual({ kind: 'denied' });
    expect(await api.currentSession(bearer, sessionId)).toEqual({ kind: 'unavailable' });
    expect(await api.currentSession(bearer, sessionId)).toEqual({ kind: 'unavailable' });
  });

  it('synchronizes a trusted provider session with an empty POST and validates the revision', async () => {
    request.mockResolvedValueOnce(reply({ revision: 9 }));
    expect(await api.synchronizeSession(bearer)).toEqual({ kind: 'verified', value: 9 });
    const [url, options] = request.mock.calls[0];
    expect(url).toBe(origin + '/api/v1/account/sessions/synchronize');
    expect(options).toMatchObject({ method: 'POST', body: undefined, credentials: 'omit', redirect: 'error', cache: 'no-store' });
    const headers = new Headers(options?.headers);
    expect(headers.get('Authorization')).toBe('Bearer ' + bearer);
    expect(headers.get('Content-Type')).toBeNull();

    request.mockResolvedValueOnce(reply({ revision: 0 }));
    expect(await api.synchronizeSession(bearer)).toEqual({ kind: 'unavailable' });
    request.mockResolvedValueOnce(reply({}, 401));
    expect(await api.synchronizeSession(bearer)).toEqual({ kind: 'denied' });
  });
});

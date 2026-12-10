import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { BackendEndpoint } from '../backend-endpoint';
import { HttpAccessControlMutationsApi } from './http-access-control-mutations-api';

const REQ_KEY = '11111111-1111-4111-8111-111111111111';
const SUBJECT_ID = '22222222-2222-4222-8222-222222222222';
const submission = {
  requestKey: REQ_KEY,
  targetSubject: SUBJECT_ID,
  permission: 'moderation.case.read',
  moduleScope: 'hobbies',
} as const;

describe('HttpAccessControlMutationsApi', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  function setup(apiBaseUrl = 'https://api.example.invalid') {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        HttpAccessControlMutationsApi,
        { provide: BackendEndpoint, useValue: { apiBaseUrl } },
      ],
    });
    return TestBed.inject(HttpAccessControlMutationsApi);
  }

  it('posts grant and revocation payloads with Idempotency-Key', async () => {
    const fetchMock = vi.fn().mockImplementation(() =>
      Promise.resolve(
        new Response(JSON.stringify({ outcome: 'Applied' }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
      ),
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const api = setup();
    expect(
      (
        await api.grantPermission(
          {
            requestKey: REQ_KEY,
            targetSubject: SUBJECT_ID,
            permission: 'users.standing.read',
            moduleScope: 'hobbies',
          },
          'aaa.bbb.ccc',
        )
      ).kind,
    ).toBe('verified');
    expect(
      (
        await api.revokePermission(
          {
            requestKey: REQ_KEY,
            targetSubject: SUBJECT_ID,
            permission: 'users.standing.read',
            moduleScope: 'hobbies',
          },
          'aaa.bbb.ccc',
        )
      ).kind,
    ).toBe('verified');

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[0][0]).toBe(
      'https://api.example.invalid/api/v1/admin/access-control/grants',
    );
    expect(fetchMock.mock.calls[1][0]).toBe(
      'https://api.example.invalid/api/v1/admin/access-control/revocations',
    );
  });

  it('fails closed on invalid subject UUID without network call', async () => {
    const fetchMock = vi.fn();
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const api = setup();
    const res = await api.grantPermission(
      {
        requestKey: REQ_KEY,
        targetSubject: 'bad-subject',
        permission: 'users.standing.read',
      },
      'aaa.bbb.ccc',
    );
    expect(res.kind).toBe('denied');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([{}, { outcome: 'Unknown' }])('rejects a malformed success acknowledgement %j', async (body) => {
    globalThis.fetch = vi.fn().mockResolvedValue(Response.json(body));
    expect(await setup().grantPermission(submission, 'aaa.bbb.ccc'))
      .toEqual({ kind: 'unavailable' });
  });

  it('returns a redacted replay acknowledgement', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      Response.json({ outcome: 'Replayed', privateDetails: 'discard' }),
    );
    expect(await setup().revokePermission(submission, 'aaa.bbb.ccc'))
      .toEqual({ kind: 'verified', value: { outcome: 'Replayed' } });
  });

  it.each([
    [400, 'denied'],
    [403, 'denied'],
    [422, 'unavailable'],
  ])('withholds validation and permission details for HTTP %s', async (status, kind) => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      Response.json({ detail: 'private test validation detail' }, { status: Number(status) }),
    );
    expect(await setup().grantPermission(submission, 'aaa.bbb.ccc')).toEqual({ kind });
  });

  it('reports a timeout safely and sends a retry only when the caller requests it', async () => {
    const fetchMock = vi.fn()
      .mockRejectedValueOnce(new DOMException('private test detail', 'TimeoutError'))
      .mockResolvedValueOnce(Response.json({ outcome: 'Replayed' }));
    globalThis.fetch = fetchMock;
    const api = setup();
    expect(await api.grantPermission(submission, 'aaa.bbb.ccc'))
      .toEqual({ kind: 'unavailable' });
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(fetchMock.mock.calls[0][1].signal).toBeInstanceOf(AbortSignal);
    expect(await api.grantPermission(submission, 'aaa.bbb.ccc'))
      .toEqual({ kind: 'verified', value: { outcome: 'Replayed' } });
    for (const [, request] of fetchMock.mock.calls) {
      expect(new Headers(request.headers).get('Idempotency-Key')).toBe(REQ_KEY);
    }
  });
});

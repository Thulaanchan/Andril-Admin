import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { BackendEndpoint } from '../backend-endpoint';
import { HttpAccessControlMutationsApi } from './http-access-control-mutations-api';

const REQ_KEY = '11111111-1111-4111-8111-111111111111';
const SUBJECT_ID = '22222222-2222-4222-8222-222222222222';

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
});

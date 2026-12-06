import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { BackendEndpoint } from '../backend-endpoint';
import { HttpEconomyReconciliationApi } from './http-economy-reconciliation-api';

describe('HttpEconomyReconciliationApi', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  function setup(apiBaseUrl = 'https://api.example.invalid') {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        HttpEconomyReconciliationApi,
        { provide: BackendEndpoint, useValue: { apiBaseUrl } },
      ],
    });
    return TestBed.inject(HttpEconomyReconciliationApi);
  }

  it('fetches economy reconciliation with bounded pagination', async () => {
    const fetchMock = vi.fn().mockImplementation(() =>
      Promise.resolve(
        new Response(JSON.stringify({ entries: [] }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
      ),
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const api = setup();
    const res = await api.readReconciliation('aaa.bbb.ccc', {
      limit: 10,
      offset: 20,
    });
    expect(res.kind).toBe('verified');
    expect(fetchMock.mock.calls[0][0]).toBe(
      'https://api.example.invalid/api/v1/economy/reconciliation?limit=10&offset=20',
    );
  });

  it('fails closed on invalid pagination bounds without network call', async () => {
    const fetchMock = vi.fn();
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const api = setup();
    const res = await api.readReconciliation('aaa.bbb.ccc', {
      limit: 0,
      offset: -1,
    });
    expect(res.kind).toBe('denied');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { BackendEndpoint } from '../backend-endpoint';
import { HttpLearningCatalogueAdminApi } from './http-learning-catalogue-admin-api';

const REV_ID = '11111111-1111-4111-8111-111111111111';
const CAT_ID = '22222222-2222-4222-8222-222222222222';
const SKILL_ID = '33333333-3333-4333-8333-333333333333';
const IDEM_KEY = '44444444-4444-4444-8444-444444444444';

describe('HttpLearningCatalogueAdminApi', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  function setup(apiBaseUrl = 'https://api.example.invalid') {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        HttpLearningCatalogueAdminApi,
        { provide: BackendEndpoint, useValue: { apiBaseUrl } },
      ],
    });
    return TestBed.inject(HttpLearningCatalogueAdminApi);
  }

  it('publishes learning catalogue with Idempotency-Key', async () => {
    const fetchMock = vi.fn().mockImplementation(() =>
      Promise.resolve(
        new Response(JSON.stringify({ revision: REV_ID }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
      ),
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const api = setup();
    const res = await api.publishCatalogue(
      {
        revision: REV_ID,
        approvalReference: 'PROD-APPROVAL-001',
        categories: [{ categoryId: CAT_ID, name: 'Engineering' }],
        skills: [
          {
            skillId: SKILL_ID,
            categoryId: CAT_ID,
            name: 'Dart',
            approved: true,
            status: 1,
          },
        ],
      },
      IDEM_KEY,
      'aaa.bbb.ccc',
    );
    expect(res.kind).toBe('verified');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe(
      'https://api.example.invalid/api/v1/admin/learning/catalogue/publications',
    );
  });

  it('fails closed on invalid idempotency key or empty approvalReference', async () => {
    const fetchMock = vi.fn();
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const api = setup();
    const res = await api.publishCatalogue(
      {
        revision: REV_ID,
        approvalReference: '  ',
        categories: [],
        skills: [],
      },
      'bad-key',
      'aaa.bbb.ccc',
    );
    expect(res.kind).toBe('denied');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

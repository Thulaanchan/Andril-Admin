import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { BackendEndpoint } from '../backend-endpoint';
import { HttpModerationActionsApi } from './http-moderation-actions-api';

const CASE_ID = '11111111-1111-4111-8111-111111111111';
const DECISION_ID = '22222222-2222-4222-8222-222222222222';
const FLAG_ID = '33333333-3333-4333-8333-333333333333';

describe('HttpModerationActionsApi', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  function setup(apiBaseUrl = 'https://api.example.invalid') {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        HttpModerationActionsApi,
        { provide: BackendEndpoint, useValue: { apiBaseUrl } },
      ],
    });
    return TestBed.inject(HttpModerationActionsApi);
  }

  it('posts moderation case assignment, decision, and AI safety flag decision', async () => {
    const fetchMock = vi.fn().mockImplementation(() =>
      Promise.resolve(
        new Response(JSON.stringify({ status: 'recorded' }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
      ),
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const api = setup();
    expect(
      (await api.assignCase(CASE_ID, { moduleScope: 'social' }, 'aaa.bbb.ccc')).kind,
    ).toBe('verified');
    expect(
      (
        await api.recordCaseDecision(
          CASE_ID,
          { decisionId: DECISION_ID, moduleScope: 'social', decisionKind: 1 },
          'aaa.bbb.ccc',
        )
      ).kind,
    ).toBe('verified');
    expect(
      (
        await api.recordAiSafetyDecision(
          FLAG_ID,
          { decisionId: DECISION_ID, moduleScope: 'hobbies', outcome: 'dismissed' },
          'aaa.bbb.ccc',
        )
      ).kind,
    ).toBe('verified');

    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(fetchMock.mock.calls[0][0]).toBe(
      `https://api.example.invalid/api/v1/moderation/cases/${CASE_ID}/assign`,
    );
    expect(fetchMock.mock.calls[1][0]).toBe(
      `https://api.example.invalid/api/v1/moderation/cases/${CASE_ID}/decisions`,
    );
    expect(fetchMock.mock.calls[2][0]).toBe(
      `https://api.example.invalid/api/v1/admin/ai-safety/flags/${FLAG_ID}/decisions`,
    );
  });

  it('fails closed on invalid identifiers without issuing network calls', async () => {
    const fetchMock = vi.fn();
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const api = setup();
    const res = await api.inspectEvidence(
      'invalid',
      { moduleScope: 'social' },
      'aaa.bbb.ccc',
    );
    expect(res.kind).toBe('denied');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

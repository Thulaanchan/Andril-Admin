import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { BackendEndpoint } from '../backend-endpoint';
import { HttpMapModerationApi } from './http-map-moderation-api';

const ATTRACTION_ID = '11111111-1111-4111-8111-111111111111';
const CONTRIBUTION_ID = '22222222-2222-4222-8222-222222222222';
const DECISION_ID = '33333333-3333-4333-8333-333333333333';
const decision = { decisionId: DECISION_ID, action: 1, expectedRevision: 1 } as const;
const pendingRecord = {
  scope: { attractionId: ATTRACTION_ID, contributionId: CONTRIBUTION_ID }, isPending: true, revision: 1,
};

describe('HttpMapModerationApi', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  function setup(apiBaseUrl = 'https://api.example.invalid') {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        HttpMapModerationApi,
        { provide: BackendEndpoint, useValue: { apiBaseUrl } },
      ],
    });
    return TestBed.inject(HttpMapModerationApi);
  }

  it('reads pending contribution and posts moderation decision', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ ...pendingRecord, ownerHobbiesModuleProfileId: DECISION_ID,
          mediaUrl: 'https://example.invalid/private-fixture', reward: { points: 999 } }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ outcome: 'Applied', privateField: 'omit' }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
      );
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const api = setup();
    const pending = await api.getPendingContribution(
      ATTRACTION_ID,
      CONTRIBUTION_ID,
      'aaa.bbb.ccc',
    );
    expect(pending).toEqual({ kind: 'verified', value: pendingRecord });

    const decided = await api.decideContribution(
      ATTRACTION_ID,
      CONTRIBUTION_ID,
      decision,
      'aaa.bbb.ccc',
    );
    expect(decided).toEqual({ kind: 'verified', value: { outcome: 'Applied' } });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[0][0]).toBe(
      `https://api.example.invalid/api/v1/hobbies/map/moderation/attractions/${ATTRACTION_ID}/contributions/${CONTRIBUTION_ID}/pending`,
    );
    expect(fetchMock.mock.calls[1][0]).toBe(
      `https://api.example.invalid/api/v1/hobbies/map/moderation/attractions/${ATTRACTION_ID}/contributions/${CONTRIBUTION_ID}/decide`,
    );
  });

  it.each([
    { isPending: false }, { revision: '1' }, { scope: { ...pendingRecord.scope, contributionId: DECISION_ID } },
  ])('withholds invalid, non-pending or substituted lookup results %j', async (override) => {
    globalThis.fetch = vi.fn().mockResolvedValue(Response.json({ ...pendingRecord, ...override }));
    expect(await setup().getPendingContribution(ATTRACTION_ID, CONTRIBUTION_ID, 'aaa.bbb.ccc'))
      .toEqual({ kind: 'unavailable' });
  });

  it.each([
    [409, 'conflict'],
    [422, 'ineligible'],
  ] as const)('maps HTTP %s without exposing the response body', async (status, kind) => {
    globalThis.fetch = vi.fn().mockResolvedValue(new Response('private error', { status }));
    expect(
      await setup().decideContribution(ATTRACTION_ID, CONTRIBUTION_ID, decision, 'aaa.bbb.ccc'),
    ).toEqual({ kind });
  });

  it.each([{}, { outcome: 'Approved' }])('rejects an unrecognized result %j', async (body) => {
    globalThis.fetch = vi.fn().mockResolvedValue(Response.json(body));
    expect(
      await setup().decideContribution(ATTRACTION_ID, CONTRIBUTION_ID, decision, 'aaa.bbb.ccc'),
    ).toEqual({ kind: 'unavailable' });
  });

  it('accepts the verified replay acknowledgement', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(Response.json({ outcome: 'Replay' }));
    expect(
      await setup().decideContribution(ATTRACTION_ID, CONTRIBUTION_ID, decision, 'aaa.bbb.ccc'),
    ).toEqual({ kind: 'verified', value: { outcome: 'Replay' } });
  });

  it('fails closed on invalid UUIDs without issuing network calls', async () => {
    const fetchMock = vi.fn();
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const api = setup();
    const result = await api.changeAttractionLifecycle(
      'not-a-uuid',
      { requestId: DECISION_ID, isActive: false, expectedVersion: 1 },
      'aaa.bbb.ccc',
    );
    expect(result.kind).toBe('denied');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('never sends an empty decision ID or an unsupported action', async () => {
    const fetchMock = vi.fn();
    globalThis.fetch = fetchMock;
    const api = setup();
    for (const payload of [
      { ...decision, decisionId: '00000000-0000-0000-0000-000000000000' },
      { ...decision, action: 3 as never },
    ]) {
      expect(await api.decideContribution(ATTRACTION_ID, CONTRIBUTION_ID, payload, 'aaa.bbb.ccc'))
        .toEqual({ kind: 'denied' });
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

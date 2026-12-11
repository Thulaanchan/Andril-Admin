import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { BackendEndpoint } from '../backend-endpoint';
import { CaseDecisionKind, HttpModerationActionsApi } from './http-moderation-actions-api';

const caseId = '11111111-1111-4111-8111-111111111111';
const decisionId = '22222222-2222-4222-8222-222222222222';
const record = { caseId, moduleScope: 'social' } as const;
const command = {
  decisionId,
  decisionKind: 4,
  expectedCaseRevision: 7,
  expectedAssignmentRevision: 2,
  expectedEvidenceRevision: 3,
} as const;
const receipt = {
  caseId,
  moduleScope: 'social',
  caseRevision: 8,
  decisionKind: 'Escalated',
  decidedAtUtc: '2026-12-01T00:00:00.123456Z',
} as const;
const response = {
  ...receipt,
  state: 'Decided',
  accountId: 'private-account',
  evidence: 'private-details',
};
const queuedCase = {
  caseId,
  sourceReportId: decisionId,
  moduleScope: 'social',
  state: 'Open',
  caseRevision: 1,
  assignmentRevision: 1,
  evidenceRevision: 1,
  assignedReviewerAccountId: null,
  decisionKind: null,
  decidedAtUtc: null,
};
const token = 'aaa.bbb.ccc';

describe('HttpModerationActionsApi', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  function setup(queueEnabled = true) {
    TestBed.configureTestingModule({
      providers: [
        {
          provide: BackendEndpoint,
          useValue: {
            apiBaseUrl: 'https://api.example.invalid',
            healthVerified: true,
            adminBrowserConfig: queueEnabled ? { moderationCaseQueueEnabled: true } : {},
          },
        },
      ],
    });
    return TestBed.inject(HttpModerationActionsApi);
  }

  it('does not request queue data without a deployment opt-in', async () => {
    const fetchMock = vi.fn();
    globalThis.fetch = fetchMock;
    expect(await setup(false).listCases('social', token)).toEqual({ kind: 'unavailable' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('keeps case writes unavailable without the approved moderation deployment opt-in', async () => {
    const fetchMock = vi.fn().mockImplementation(() => Promise.resolve(Response.json(response)));
    globalThis.fetch = fetchMock;
    const api = setup(false);
    expect(await api.recordCaseDecision(record, command, token)).toEqual({ kind: 'unavailable' });
    expect(await api.assignCase(record, {
      assigneeReviewerAccountId: decisionId, expectedCaseRevision: 7, expectedAssignmentRevision: 2,
    }, token)).toEqual({ kind: 'unavailable' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rejects a non-string queue state even when it stringifies to a known case state', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(Response.json({ cases: [{ ...queuedCase, state: ['Open'] }] }));
    expect(await setup().listCases('social', token)).toEqual({ kind: 'unavailable' });
  });

  it.each(['learning', undefined])('rejects a decision receipt with scope %s', async (scope) => {
    globalThis.fetch = vi.fn().mockResolvedValue(Response.json({ ...response, moduleScope: scope }));
    expect(await setup().recordCaseDecision(record, command, token)).toEqual({
      kind: 'unavailable',
    });
  });

  it('rejects a receipt for another module before requesting confirmation', async () => {
    const fetchMock = vi.fn();
    globalThis.fetch = fetchMock;
    expect(
      await setup().verifyCaseReceipt(record, { ...receipt, moduleScope: 'learning' }, token),
    ).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('verifies a reviewer assignment only against matching fresh scoped case state', async () => {
    const assignment = { caseId, caseRevision: 8, assignmentRevision: 3 };
    const assigned = { ...assignment, moduleScope: 'social', state: 'Assigned', assignedReviewerAccountId: decisionId };
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(Response.json(assigned))
      .mockResolvedValueOnce(Response.json({ ...assigned, moduleScope: 'learning' }))
      .mockResolvedValueOnce(Response.json({ ...assigned, assignedReviewerAccountId: caseId }))
      .mockResolvedValueOnce(Response.json({ ...assigned, assignmentRevision: 2 }));
    globalThis.fetch = fetchMock;
    const api = setup();
    expect(await api.verifyCaseAssignment(record, decisionId, assignment, token)).toBe(true);
    for (let i = 0; i < 3; i++) {
      expect(await api.verifyCaseAssignment(record, decisionId, assignment, token)).toBe(false);
    }
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual(Array(4).fill(
      `https://api.example.invalid/api/v1/moderation/cases/${caseId}?moduleScope=social`,
    ));
  });

  it('reads bounded module metadata from the verified queue contract', async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ cases: [queuedCase] }));
    globalThis.fetch = fetchMock;
    const result = await setup().listCases('social', token, 25);
    expect(result).toEqual({ kind: 'verified', value: [queuedCase] });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(
      'https://api.example.invalid/api/v1/moderation/cases?moduleScope=social&limit=25',
    );
    expect(init.method).toBe('GET');
    expect(new Headers(init.headers).get('Authorization')).toBe('Bearer ' + token);
  });

  it.each([
    { moduleScope: 'learning' },
    { caseId: 'invalid' },
    { extraPrivateField: 'should not render' },
    { caseRevision: 0 },
  ])('rejects substituted, malformed or extra queue fields %j', async (override) => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValue(Response.json({ cases: [{ ...queuedCase, ...override }] }));
    expect(await setup().listCases('social', token)).toEqual({ kind: 'unavailable' });
  });

  it('rejects invalid scopes, limits, and oversized queue responses before use', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(Response.json({ cases: Array(26).fill(queuedCase) }));
    globalThis.fetch = fetchMock;
    const api = setup();
    expect(await api.listCases('social', token, 51)).toEqual({ kind: 'denied' });
    expect(await api.listCases('invalid' as never, token)).toEqual({ kind: 'denied' });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(await api.listCases('social', token, 25)).toEqual({ kind: 'unavailable' });
  });

  it.each([
    [401, 'denied'],
    [403, 'denied'],
    [503, 'unavailable'],
  ] as const)('maps queue HTTP %s to a safe %s state', async (status, expected) => {
    globalThis.fetch = vi.fn().mockResolvedValue(new Response('private error', { status }));
    expect(await setup().listCases('social', token)).toEqual({ kind: expected });
  });

  it('posts exact verified case decision fields and validates a redacted receipt against a scoped read', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(Response.json(response))
      .mockResolvedValueOnce(Response.json(response));
    globalThis.fetch = fetchMock;
    const api = setup();
    const result = await api.recordCaseDecision(record, command, token);
    expect(result).toEqual({ kind: 'verified', value: receipt });
    expect(fetchMock.mock.calls[0][0]).toBe(
      `https://api.example.invalid/api/v1/moderation/cases/${caseId}/decisions`,
    );
    const init = fetchMock.mock.calls[0][1] as RequestInit;
    expect(init.method).toBe('POST');
    expect(new Headers(init.headers).get('Authorization')).toBe('Bearer ' + token);
    expect(new Headers(init.headers).get('Idempotency-Key')).toBe(decisionId);
    expect(JSON.parse(init.body as string)).toEqual({ ...command, moduleScope: 'social' });
    expect(await api.verifyCaseReceipt(record, receipt, token)).toBe(true);
    expect(fetchMock.mock.calls[1][0]).toBe(
      `https://api.example.invalid/api/v1/moderation/cases/${caseId}?moduleScope=social`,
    );
  });

  it.each([401, 403, 409, 503])('maps HTTP %s safely without retries', async (status) => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('private-error', { status }));
    globalThis.fetch = fetchMock;
    const api = setup();
    expect(await api.recordCaseDecision(record, command, token)).toEqual({
      kind: status === 409 ? 'conflict' : status === 503 ? 'unavailable' : 'denied',
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('rejects invalid decisions, identifiers and missing revisions at the transport boundary', async () => {
    const fetchMock = vi.fn();
    globalThis.fetch = fetchMock;
    const api = setup();
    expect(
      (
        await api.recordCaseDecision(
          record,
          { ...command, decisionKind: 99 as CaseDecisionKind },
          token,
        )
      ).kind,
    ).toBe('denied');
    expect(
      (await api.recordCaseDecision(record, { ...command, expectedAssignmentRevision: 0 }, token))
        .kind,
    ).toBe('denied');
    expect((await api.inspectEvidence({ ...record, caseId: 'invalid' }, 3, token)).kind).toBe(
      'denied',
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rejects substituted or malformed receipts and a foreign scope on confirmation', async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ ...response, caseId: decisionId }))
      .mockResolvedValueOnce(Response.json({ ...response, caseRevision: 7 }))
      .mockResolvedValueOnce(Response.json({ ...response, decidedAtUtc: 'private string' }))
      .mockResolvedValueOnce(Response.json({ ...response, moduleScope: 'learning' }));
    const api = setup();
    for (let i = 0; i < 3; i++) {
      expect(await api.recordCaseDecision(record, command, token)).toEqual({ kind: 'unavailable' });
    }
    expect(await api.verifyCaseReceipt(record, receipt, token)).toBe(false);
  });

  it('checks the evidence revision, case and module and projects no private evidence data', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        Response.json({ ...record, evidenceRevision: 3, minimizedSummaryDigest: 'redacted' }),
      )
      .mockResolvedValueOnce(
        Response.json({ ...record, evidenceRevision: 3, moduleScope: 'learning' }),
      )
      .mockResolvedValueOnce(Response.json({ ...record, evidenceRevision: 2 }));
    globalThis.fetch = fetchMock;
    const api = setup();
    expect(await api.inspectEvidence(record, 3, token)).toEqual({ kind: 'verified', value: 3 });
    expect(fetchMock.mock.calls[0][0]).toBe(
      `https://api.example.invalid/api/v1/moderation/cases/${caseId}/evidence`,
    );
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
      moduleScope: 'social',
      expectedEvidenceRevision: 3,
    });
    expect(await api.inspectEvidence(record, 3, token)).toEqual({ kind: 'unavailable' });
    expect(await api.inspectEvidence(record, 3, token)).toEqual({ kind: 'unavailable' });
  });

  const assignment = {
    assigneeReviewerAccountId: decisionId,
    expectedCaseRevision: 7,
    expectedAssignmentRevision: 2,
  };
  const assigned = {
    caseId,
    moduleScope: 'social',
    state: 'Assigned',
    assignedReviewerAccountId: decisionId,
    caseRevision: 8,
    assignmentRevision: 3,
    reviewerIdentity: 'private',
  };

  it('uses only the verified assignment DTO and verifies a redacted assignment response', async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json(assigned));
    globalThis.fetch = fetchMock;
    expect(await setup().assignCase(record, assignment, token)).toEqual({
      kind: 'verified',
      value: { caseId, caseRevision: 8, assignmentRevision: 3 },
    });
    const [url, request] = fetchMock.mock.calls[0];
    expect(url).toBe(`https://api.example.invalid/api/v1/moderation/cases/${caseId}/assign`);
    expect(request.method).toBe('POST');
    expect(new Headers(request.headers).get('Authorization')).toBe('Bearer ' + token);
    expect(JSON.parse(request.body)).toEqual({ ...assignment, moduleScope: 'social' });
  });

  it.each([
    { caseId: decisionId },
    { moduleScope: 'hobbies' },
    { moduleScope: undefined },
    { assignedReviewerAccountId: caseId },
    { assignmentRevision: 2 },
    { state: 'Decided' },
  ])('rejects an unbound assignment response %j', async (override) => {
    globalThis.fetch = vi.fn().mockResolvedValue(Response.json({ ...assigned, ...override }));
    expect(await setup().assignCase(record, assignment, token)).toEqual({ kind: 'unavailable' });
  });

  it('fails closed for unsupported assignment input, numeric-string decision and backend conflict', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('private body', { status: 409 }));
    globalThis.fetch = fetchMock;
    const api = setup();
    expect(
      await api.assignCase(record, { ...assignment, expectedAssignmentRevision: 0 }, token),
    ).toEqual({ kind: 'denied' });
    expect(
      await api.recordCaseDecision(
        record,
        { ...command, decisionKind: '4' as unknown as CaseDecisionKind },
        token,
      ),
    ).toEqual({ kind: 'denied' });
    expect(await api.assignCase(record, assignment, token)).toEqual({ kind: 'conflict' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

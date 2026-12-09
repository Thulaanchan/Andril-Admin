# M6 Map moderation acceptance

9 December 2026 · Task 03 · B04-T09 · P0 · M3/M6

## Verified implementation

- `src/app/app.routes.ts` protects AD10 with `hobbies.map.moderation` in `hobbies`. `src/app/core/api/adapters/http-map-moderation-api.ts` reads the exact pending contribution by attraction and contribution ID. The Angular review queue binds the decision to the returned pending revision, requires a human confirmation and prevents concurrent duplication. Conflict, session expiry and ambiguous outcomes invalidate the actionable selection.
- `src/app/features/admin/map-contributions/pages/review-queue` supports pending metadata review. Photo evidence preview and broad lookup remain unavailable. Backend `MapContributionModerationService` and the Map moderation repository own evidence validation and the decision transaction. `MapContributionModerationPersistencePrototypeTests`, `MapAttractionLifecycleMigrationAcceptanceTests.RewardEligibility.cs`, and the Map reward characterization tests cover server-side enforcement. The client has no reward or publication authority. [Develop Map QA](https://github.com/Thulaanchan/Andril-Backend/actions/runs/48160889606)
- Fresh regression coverage and exact commands are listed in [the QA report](M6_QA_TEST_REPORT.md). The Map implementation has no code diff in this batch.

## Integrated acceptance still pending

Use approved synthetic fixtures and a scoped moderator. Capture the pending exact ID and revision, review supported evidence, demonstrate preapproval discovery denial, and record an authorized approve/reject receipt and audit event. Confirm approved discovery and a single reward outcome across retries, with rejection and stale/expired requests leaving protected state unchanged. M3 owns publication and reward evidence, M2/M5 own authorized access and M6 owns the browser capture. No authenticated browser or hosted reward evidence was produced in this batch.

## M6-P0-02 regression boundary

No Map route, component, contract, policy or reward change was introduced in M6-P0-02. Map shares the authenticated HTTP transport, so the focused QA run includes its adapter, component and policy tests. The transport exposes a 409 marker to the case decision adapter while preserving the existing result kind consumed by Map. See [QA results](M6_QA_TEST_REPORT.md).

## M6-P0-03 regression boundary

Map routes, API adapter, component, permission mapping, reward policies and production tests have no P0-03 source changes. The focused suite includes the existing Map adapter, policy and component coverage. Hosted Map audit, visibility and one-reward evidence remain separate. See [QA results](M6_QA_TEST_REPORT.md).

## M6-P0-04 regression boundary

Map source, permissions, routes and publication/reward rules are unchanged. The focused suite covers the existing Map adapter, workflow and policy. Isolated Map audit, public visibility and exactly-once Flight Points evidence remain pending. See [QA results](M6_QA_TEST_REPORT.md).

## M6-P0-05 regression boundary

Map route, implementation, policy, visibility and reward paths were unchanged. Focused tests include the existing Map adapter, workflow and policy. No hosted Map or Flight Points acceptance was exercised. See [QA](M6_QA_TEST_REPORT.md).

## M6-P0-06 regression boundary

Map implementation, route permissions, publication and Flight Points rules were left intact. The focused suite covers the existing Map adapter, workflow and policy. Integrated publication and reward verification remains with M3/M6. See [QA](M6_QA_TEST_REPORT.md).


## M6-P0-07 access-control audit

Map source, routing, permissions, visibility and reward rules were preserved during P0-07. See the [QA report](M6_QA_TEST_REPORT.md) for the standalone and full-suite verification. Hosted Map publication and Flight Points acceptance remains with M3/M6.


## M6-P0-08 dedicated System Health

P0-08 preserves the Map routes, permissions, implementation and publication/reward rules. The standalone verification commands and results are in the [QA report](M6_QA_TEST_REPORT.md). Live acceptance remains with M3/M6.

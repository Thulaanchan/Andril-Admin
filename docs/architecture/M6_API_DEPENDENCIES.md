# M6 API dependencies

9 December 2026 · Tasks 02–04 · Backend Develop `206a7c257f82d9eba1d253c819c3f15881b3ece8`

| Priority and owner | Verified contract | Frontend status and activation dependency |
| --- | --- | --- |
| P0 · M2/M5/M6 | `POST /api/v1/account/sessions/synchronize`, `GET /api/v1/account/sessions/current`, `POST /api/v1/account/sessions/revoke`, caller permission evaluation at `/api/v1/admin/access-control/me/permissions` | Existing transport and SDK. Need approved isolated HTTPS/CORS, provider credentials appropriate for public browser config, TOTP policy, restricted runtime, and authorized synthetic accounts. |
| P0 · M6/M2 | `GET /api/v1/moderation/cases/{caseId}?moduleScope=…` · scoped `moderation.case.read` and reviewer authority | Now binds configured scope and verifies response identity. Existing routes gated. Assignment, evidence and decision commands require their actual revision fields and reviewer approval. No general case queue verified. |
| P0 · M6/M2 | `GET /api/v1/admin/ai-safety/flags?moduleScope=…`; `POST /api/v1/admin/ai-safety/flags/{flagId}/decisions` · scoped `safety.ai.review` and current MFA | Read projection scoped and minimized. The verified decision contract uses `moduleScope`, `decisionId`, and `decisionStatus`. The legacy generic outcome vocabulary is not suitable for enabling these writes. No individual evidence/appeal exposure approved. |
| P0 · M3/M6 | Map pending and decide under `/api/v1/hobbies/map/moderation/attractions/{attractionId}/contributions/{contributionId}` · fixed `hobbies.map.moderation/hobbies` | Verified Angular adapter. Pending isolated Map acceptance including audit, public visibility and rewards. |
| P1 · M2/M6 | `GET /api/v1/admin/users/{id}/standing` | Exact user standing read exists. It provides no Admin discovery, restriction, privacy or mutation authority. |
| P1 · M2/M5/M6 | `GET /api/v1/admin/system/health` · global `system.health.read`; `GET /api/v1/admin/access-control/audit` · global `admin.audit.read` | Existing adapters; exact deployment route mappings plus read-review opt-in and authenticated acceptance pending. Audit covers grant/revoke history. |
| P1 · Domain owners/M6 | Dashboard metrics, general report queue, appeals, groups, live stream evidence and Admin financial monitoring | No adequate approved contract established for exposed production workflows in this pass. Require owner confirmation on specific permission, scope, response and action before enablement. |

Sources include `contracts/openapi/andril-api.v1.yaml`, `src/Andril.API/Authorization/Admin/ApprovedAdminPermissions.cs`, `src/Andril.API/Extensions/ModerationCaseRuntimeExtensions.cs`, `AdminAiSafetyRuntimeExtensions.cs`, and the [Admin integration handoff](M6-FE-BE-001.md). No endpoints or permission keys were added to the vocabulary.

## M6-P0-02 verified command details

- AD14 metadata uses `GET /api/v1/moderation/cases/{caseId}?moduleScope=…`. It binds the returned case ID and scope and loads `caseRevision`, `assignmentRevision` and `evidenceRevision`. The runtime handler is authoritative for the required query field that the OpenAPI extract does not enumerate.
- The evidence command posts `moduleScope` and `expectedEvidenceRevision` to `/api/v1/moderation/cases/{caseId}/evidence`. Returned case ID, module and evidence revision are validated. Only the revision is projected.
- The decision command posts `moduleScope`, `decisionId`, `decisionKind`, `expectedCaseRevision`, `expectedAssignmentRevision` and `expectedEvidenceRevision` to `/api/v1/moderation/cases/{caseId}/decisions`. The enum is `NoViolation=1`, `ContentRemoved=2`, `AccountRestricted=3`, `Escalated=4`. The DTO has no reason field. Owner-session/MFA and case reviewer authority stay on the server. The POST response contains case ID, status, revision, kind and UTC timestamp, so a separate scoped GET corroborates scope and receipt values. The response exposes no audit ID.
- `POST /api/v1/admin/ai-safety/flags/{flagId}/decisions` accepts `moduleScope`, `decisionId`, and `decisionStatus`, with no expected revision. The pending-list response includes `evidenceRevision` but cannot enforce it on a write. Exact flag detail, revision-bound command and scope-verifiable receipt remain dependencies. The legacy generic `outcome` payload and write control were removed.
- Backend evidence at `206a7c257f82d9eba1d253c819c3f15881b3ece8` is in `ModerationCaseRuntimeExtensions.cs`, `ModerationCaseAuthorityContracts.cs`, `ModerationCaseCoordinationService.cs`, `PostgresModerationCaseStore.cs`, `ApprovedAdminPermissions.cs` and `AdminAiSafetyRuntimeExtensions.cs`.

## M6-P0-03 contract trace

Verified Backend Develop `206a7c257f82d9eba1d253c819c3f15881b3ece8`.

- `POST /api/v1/moderation/cases/{caseId}/assign` takes `moduleScope`, `assigneeReviewerAccountId`, `expectedCaseRevision` and `expectedAssignmentRevision`. There is no reason field. `PostgresModerationCaseStore.TryAssignReviewerAsync` changes Open or Assigned to Assigned and increments both revisions. `ModerationCaseCoordinationService.AssignReviewerAsync` checks the actor, assignee, scope and versions before auditing. The existing caller permission API evaluates module-required `moderation.case.assign`. The response is the scoped case summary. No approved reviewer directory was found, so confirmation uses a reviewer account ID already known to the operator and relies on backend eligibility.
- `GET /api/v1/moderation/cases/{caseId}?moduleScope=…` supplies `sourceReportId`, state and nullable `assignedReviewerAccountId`. AD14 projects the source report ID, verified state and an Assigned/Unassigned label. It omits the reviewer ID and does not fetch reporter details. Assigned-to-Decided remains the existing decision path. The inspected handlers expose no close or reopen command.
- `GET /api/v1/social/safety/reports/{reportId}` is reporter-owned. `20261202040100_SocialAbuseReporting.cs` applies the reporter-profile predicate. There is no verified Admin report list, detail, reason, filter or pagination contract in the inspected OpenAPI/runtime. No appeal queue, detail or decision contract was found there.
- The moderation case store writes case audit records. Frontend correlation uses the verified case ID and revision in the response. No independently authorized case audit-feed route was found. The existing grant audit feed has a separate dataset.

Sources include `contracts/openapi/andril-api.v1.yaml`, `ModerationCaseRuntimeExtensions.cs`, `SocialAbuseReportingRuntimeExtensions.cs`, `ModerationCaseCoordinationService.cs` and `PostgresModerationCaseStore.cs`.

## M6-P0-04 historical case contract

Backend Develop `206a7c257f82d9eba1d253c819c3f15881b3ece8`, `src/Andril.API/Extensions/ModerationCaseRuntimeExtensions.cs` (`MapCaseSummary`), `src/Andril.Common/Moderation/ModerationCaseAuthorityContracts.cs` and `PostgresModerationCaseStore.cs` verify the same `GET /api/v1/moderation/cases/{caseId}?moduleScope=…` already used by AD14. It returns exact case ID, module and state, three current revisions, nullable assigned-reviewer account ID, nullable `decisionKind` and nullable UTC `decidedAtUtc`. The supported names are NoViolation, ContentRemoved, AccountRestricted and Escalated. There is one case decision snapshot. The DTO has no decision reason, decision actor, evidence contents or audit chronology. The UI uses the reviewer assignment label already present and preserves the scope and case checks. No endpoint, permission or backend change was required for history.

`PostgresAiSafetyReviewGateway.ListPendingFlagsAsync` selects `decision_status = 'PendingHumanReview'` within the authorized module. AD15 uses that value only. Write preconditions, report registry, appeals and moderation-audit read remain separate contract gaps.

## M6-P0-05 AD05 contract

Verified current Backend Develop `206a7c257f82d9eba1d253c819c3f15881b3ece8`. `src/Andril.API/Extensions/AdminRuntimeExtensions.cs` exposes `GET /api/v1/admin/users/{accountId}/standing` on the confirmed-identity, global `users.standing.read` policy. The nonempty GUID is matched case-insensitively in its canonical hyphenated form. Backend authorization runs before and after the SQL read. The response DTO contains `accountId`, `ownerState`, `ownerRevision`, nullable `changedAtUtc`, and `modules`. `AccountOwnerLifecycleConfiguration.cs` and the Accounts migration define Active, Suspended, Deactivated and Deleted. `20261202070100_AdminUserStandingReadFunction.cs` supplies Active at revision zero with a null change time when there is no lifecycle row. Positive JavaScript-safe revisions require a valid UTC time. AD05 projects only account-wide fields.

Backend 401/403 map to denial, 404 to an empty accessible lookup, and 503/network failure to service unavailable. Invalid identifiers are blocked before HTTP. A malformed body, missing or substituted identification, unsupported owner state, inconsistent revision/time, or empty successful HTTP response cannot produce a standing record. There is no new endpoint, permission or module disclosure.

## M6-P0-06 Dashboard runtime readiness contract

Latest verified Backend Develop `e834bb68cd6f1c379b9aaeedc8cdc61950d019f7`. `contracts/openapi/andril-api.v1.yaml` records `GET /api/v1/admin/system/health`, operation `adminSystemHealthGet`, and HTTP 200. The handler in `src/Andril.API/Extensions/AdminRuntimeExtensions.cs` and `ApprovedAdminPermissions.cs` specify confirmed identity, global `system.health.read`, authorization before and after obtaining the response, 401 for a missing authenticated identity and 403 for denial. The required fields are exact `status: "ready"`, UTC `checkedAtUtc` and a `modules` array of supported module keys. The handler supplies no optional fields, degraded/unhealthy state, uptime metrics or dependency probe results. The OpenAPI summary has no material discrepancy with the handler and omits the detailed shape. Failed transport and other non-success outcomes keep readiness unavailable; malformed successful responses have a dedicated invalid state.

The Dashboard uses the existing review GET and the same health parser as the protected read. No endpoint, permission, write, or operational route was introduced. The bounded grant/revoke audit route is a separate existing contract. See the [pending tracker](M6_PENDING_WORK_TRACKER.md).


## M6-P0-07 access-control audit

Backend Develop `e834bb68cd6f1c379b9aaeedc8cdc61950d019f7` was verified through GitHub. `contracts/openapi/andril-api.v1.yaml` defines `adminAccessControlAuditList` and `src/Andril.API/Extensions/AdminRuntimeExtensions.cs` implements `GET /api/v1/admin/access-control/audit` with the confirmed-identity global `admin.audit.read` policy. The `{ entries }` DTO contains request key, target and operator IDs, permission, nullable scope, `Grant` or `Revoke`, intent hash, resulting revision and UTC time. Validation rejects invalid or duplicate request GUIDs, malformed identity GUIDs, invalid hashes and revisions, unknown permission names, contradictory scopes, invalid operations and impossible UTC dates. The runtime defaults to 50 recent records, with an optional bounded `limit` of 1–100 and no filters, cursor or page metadata. The frontend uses the default window. An empty array is a valid result. Unauthorized and forbidden states are distinct from malformed and unavailable results.


## M6-P0-08 dedicated System Health

GitHub confirmed Backend Develop `e834bb68cd6f1c379b9aaeedc8cdc61950d019f7`, matching the inspected OpenAPI and runtime. `GET /api/v1/admin/system/health`, operation `adminSystemHealthGet`, requires the global `system.health.read` grant and confirmed identity. `src/Andril.API/Extensions/AdminRuntimeExtensions.cs` checks authorization before and after evaluating readiness. Its 200 response provides `status: ready`, `checkedAtUtc`, and `modules` containing canonical module identifiers. The Angular `projectAdminRead` validator is reused by Dashboard and the dedicated route. Malformed successful responses and unsupported states are invalid. Transport failure is unavailable. Module inventory carries no per-module health data.

## M6-CI-01 checkpoint — 9 December 2026

Read-only contract review at Backend Develop e834bb68cd6f1c379b9aaeedc8cdc61950d019f7 supersedes older AD15 dependency notes in this file. The Admin AI Safety runtime defines GET /api/v1/admin/ai-safety/flags/{flagId}?moduleScope=... for minimized current flag metadata and revision, plus POST /api/v1/admin/ai-safety/flags/{flagId}/decisions requiring moduleScope, decisionId, decisionStatus, and positive expectedRevision. It enforces module-scoped safety.ai.review, current MFA, confirmed identity, and revision-conflict handling. The runtime is configuration gated. This resolves the missing AD15 detail and revision-precondition contract at the backend source level. It does not establish frontend integration or live acceptance.

The inspected OpenAPI and runtime still expose no Admin report-registry list/detail, no Admin appeals queue/detail/decision API, and no moderation-case audit-feed read. GET /api/v1/social/safety/reports/{reportId} is a reporter-owned receipt and is not an Admin registry. GET /api/v1/admin/access-control/audit remains bounded grant/revocation history only under global admin.audit.read. It is not moderation history. The backend permission vocabulary lists safety.ai.review as module-required. No permissions or endpoints were inferred or added.

Source evidence: contracts/openapi/andril-api.v1.yaml, src/Andril.API/Extensions/AdminAiSafetyRuntimeExtensions.cs, src/Andril.API/Authorization/Admin/ApprovedAdminPermissions.cs, and src/Andril.API/Extensions/AdminRuntimeExtensions.cs at the inspected Develop SHA above.

## M6-P0-09 AD15 frontend integration — 9 December 2026

The verified contracts above are now integrated into the AD15/AD16 review flow at Backend Develop e834bb68cd6f1c379b9aaeedc8cdc61950d019f7. The browser feature is disabled by default and requires explicit `aiSafetyReviewEnabled` opt-in plus exact Social-only route mappings for `safety.ai.review`. The existing authenticated review transport is reused. Flag details are correlated to the requested flag and Social scope; only allowlisted metadata is shown. The backend contract returns no source evidence content, so the UI does not expose or synthesize it.

Human reviewers can choose only `Cleared`, `ContentRemoved`, `AccountRestricted`, or `Escalated`; each choice requires confirmation and submits the exact observed `expectedRevision`. Duplicate submissions are blocked. Conflicts, denial, missing records, ambiguous outcomes, or mismatched receipts trigger a fresh detail lookup. A success receipt is displayed only after the POST response and a fresh detail read agree. The frontend does not claim that selecting a status directly performs content removal or account restriction; the server remains authoritative. Live hosted acceptance remains unverified.

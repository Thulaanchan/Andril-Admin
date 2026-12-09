# M6 current status

9 December 2026 · Task 01 and Task 04

## Verified baseline

| Repository | Observed revision | Evidence |
| --- | --- | --- |
| Andril-Admin, Admin | `366796b3e357994efa4d4fa72e7e4c705d7a4a3d` | Clean checkout fast-forwarded to origin/Admin before local edits. [Foundation checks](https://github.com/Thulaanchan/Andril-Admin/actions/runs/48119542158) |
| Andril-Backend, Develop | `206a7c257f82d9eba1d253c819c3f15881b3ece8` | Remote and disposable source checkout matched. [Backend CI](https://github.com/Thulaanchan/Andril-Backend/actions/runs/48160889483) |
| Andril-Frontend, default main | `5e44a995a6b1605524b2d288453523456d1bc3f4` | Verified remote HEAD. No Flutter implementation work was in scope. |

PR #886 is merged and its exact head passed all Member-02 jobs. Admin PR #25 adds trusted session synchronization before reading standing. See [Security audit](M6_ADMIN_SECURITY_AUDIT.md). Reused [the architecture handoff](M6-FE-BE-001.md) and backend OpenAPI and work tracker at the revisions above. The standalone approved BRD v2.4-R1 and separate owner approval records were not recovered from the checked project material. Traceability uses task IDs and recorded backend work IDs.

## Feature status

| Feature | Classification | Observed scope and acceptance gap |
| --- | --- | --- |
| Admin auth, MFA and session | Implemented but not integrated | Angular SDK, owner-session synchronization/standing, permission evaluation, logout and denial are implemented. Hosted browser acceptance pending. |
| Dashboard | Mock only | Layout and fixture metrics. The business guard holds the route while a verified Admin aggregate contract is missing. |
| User management | Partially implemented | AD05 has a named-user standing read. Search/list, restriction workflows and privacy requests lack approved production wiring. |
| User reports and complaints | Partially implemented | Scoped case metadata adapter and presentation. The queue, assignment, evidence and decision workflow need contract-aligned wiring and review. |
| Content moderation | Partially implemented | Case backend separates metadata, assignment, minimized evidence and decisions. Current production route gate remains. |
| AI scam and harassment review | Partially implemented | Scoped pending flags and human-review UI. Exact scoped review writes, per-flag evidence disclosure and authorized runtime acceptance remain open. |
| Human review queue | Partially implemented | Scoped AI pending-list contract. General report queue/search and escalation workflow remain unavailable. |
| Appeals | Missing | No verified Admin appeal route/action contract used by Angular. |
| Map moderation | Implemented and verified | Targeted frontend regression and backend CI evidence. Authenticated browser and end-to-end audit/publication/reward checks pending. |
| Group moderation | Blocked by dependency | Classroom, Club and Zone layouts exist behind the business guard. Require an exact Admin-owned queue/action and permission mapping for each surface. |
| Live stream moderation | Blocked by dependency | Chat/live UI exists behind the business guard. Require authorized queue, evidence and review-action contracts. |
| Financial monitoring | Blocked by dependency | Transactions and refunds are gated. User-facing finance endpoints provide no Admin authority for these screens. |
| Audit logs | Implemented but not integrated | Grant and revoke history only. Global owner-confirmed route mapping and isolated acceptance required. |
| System health | Implemented but not integrated | Global read adapter exists. Deployment opt-in and isolated acceptance required. |

Implementation anchors are `src/app/app.routes.ts`, `src/app/app.config.ts`, `src/app/features/admin` and `src/app/core/api/adapters`. See the [pending work tracker](M6_PENDING_WORK_TRACKER.md) for owners and release criteria.

## M6-P0-02 human moderation

AD14 is implemented for local verification against the published backend contract. Human decisions use an assigned case and its three loaded revisions. The UI verifies the scoped receipt before showing success and displays only the audited evidence revision. AD15 retains its scoped read, while its related flag decision entry has no submit control. The backend flag write lacks an expected revision and the inspected runtime exposes no exact flag detail read for rebinding. Existing production route gates remain in force. See [API dependencies](M6_API_DEPENDENCIES.md) and [implementation](M6_IMPLEMENTATION_SUMMARY.md).

## M6-P0-03 lifecycle checkpoint

AD14 now supports review, assignment and reassignment for eligible case states. The authorized case read projects the linked report reference and reviewer assignment status. No reviewer identity is projected. Existing AD14 decisions, AD15 read and Map moderation remain in place. AD13 still lacks an Admin report queue, lookup and server filter or pagination contract. Appeals lack a verified Admin transport and route. All existing route gates remain in place. See [API dependencies](M6_API_DEPENDENCIES.md).

## M6-P0-04 read checkpoint

AD14 shows the latest recorded decision and its UTC time from the existing scoped case read. Current case status and local action receipts remain separate. AD14 assignment, decisions, AD15 pending reads and the AD15 write gate, Map moderation and production route guards remain in place. The shared review boundary immediately withholds results when the session changes. Existing live dependencies remain open. See [security evidence](M6_ADMIN_SECURITY_AUDIT.md).

## M6-P0-05 read checkpoint

AD05 now renders a read-only account-wide standing record for the exact selected account. The adapter validates lifecycle state, revision and nullable change time. The original canonical presentation remains available to the test-only presentation configuration. The existing business route gate remains in place. AD14 decisions and history, AD15 pending reads and write gate, and Map are preserved. See [standing contract](M6_API_DEPENDENCIES.md) and [QA](M6_QA_TEST_REPORT.md).

## M6-P0-06 readiness checkpoint

The existing Dashboard now has a dedicated live readiness presentation for a verified global session. It shows the verified UTC check and product module inventory, with no KPI or dependency-health values on that surface. The business guard and existing visual presentation fixtures remain in place. AD05, AD14, AD15 and Map behavior remain covered. See [contract evidence](M6_API_DEPENDENCIES.md) and [QA](M6_QA_TEST_REPORT.md).


## M6-P0-07 access-control audit

AD27 now uses the bounded access-control audit read with strict response validation, read-only refresh, and immediate result clearing on session or grant changes. The published starting point is `6b02c5bb7c51a908e3ab599af12482b9c465645b` with passing [Foundation CI](https://github.com/Thulaanchan/Andril-Admin/actions/runs/48232411149). P0-07 stays local for review.


## M6-P0-08 dedicated System Health

AD34 now provides a dedicated protected System Health read, a deployment-disabled state and guarded manual refresh. The verified summary shows only Admin runtime readiness, the UTC check time and product module inventory. Dashboard readiness and P0-07 audit reads retain their existing behavior.

## M6-CI-01 checkpoint — 9 December 2026

Backend Develop e834bb68cd6f1c379b9aaeedc8cdc61950d019f7 adds an Admin AI Safety flag-detail read with current revision and a decision request with a required expected revision, current MFA, confirmed identity, module scope, and conflict handling. The runtime remains opt-in. AD15's prior documented missing detail and revision contract are resolved at the inspected backend-source level. Frontend adoption and authorized live acceptance remain pending.

No Admin report registry, appeals API, or moderation audit-feed read was present in the inspected OpenAPI/runtime. The existing Admin audit read remains grant/revocation-only. No route activation or permission mapping was performed.

## M6-P0-09 AD15 AI Safety integration — 9 December 2026

Implemented the revision-bound Admin AI Safety flag detail and human decision flow against the verified Backend Develop contract. AD15/AD16 remain unavailable unless explicit deployment opt-in and the verified Social-only `safety.ai.review` mapping are configured. The flow requires a human confirmation, sends the exact expected revision, rejects mismatched identities/scopes/revisions and obsolete session responses, prevents duplicate submission, and verifies the redacted receipt with a fresh read. The contract provides metadata only; no private source evidence is displayed. No automatic AI enforcement was added.

Local verification: 833 Angular tests across 88 files passed; development and production builds passed; app and spec TypeScript checks passed; production verifier passed; all 20 production-isolation tests passed; both npm audits reported zero known vulnerabilities. Gitleaks v8.30.1 scanned the full pending patch, the staged CI-01 candidate, and the P0-09 worktree/staged candidate with zero findings. CI-01 was published as 0a00002073b9d3419311a121cd04d7d767513424; exact-head Foundation run [#95](https://github.com/Thulaanchan/Andril-Admin/actions/runs/48273779735) passed. Hosted authentication/MFA, backend configuration and real endpoint acceptance are still pending.

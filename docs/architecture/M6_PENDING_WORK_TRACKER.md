# M6 pending work tracker

9 December 2026 · Tasks 01–04 and 06

| Priority | Requirement | Owner and status | Acceptance criteria |
| --- | --- | --- | --- |
| P0 | Task 02, B04-T01–T05 | M2 session, MFA and bootstrap authority. M5 controlled integrated environment. M6 browser acceptance. Blocked by authorized environment and accounts. | Verify configured HTTPS, CORS, browser provider and MFA, then staff success, ordinary-user and scope denial, expiry, server logout and denial on current session, Admin permissions and an authorized read. |
| P0 | Task 03, B04-T09 | M6 browser workflow. M3 contribution, publication and rewards. M2/M5 isolate access. Pending integrated acceptance. | One authorized disposition of the exact pending revision, audit receipt, preapproval discovery denial, successful approved discovery and no duplicate Flight Points on replay. |
| P0 | Task 04, B04-T07–T08 | M6 cases and AI Safety. M2 reviewer scope and MFA. M4 evidence authority where messaging is involved. | Complete the exact case and AI human decision payloads. Test assignment and evidence authorization, stale versions, duplicate submission, ambiguous response and receipt. Keep routes gated pending route and runtime acceptance. |
| P1 | Task 04, B04-T06 | M2 confirm landing and grant-audit mapping. M5 confirm deployment opt-ins. M6 capture authenticated evidence. | Validate exact global permissions and scoped denial. Label grant/revoke as the full extent of the displayed audit dataset. Verify health availability and protected refresh. |
| P1 | Task 04 | M6 with M2/M3/M4 domain owners. Dashboard metrics, user discovery or actions, appeal, group, live stream and financial gaps await contract and policy verification. | Confirm API inventory with owner, map exact permission and scope, implement only supported actions and prove unauthorized records and actions are denied. |

Next M6 implementation is contract-aligned human moderation for an already verified case lookup. The case workflow needs exact revision-bound requests and redacted receipts. AI review decisions use their separate command contract. Verify these locally while route activation and integrated runtime evidence remain pending.

## M6-P0-02 continuation

| Priority | Owner | Remaining dependency and acceptance |
| --- | --- | --- |
| P0 | M2 / M5 / M6 | Provide an approved isolated session, assigned reviewer fixture, active case-specific reviewer grant, exact scoped Admin decisions grant, MFA and opt-in configuration. Verify AD14 metadata, minimized evidence, audited decision and scoped readback against the backend. Review route activation separately. |
| P0 | M6 AI Safety / M2 | Confirm an exact scoped flag lookup and server-enforced expected flag or evidence revision in the write DTO. Confirm scope and revision in a receipt or readback. Retain human decision review, duplicate protection and current MFA. |
| P0 | M6 / M2 | Before offering case assignment, verify a supported lookup for eligible reviewers and the policy for selecting one. The case decision workflow starts with a server-assigned reviewer. |
| P0 | M3 / M6 | Collect authorized integrated Map publication, audit and one-reward evidence. The local Map regression remains a separate check. |

## M6-P0-03 remaining work

| Priority | Owner | Dependency and acceptance |
| --- | --- | --- |
| P0 | M6 with M2 | Admin report list/detail needs an authorized module-scoped DTO with report reason and status, explicit evidence disclosure and safe cursor or page behavior. Verify wrong-module and expired-session denial before enabling it. |
| P0 | M6 with M2 | Appeals need authorized queue/detail, scoped original decision and evidence, a revision-bound review command and a scope-bound receipt or readback. Confirm owner and BRD policy before implementing transitions. |
| P0 | M2 / M5 / M6 | Provision an approved isolated runtime, MFA accounts, exact scoped Admin grants, eligible case reviewer IDs and Open/Assigned fixtures. Verify assignment, reassignment, decision and audit correlation under realistic conflict and revocation conditions. |
| P0 | M6 with backend moderation owner | Define authorized audit evidence retrieval by case and revision. Existing Admin grant history covers grant/revoke events. Review persistence and audit behavior on partial failure before claiming atomicity. |
| P0 | M6 AI Safety / M2 | AD15 write remains gated pending exact scoped flag read and server-enforced revision preconditions. |

## M6-P0-04 next independent read

P0 · M6 · Harden AD05 account-standing reads. Use the existing guarded `GET /api/v1/admin/users/{accountId}/standing` and global `users.standing.read` vocabulary. The current generic projection uses raw `ownerState` and `ownerRevision` values and has no independent returned-account binding. Match a valid response `accountId` to the selected account, validate owner standing against the current backend enum and inspect revision/date semantics in the DTO and SQL contract. Suppress unauthorized module records and stale responses. Reuse the current review boundary and preserve the existing business route gate. This local work needs the checked backend DTO, synthetic fixture coverage and no new endpoint. Any live read requires M2/M5-approved isolated configuration and scoped test access.

AD15 revision-bound writes, Admin report registry, appeals and moderation audit read still depend on verified contracts. M2/M5 own isolated MFA accounts, scoped grants and eligible reviewer fixtures. M3/M6 own Map publication and Flight Points acceptance evidence.

## M6-P0-05 next independent M6 read

P0 · M6 · Harden the existing Dashboard readiness projection in `src/app/core/api/adapters/http-dashboard-provider.ts`. Backend `GET /api/v1/admin/system/health` is verified at Develop `206a7c257f82d9eba1d253c819c3f15881b3ece8`. It requires the global `system.health.read` grant and returns `status: "ready"`, `checkedAtUtc` and a module inventory. Validate the payload, remove the fallback to `ok` and avoid presenting platform readiness as measured health for individual modules. Reuse the verified health response parser and preserve the Dashboard business guard. This is implementable locally with the existing endpoint and synthetic tests. M2/M5 own any authorized runtime activation and acceptance.

The AD15 revision-bound write, Admin report registry, appeals, and moderation audit read remain pending verified contracts. M2/M5 own isolated authentication, reviewer accounts and grants. M3/M6 own integrated Map publication and Flight Points evidence.

## M6-P0-06 next independent guarded read

P0 · M6 · Harden the existing Admin grant and revocation audit read. Backend `GET /api/v1/admin/access-control/audit` is verified on Develop `e834bb68cd6f1c379b9aaeedc8cdc61950d019f7` with the global `admin.audit.read` grant. Inspect its exact bounded DTO in `AdminRuntimeExtensions.cs`, tighten UTC timestamp and scope/permission consistency in `src/app/core/api/adapters/admin-read-result.ts`, and test failed refresh and old-session redaction on the protected read. Preserve the existing opt-in and keep the view limited to grant/revoke history. This can be verified locally using the existing authorized contract.

The AD15 revision-bound write, Admin report registry, appeals and moderation audit read remain pending backend contracts with M6 and the backend domain owners. M2/M5 own the approved isolated runtime, authentication and MFA, scoped grants and eligible synthetic reviewers. M3/M6 own Map publication and Flight Points live evidence.


## M6-P0-07 access-control audit

M6 can independently add guarded manual refresh to the dedicated System Health protected route using the existing `GET /api/v1/admin/system/health` contract and global `system.health.read` permission. Keep the readiness and module-inventory semantics and preserve the deployment opt-in. Live authentication and reviewer fixtures remain with M2/M5, and Map publication and Flight Points verification with M3/M6. M6 and the backend owners still need verified contracts for AD15 writes, the Admin report registry, appeals and moderation audit reads. M6/M5 should separately review upgrades of the Foundation checkout and setup-node actions to compatible Node.js 24-native releases.


## M6-P0-08 dedicated System Health

No further significant independent frontend task was identified for the verified read contracts in this batch. Next, review the consolidated P0-07/P0-08 checkpoint for separately authorized publication, then prioritize acceptance on the approved isolated runtime. M2/M5 own the runtime, MFA accounts and grants. M6 owns frontend acceptance and M3/M6 own Map publication and Flight Points evidence. AD15 writes, Admin report registry, appeals and moderation audit depend on verified backend contracts. Track the CI Node.js action compatibility maintenance separately with M6/M5.

## M6-CI-01 contract delta — 9 December 2026

At Backend Develop e834bb68cd6f1c379b9aaeedc8cdc61950d019f7, AD15 now has a minimized flag detail route that returns current revision and a human decision route requiring a positive expected revision. The module-required safety.ai.review grant, confirmed identity, and current MFA are checked by the opt-in Admin AI Safety runtime. This supersedes the earlier tracker statements that detail and revision-bound write contracts were missing. Frontend integration and live acceptance still need verification.

The Admin report registry, appeal workflow, and moderation audit-feed read remain genuine contract blockers. The reporter-owned Social receipt and Admin grant/revocation audit are not substitutes. Do not enable those workflows until their owners provide verified scoped contracts.

## M6-P0-09 AD15 follow-up — 9 December 2026

The AD15/AD16 revision-bound human review implementation is locally complete and remains deployment-disabled until the verified Social-only route mapping and explicit `aiSafetyReviewEnabled` setting are supplied. Gitleaks v8.30.1 passed the full pending-patch, CI-01 staged, and P0-09 worktree/staged scans with zero findings. CI-01 is published at 0a00002073b9d3419311a121cd04d7d767513424 and exact-head Foundation run [#95](https://github.com/Thulaanchan/Andril-Admin/actions/runs/48273779735) passed. Next: complete local P0-09 checks and publication, then run isolated authenticated sign-in/TOTP, scoped flag lookup, decision conflict, logout/revocation, and post-revocation acceptance against the deployed backend; record attributable redacted evidence. M2/M5 own the isolated runtime, policy activation, and test identities. Do not treat controlled frontend test doubles as live acceptance.

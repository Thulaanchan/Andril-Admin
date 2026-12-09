# M6 pending work tracker

9 December 2026 · Tasks 01–04 and 06

| Priority | Requirement | Owner and status | Acceptance criteria |
| --- | --- | --- | --- |
| P0 | Task 02, B04-T01–T05 | M2 session, MFA and bootstrap authority. M5 controlled integrated environment. M6 browser acceptance. Blocked by authorized environment and accounts. | Verify configured HTTPS, CORS, browser provider and MFA, then staff success, ordinary-user and scope denial, expiry, server logout and denial on current session, Admin permissions and an authorized read. |
| P0 | Task 03, B04-T09 | M6 browser workflow. M3 contribution, publication and rewards. M2/M5 isolate access. Pending integrated acceptance. | One authorized disposition of the exact pending revision, audit receipt, preapproval discovery denial, successful approved discovery and no duplicate Flight Points on replay. |
| P0 | Task 04, B04-T07–T08 | M6 cases and AI Safety. M2 reviewer scope and MFA. M4 evidence authority where messaging is involved. | Complete the exact case and AI human decision payloads. Test assignment and evidence authorization, stale versions, duplicate submission, ambiguous response and receipt. Keep routes gated pending route and runtime acceptance. |
| P1 | Task 04, B04-T06 | M2 confirm landing and grant-audit mapping. M5 confirm deployment opt-ins. M6 capture authenticated evidence. | Validate exact global permissions and scoped denial. Label grant/revoke as the full extent of the displayed audit dataset. Verify health availability and protected refresh. |
| P1 | Task 04 | M6 with M2/M3/M4 domain owners. Dashboard metrics, user discovery or actions, appeal, group, live stream and financial gaps await contract and policy verification. | Confirm API inventory with owner, map exact permission and scope, implement only supported actions and prove unauthorized records and actions are denied. |

The P0-10 delta adds gated known-case lookup entry points for Learning and Hobbies. It does not provide or imply a live queue. The existing AD14 component handles detail, human assignment and decision where the backend permits them. Exact deployment route mappings and hosted acceptance remain pending.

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

The AD15/AD16 revision-bound human review implementation is published at `06e16f84c2bc30c804718af4f69da45974cdff8a`. CI-01 is published at `0a00002073b9d3419311a121cd04d7d767513424`; exact-head Foundation run [#95](https://github.com/Thulaanchan/Andril-Admin/actions/runs/48273779735) passed. P0-09 exact-head Foundation run [#96](https://github.com/Thulaanchan/Andril-Admin/actions/runs/48275859157) passed. The AD15/AD16 routes remain deployment-disabled until the Social-only permission route mappings and explicit `aiSafetyReviewEnabled` setting are supplied. M2/M5 still own isolated sign-in/TOTP accounts, policy activation and revocation acceptance. Do not treat controlled frontend test doubles as live acceptance.

## M6-P0-10 functional completion — 9 December 2026

Current checkpoint was verified on Admin at `06e16f84c2bc30c804718af4f69da45974cdff8a`; remote Admin matched before this patch. Backend Develop is `e834bb68cd6f1c379b9aaeedc8cdc61950d019f7`. This batch adds known-case lookup forms and exact scoped detail routes for Learning and Hobbies; it reuses the existing AD14 case read, human assignment, minimized evidence and revision-bound decision workflow. The route paths require explicit `moderation.case.read` grants for the matching module and exact `routePermissions` entries. Routes are not activated by this code change. The P0-10 delta test run passed 130/130 tests across five focused suites.

### Target workflow inventory and completion measure

The denominator is the ten P0-10 workstreams listed below. For the local implementation percentage, a complete integration path scores 1 and a limited case-by-ID path scores 0.5. The backend contract coverage counts workstreams with a verified backend contract and a corresponding frontend API path. Hosted acceptance counts only actual isolated authenticated backend tests; test doubles and local builds do not count.

| Workstream | Local status | Verified backend contract | Hosted acceptance | Remaining dependency / owner |
| --- | --- | --- | --- | --- |
| Learning moderation | PARTIAL — known case UUID lookup only | Scoped case detail and commands exist; no queue | Not run | Admin case queue and approved route mapping; M2/backend moderation owner, M5 runtime |
| Hobbies and Club moderation | PARTIAL — Hobbies case UUID lookup only | Scoped case detail exists; no Club queue | Not run | Club queue contract and route mapping; M2/backend moderation owner |
| Group moderation | BLOCKED / presentation-only | No Admin group list/detail/action contract | Not run | Group moderation contract and policy; backend group owner coordinated by M2 |
| Live stream moderation | BLOCKED / presentation-only | No Admin live-stream evidence or decision contract | Not run | Communication moderation contract; M4 with M2 policy |
| Financial monitoring | BLOCKED / gated | Existing reconciliation read is caller-account scoped, not Admin monitoring | Not run | Admin-scoped finance read contract and scope; backend Economy owner coordinated by M3/M2 |
| Admin report registry | BLOCKED | No Admin list/detail contract | Not run | Scoped registry DTO, evidence disclosure and paging; M2/backend safety owner |
| Appeals management | BLOCKED | No appeal queue/detail/decision contract | Not run | Owner-approved appeal scope and revision-bound command; M2/backend safety owner |
| Moderation audit | BLOCKED | No case/revision audit-feed read; grant audit is separate | Not run | Authorized case audit query and DTO; M2/backend moderation owner |
| Map moderation | IMPLEMENTED LOCALLY / hosted evidence pending | Hobbies Map moderation adapter and endpoint already verified | Not run in this batch | Isolated publication/audit/reward acceptance; M3/M5 |
| Flight Points monitoring | BLOCKED / presentation-only | No Admin ledger contract; user balance/history is not Admin authority | Not run | Admin ledger read scope/DTO; backend Economy owner coordinated by M3/M2 |

Local implementation coverage is **20% weighted** (two 0.5 case-by-ID paths plus the existing complete Map path, out of ten). Verified backend/API coverage is **30%** (Learning known-case, Hobbies known-case and Map workstreams). Hosted acceptance for this P0-10 batch is **0%**; there was no isolated hosted runtime, approved route mapping or test-account evidence available. AD15/AD16 are preserved and excluded from the ten-workstream denominator.

No fresh screenshots of the newly gated lookup screens were captured: doing so would require bypassing the actual route guard or an authorized isolated session plus deployment route mappings. The previous 79-screen visual evidence was not relabeled as current P0-10 evidence. Add authenticated screenshots after M2/M5 supply the isolated runtime and exact route mappings.

### P0-10 verification and publication checkpoint

Local verification completed on the P0-10 patch: 846 Angular tests passed across 89 files, including the five focused suites (130 tests); development and production builds passed; application and spec TypeScript checks passed; the production verifier passed; all 20 production-isolation tests passed; full and production-only npm audits reported zero vulnerabilities; and Gitleaks 8.30.1 reported no findings. The repository-side source diff passed `git diff --check`. These are local results, not hosted or authenticated acceptance; exact-head CI is recorded separately at publication. The existing QA gallery receives a functional-delta note and inventory only; the prior 79-screen acceptance results are unchanged.

## M6-P0-11 final screen and QA delta — 9 December 2026

Baseline was Admin `f75412e552a87372f9a594d2ee1f3c269265c5f4`, clean, with exact-head Foundation run [#97 passing](https://github.com/Thulaanchan/Andril-Admin/actions/runs/48285556410). Backend `Develop` is now `95735a2c44cc5dd2a3ed932340271c2d50aff8ac`; the changed files since the last contract review are QA-admission and disposable-database rehearsal files only, so no new frontend integration contract was added.

AD14 Learning and Hobbies detail pages now have a keyboard-accessible return link to their matching known-case lookup. The destination remains behind authentication, module-specific `moderation.case.read`, and the configured exact route permission. Legacy Social AD14 has no new lookup destination. AD15/AD16, Map, session/MFA, human confirmation and production isolation are unchanged.

Verification of the P0-11 source delta: 121/121 tests passed in the AD14/lookup/provider/boundary focused run; the cross-feature AD15/AD16, Map, and scoped case focused run passed 173/173; the full isolated suite passed **849/849 tests across 89 files**. Development and production builds, app/spec TypeScript checks, production verifier, 20/20 production-isolation tests, full and production-only npm audits (0 vulnerabilities), Gitleaks v8.30.1 (0 findings), and `git diff --check` passed. These are local results; hosted authenticated acceptance remains unrun.

The P0-10 ten-workstream denominator and weights remain unchanged: local implementation **20% weighted**, verified backend/API coverage **30%**, hosted acceptance **0%**. This batch adds navigation to the existing scoped case-by-ID workflow but does not create a queue or complete another workstream. The QA gallery and functional CSV record this delta. No fresh screenshots were captured: no approved isolated route configuration/session was available for an authenticated view, and the existing browser preview was under user control during the visual-check attempt. Existing screenshots are not presented as new P0-11 evidence.

## M6-P0-12 screen and presentation readiness — 9 December 2026

Checkpoint verified on Admin at `9caf00c886d5b120137ab1112250d76b02c4b6fb`; remote Admin matched. Backend Develop remote still matches `95735a2c44cc5dd2a3ed932340271c2d50aff8ac`. No backend contract handover was available at this batch boundary. P0-01 through P0-11 were preserved; no Angular source changed.

The existing isolated synthetic presentation selector now links to a P0-12 capture gallery. A separate headless Chrome profile rendered all 79 IDs and every state exposed by the selector at 1600 × 1000: 471 screenshots. The run had zero capture failures, zero browser console errors and zero nonlocal request origins. The presentation server binds to `127.0.0.1`. The gallery and inventory are in `C:\Users\Admin\Desktop\Andril-M6-Evidence\M6-FE-INDEPENDENT-QA-004\M6-P0-12`. Synthetic screenshots are presentation evidence only and do not establish live authorization, authenticated API functionality or hosted acceptance.

No additional production frontend integration was safe from the current contracts. The ten-workstream baseline remains: local implementation **20% weighted**, verified Backend/API coverage **30%**, hosted authenticated acceptance **0%**. See `M6-P0-12-screen-presentation-readiness.md` for the per-workstream status and exact owners/contracts. Presentation coverage is tracked separately at 79/79 screens and 471/471 supported states.

Fresh verification against the unchanged source baseline passed: 849 Angular tests across 89 files; development and production builds; app/spec TypeScript checks; the production verifier; 20 production-isolation tests; and full plus production-only npm audits with zero known vulnerabilities. Gitleaks 8.30.1 scanned the complete working tree and repository history with zero findings; `git diff --check` passed. The commit, remote SHA and exact-head Foundation CI are reported in the final task handoff.

## M6-P0-13 final backend integration boundary — 9 December 2026

Admin baseline reviewed: `3252ae34b6942ac1d09d62adc31ec979abd65e59`. Backend `Develop` was freshly checked and remains `95735a2c44cc5dd2a3ed932340271c2d50aff8ac`; no new Develop commit exists. The four recent Backend PR updates were inspected: #940 proposes recipient-scoped incoming-call discovery and is open/unmerged; #939 is Social owner preference work and open/unmerged; #938 merged CI eligibility only; #937 merged disposable rehearsal/provisioning scripts only. None supplies an M6 Admin queue, report, appeal, moderation-audit, group, livestream, finance, or Flight Points contract. The detailed disposition is in `M6-P0-13-final-integration-handover.md`.

No approved isolated HTTPS/Supabase/TOTP configuration, authorized test identities, reviewer grants, route mapping, or deployment opt-in was handed over. Therefore authenticated sign-in/MFA, permission, AD15, server-revocation, Map publication/reward, and post-logout bearer acceptance remain unexecuted. No Angular source changed, screenshots were not regenerated, and all route/security gates were preserved.

Final local verification on unchanged application source: 849/849 Angular tests; development and production builds; app/spec TypeScript; production verifier; 20/20 production-isolation tests; and full plus production-only npm audits (0 known vulnerabilities) passed. P0-12 remains the last screen evidence: 79/79 IDs and 471/471 synthetic states. Exact-head P0-12 Foundation CI run 48309177313 passed. P0-13 documentation checks and exact-head CI are recorded in the final handover.

P0-12 workstream measures are unchanged: local implementation 20% weighted, verified Backend/API 30%, hosted authenticated acceptance 0%. **Final live integration verdict: BLOCKED by external contracts and environment.**

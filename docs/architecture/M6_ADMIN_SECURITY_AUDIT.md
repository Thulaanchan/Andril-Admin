# M6 Admin security audit

9 December 2026 · Task 02 · P0

## Frontend and backend authority

- Angular uses the Supabase SDK in `src/app/core/services/auth/supabase-admin-provider.ts` and the existing transport in `src/app/core/api/adapters/admin-auth-api.ts`. At Admin `366796b3e357994efa4d4fa72e7e4c705d7a4a3d`, the provider synchronizes the authenticated caller's trusted owner session before checking current standing. The server synchronizer resolves subject, session, issuer and lifetime from verified evidence. See backend `src/Andril.API/Authentication/VerifiedAuthenticationSessionSource.cs` and `TrustedProviderSessionSynchronizer.cs`. [Admin PR #25](https://github.com/Thulaanchan/Andril-Admin/pull/25)
- `SessionBoundary` enforces a finite session expiry, permission vocabulary, exact permission and module pairing, stale session invalidation and local logout when remote revocation fails. `auth.guards.ts` and configured route permission mappings protect direct navigation. Backend `ApprovedAdminPermissions.cs`, `PostgresAdminPermissionReader.cs` and `SupabaseCurrentMfaEvidenceReader.cs` supply trusted grants and current MFA evidence. Browser input and storage confer no authority.
- Backend PR #886 merged exact head `024700b6f6aa9949d7a1ce58c6e5965adea10610` as `6c6480e256c70e364f07f114320a11903b5eeb6c`. GitHub records approval at that head and successful offline, PostgreSQL, secrets and report jobs. Owned-session evidence is required even when the provider projection remains active. Follow-up #927 rejects revoked owned sessions in identity middleware. [PR #886](https://github.com/Thulaanchan/Andril-Backend/pull/886) · [Member-02 exact-head QA](https://github.com/Thulaanchan/Andril-Backend/actions/runs/47757753823) · [PR #927](https://github.com/Thulaanchan/Andril-Backend/pull/927)
- The local AD14/AD15 correction checks the configured permission and module before requesting data. It checks scope and exact case identity before projection, excludes unscoped/foreign flag records and discards responses after session or bearer changes. The projections omit private evidence and digests. Existing business route guards still apply.

## First operator and audit

B04-T01 and B04-T05 established the restricted first-operator bootstrap. PR #917 merged the owner-scope correction as `ef6befb08b48be4356bec987f997ea14c56dff89`. Inspect `AdminBootstrapService.cs`, `SuperadminBootstrapTool.cs`, `20261208090000_AdminGrantOwnerScopes.cs` and `AdminBootstrapOwnerScopePostgresTests.cs`. The correction covers scope-aware bootstrap via the restricted runtime and audit boundary. GitHub records a merged PR and passing Member-02 QA. Separate M2/M5/M6 hosted-bootstrap approvals were not established from those records. No hosted bootstrap, grants or migrations ran in this batch. [B04 foundation PR #844](https://github.com/Thulaanchan/Andril-Backend/pull/844) · [PR #917](https://github.com/Thulaanchan/Andril-Backend/pull/917) · [Member-02 QA](https://github.com/Thulaanchan/Andril-Backend/actions/runs/48053678285)

Audit visibility through Angular is limited to Admin grant and revoke events. Backend lifecycle code owns authoritative mutation receipts and PostgreSQL audit records. An authorized isolated runtime still needs to establish the browser MFA, active session, current grant, protected access and post-logout denial sequence. M2 owns authentication, M5 owns controlled infrastructure and M6 owns browser evidence.

## M6-P0-02 decision and evidence boundary

The frontend binds case detail to the configured module and to the loaded route case ID and session. Before POST it requires human confirmation, revalidates the existing owner session, and evaluates `moderation.case.decide` for the same module through the server. Backend `ModerationCaseCoordinationService.RecordDecisionAsync` independently checks case binding, Assigned state, assigned reviewer, three revisions, the current case reviewer grant and audit completion. A scoped GET verifies the POST receipt against the current case. Conflict or any ambiguous response locks that snapshot until a fresh lookup. The UI does not display reporter or reviewer IDs, evidence digests, source content or server error bodies.

The evidence command has its own assigned-reviewer and auditable evidence checks. The UI releases only the verified evidence revision. Backend decisions are records of human decisions. Angular does not independently enforce an account restriction or a content removal. No hosted bootstrap, grant, deployment or mutation was executed.

## M6-P0-03 lifecycle review

Case presentation accepts only the server lifecycle states Open, Assigned, Decided and Closed, and numeric decision values use the approved enum. Evidence action verifies the active case/session before dispatch. Assignment and decision both refresh owned-session authority, evaluate their independent scoped Admin permission, and check session, token and snapshot again immediately before POST. The backend checks the acting and nominated reviewer independently. The assignment receipt verifies the case, module, selected assignee and next case and assignment revisions before projecting only case ID and revisions. The typed reviewer value is cleared from the form when confirmation opens, and confirmation is cleared on cancellation or context change.

The assignment endpoint writes its audit event before returning a success receipt. The code path can reach persistence before the audit call, so a denial, timeout or malformed response is treated as potentially ambiguous and requires a fresh lookup. The frontend supplies no audit event ID. The reporter-owned Social record endpoint is outside this Admin workflow. No hosted operations or grants were executed.

## M6-P0-04 accumulated review

Reviewed the local P0 scope covering case identity, current module grants, assignment and decision revisions, receipt validation, session changes, human confirmation, and the default-off report/AI actions. Two read gaps were corrected. `AdminReviewBoundary.state` now suppresses old-owner data before the cleanup effect runs. The cleanup preserves a lookup already started for the new session. The AD15 pending queue accepts only the actual `PendingHumanReview` response value for the configured module, so arbitrary server status text is dropped.

AD14 reads history only from the authorized case and scope. The projection accepts recognized decision kinds and real UTC calendar timestamps. A writable lifecycle state carrying decision metadata is inconsistent and the whole case response is withheld so it cannot create an actionable snapshot. A terminal case with malformed or incomplete fields has no historical projection. The history section uses the existing case binding and exposes only the decision label and timestamp. Reviewer identity, reason, digest, evidence and server details remain outside the projection. The history section confers no write authority and shares no state with fresh action receipts.

## M6-P0-05 consolidated P0 review

Reviewed the cumulative tracked P0 changes and seven M6 reports, including AD14 exact case and module binding, revision-bound assignment and decisions, confirmation, conflicting and duplicate writes, UTC receipts, separate decision history, session-bound reads, AD15 scope and write gate, and the existing guarded report/appeal entries. Both the route table and Map source remained unchanged. The same shared UUID and calendar validation continues to serve moderation.

The confirmed AD05 gaps were the missing adapter-level global permission check, unbound response identity and unchecked string coercion. AD05 now requires the verified global grant before and after its request. It validates the returned GUID against the captured request, enforces the owner-state and revision/time contract, and drops module records, identities and arbitrary fields. The live panel reads only the current authorized boundary view. Expiry, session change, revoked grants and a newer account selection suppress old results. The HTTP transport and backend remain the authorization enforcement boundary. No client storage, writes or new production access were introduced.

## M6-P0-06 consolidated P0 review

Reviewed the accumulated patch and reports for exact case and account binding, module isolation, authenticated scoped writes, conflict and duplicate handling, redacted receipts, normalized lifecycle and UTC validation, and safe read state. The old Dashboard adapter accepted a bearer without checking the exact client grant, reported a missing status as ok and copied one status into unrelated per-module summaries. Dashboard data also waited for an effect before old-session results disappeared. The new provider verifies the exact global grant before and after HTTP, fences the response to its owner and bearer, and validates readiness through the existing health parser. The boundary gives a newer lookup ownership of its result, masks old-session reads immediately and drops the previous timestamp at refresh start. Duplicate manual refreshes are blocked while loading.

The readiness DTO displays only the supported timestamp and module inventory for an exact ready state. Invalid and unsupported health claims stay outside the UI. Transport details, arbitrary fields and infrastructure metadata are excluded. The prior AD05 and AD14 guards, AD15 write gate, Map implementation and production route table remain unchanged. The patch is reserved for local review before commit.


## M6-P0-07 access-control audit

The protected read requires the exact global `admin.audit.read` grant and explicit deployment opt-in. The adapter checks grant, verified identity, owned-session standing and request currency before accepting a read, then checks standing and revision again before releasing successful results. The backend authorizes before and after database access. The UI binds results to session, read and request generation, aborts obsolete work, and clears results before refresh. Only operation, permission, scope and recorded UTC time reach the presentation from the transport. There is no new storage, mutation or route exposure.


## M6-P0-08 dedicated System Health

The existing authenticated route and Supabase adapter require matching deployment opt-in and the exact global `system.health.read` grant. The adapter revalidates owned-session standing around the read. The frontend masks previous results at refresh start and rejects late completions by request, route and session. A revoked, expired or replaced session cannot publish readiness. The component displays no dependency measurements or infrastructure fields and uses no browser storage for protected results.

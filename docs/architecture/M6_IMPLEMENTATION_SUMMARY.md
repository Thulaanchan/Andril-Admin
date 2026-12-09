# M6 implementation summary

9 December 2026 · Task 02 and Task 06 · P0 · M6

Local changes on Admin `366796b3e357994efa4d4fa72e7e4c705d7a4a3d` correct scope handling in two existing authenticated moderation read paths. A caller's unrelated grants previously influenced AI queue scope, and the case request omitted the required module. Projections could lose scope or use the requested ID when the server omitted it.

- `src/app/core/api/adapters/http-admin-review-provider.ts` reads the existing configured scope, verifies the exact grant, issues the verified backend request, and rejects stale sessions, substituted case IDs and scope mismatches. The AI projection drops foreign or unscoped flags and includes only the authorized status metadata.
- `src/app/core/api/adapters/http-admin-review-provider.spec.ts` tests scoped paths, module denial, substituted/missing response identity, evidence minimization and stale results after logout.
- The reports in this directory record the verified baseline, acceptance status, owners, API dependencies and fresh results. See [QA](M6_QA_TEST_REPORT.md) and [pending work](M6_PENDING_WORK_TRACKER.md).

Acceptance requires passing local checks and review of the diff. Hosted sign-in and moderation acceptance remain separate dependency gates. The work is local and uncommitted pending review and explicit publication authorization.

## M6-P0-02 implementation

Tasks 01–05 are traced to the assigned case workflow and the AI revision gate. Tasks 06–07 are tracked in [QA](M6_QA_TEST_REPORT.md). Task 08 updates the existing seven reports. The requested BRD v2.4-R1 CF-12, AI-03 and Section 12 references could not be checked against the standalone approved BRD. The implementation uses the execution brief and verified backend source at `206a7c257f82d9eba1d253c819c3f15881b3ece8`.

- `src/app/core/api/adapters/admin-auth-api.ts` exposes the conflict status to the caller while retaining the existing unavailable result kind.
- `src/app/core/api/adapters/http-admin-review-provider.ts` preserves the previous scoped AD14/AD15 correction and projects validated AD14 revisions.
- `src/app/core/api/adapters/http-moderation-actions-api.ts` validates exact evidence and decision DTOs, redacts results and verifies case receipt readback.
- `src/app/features/admin/safety/pages/report-details/report-details.component.ts` and its template manage explicit human confirmation, cancellation, one in-flight operation, fresh lookup, and session-bound evidence and receipt state.
- `src/app/features/admin/ai-safety/pages/flag-details/flag-details.component.ts` and its template remove legacy unbound flag writes. Existing AI projections and route gates remain.
- The adjacent specs cover the new execution paths. Existing P0 work remains local and uncommitted. Backend and Flutter were read-only references.

### Local file inventory

The two previous tracked changes are `src/app/core/api/adapters/http-admin-review-provider.ts` and `src/app/core/api/adapters/http-admin-review-provider.spec.ts`. The first also contains the new revision projection. M6-P0-02 additionally changes:

- `src/app/core/api/adapters/admin-auth-api.ts`
- `src/app/core/api/adapters/http-moderation-actions-api.ts`
- `src/app/core/api/adapters/http-moderation-actions-api.spec.ts`
- `src/app/features/admin/safety/pages/report-details/report-details.component.ts`
- `src/app/features/admin/safety/pages/report-details/report-details.component.html`
- `src/app/features/admin/safety/pages/report-details/report-details.component.spec.ts`
- `src/app/features/admin/ai-safety/pages/flag-details/flag-details.component.ts`
- `src/app/features/admin/ai-safety/pages/flag-details/flag-details.component.html`
- `src/app/features/admin/ai-safety/pages/flag-details/flag-details-actions.spec.ts`

Updated reports are `M6_CURRENT_STATUS.md`, `M6_PENDING_WORK_TRACKER.md`, `M6_ADMIN_SECURITY_AUDIT.md`, `M6_MAP_MODERATION_ACCEPTANCE.md`, `M6_API_DEPENDENCIES.md`, `M6_QA_TEST_REPORT.md` and this file. They remain local under `docs/architecture`.

## M6-P0-03 implementation and files

Tasks 01–05 cover lifecycle review, verified assignment, report context, appeal gating and audit correlation. Tasks 06–07 are traced in [QA](M6_QA_TEST_REPORT.md). Task 08 updates the seven existing reports. The standalone BRD v2.4-R1 dated 11 November 2026 was unavailable. CF-12, section 9.1 AI-03, section 12 and section 17 are references from the task brief, with implementation verified against the named backend source.

- `src/app/core/api/adapters/http-admin-review-provider.ts` and `http-admin-review-provider.spec.ts` add allowlisted state, source report reference, and reviewer status projection and regressions.
- `src/app/core/api/adapters/http-moderation-actions-api.ts` and `http-moderation-actions-api.spec.ts` add the verified assignment DTO and redacted receipt, and reject numeric-string decisions.
- `src/app/features/admin/safety/pages/report-details/report-details.component.ts`, `report-details.component.html` and `report-details.component.spec.ts` add accessible human assignment, shared session/permission checks and stale, cancellation, duplicate and terminal-state coverage.
- `src/app/features/admin/safety/pages/reports/reports.component.html` and `reports-navigation.spec.ts` identify the unavailable Admin registry and cover an anonymous appeal URL reaching not-found without an Admin surface.

The existing 11 tracked local changes were preserved. Two additional files changed in this stage. All seven reports stay under `docs/architecture`. Code review is required before any commit or publication.

## M6-P0-04 implementation and files

Tasks 01–07 trace local read safety, historical metadata and the next AD05 task. Tasks 08–09 are covered by the refreshed [QA report](M6_QA_TEST_REPORT.md) and existing architecture reports. The standalone 11 November 2026 BRD v2.4-R1 remained unavailable. CF-12, sections 9.1 AI-03, 12 and 17 are task references. The verified backend source governs fields and behavior.

- `src/app/core/api/adapters/admin-review-boundary.ts` and `admin-review-boundary.spec.ts` add synchronous session-bound reads and regressions for stale results.
- `src/app/core/api/adapters/http-admin-review-provider.ts` and `http-admin-review-provider.spec.ts` add minimized historical decision projection, AD15 pending status validation and exact-case/session lookup regressions.
- `src/app/core/api/adapters/http-moderation-actions-api.ts` shares the strict UTC calendar validator with the existing receipt check. Existing decision and assignment authorization flows stay in place.
- `src/app/features/admin/safety/pages/report-details/report-details.component.ts`, `report-details.component.html` and `report-details.component.spec.ts` add the read-only historical section and coverage for its valid, empty, denied, unavailable, malformed, expired and loading states.

The previous 13 tracked changes were preserved. This stage additionally modifies the two shared review boundary files. All seven M6 reports remain local in `docs/architecture`. The patch is for code review prior to any commit or publication.

## M6-P0-05 implementation and files

Tasks 01–07 cover consolidated review, exact account binding, contract validation, safe AD05 rendering and regression coverage. Tasks 08–09 are in [QA](M6_QA_TEST_REPORT.md) and the seven existing M6 reports. The standalone 11 November 2026 BRD v2.4-R1 review draft was unavailable locally. CF-12 and sections 12, 17.1 and 17.2 are task references, with the implementation traced to backend source.

- `src/app/core/api/adapters/account-standing.ts` adds the owner standing contract projection. `api-field-validation.ts` shares the existing nonempty GUID and UTC calendar validators.
- `src/app/core/api/adapters/admin-auth-api.ts`, `http-admin-review-provider.ts` and `http-admin-review-provider.spec.ts` distinguish malformed successful reads, enforce exact global AD05 authority, and verify identifiers and safe result handling. `http-moderation-actions-api.ts` retains its original validation behavior through the shared validators.
- `src/app/features/admin/users/pages/user-details/user-details.component.ts`, `user-details.component.html` and `user-details.component.spec.ts` add guarded AD05 standing states, a read-only reload, and the account display without personal or module data.
- `src/app/shared/components/review-presentation/review-view.ts` and `review-presentation.ts` add distinct invalid-input and invalid-response states to the existing review presentation model. `src/app/shared/components/operational-review-console/operational-review-state.component.ts` supplies safe messages for those states.

All prior local P0 work and route gates were preserved. The cumulative changes and seven updated reports remain on Admin for review before commit or publication.

## M6-P0-06 implementation and files

Tasks 01–08 cover verified readiness, global authority, response and checkout review. Tasks 09–10 are covered by the refreshed [QA report](M6_QA_TEST_REPORT.md) and existing architecture reports. The standalone 11 November 2026 BRD v2.4-R1 review draft remained unavailable. SC-09 and sections 12, 13.5 and 17 are references from the brief, with contract evidence taken from the verified backend revision.

- `src/app/core/api/adapters/http-dashboard-provider.ts` and `http-dashboard-provider.spec.ts` enforce exact authority and project the verified runtime contract.
- `src/app/core/api/adapters/admin-read-result.ts` exports the shared health projection type and applies the existing strict UTC timestamp validator to readiness.
- `src/app/features/admin/dashboard/models/dashboard-view.ts` adds readiness and safe state types.
- `src/app/features/admin/dashboard/services/dashboard-boundary.ts` and `dashboard-boundary.spec.ts` make session changes synchronous for read protection and guard manual refresh.
- `src/app/features/admin/dashboard/pages/overview/dashboard-route.component.ts`, `dashboard-overview.component.ts`, `dashboard-overview.component.html` and `dashboard-overview.component.spec.ts` wire read-only readiness, accessible states, refresh, and separation from presentation fixtures.

The existing tracked changes, both earlier new source files, and seven reports remain local. Recommended cumulative commit message is `fix(admin): harden account, moderation, and readiness reviews`. The patch is prepared for controlled review, with commit and publication pending explicit authorization.


## M6-P0-07 access-control audit

Changed `src/app/core/api/adapters/admin-read-result.ts`, `src/app/core/api/adapters/admin-auth-api.ts`, `src/app/core/api/adapters/admin-auth-api.spec.ts`, `src/app/core/services/auth/supabase-admin-provider.ts`, `src/app/core/services/auth/supabase-admin-provider.spec.ts`, `src/app/features/admin/shell/pages/protected-admin-read.component.ts`, and `src/app/features/admin/shell/pages/protected-admin-read.component.spec.ts`, plus the seven existing M6 reports. Tasks 01–07 cover contract, authorization, validation, presentation, races, regressions and preservation. Tasks 08–10 are covered by the QA and architecture reports. The standalone BRD v2.4-R1 dated 11 November 2026 was unavailable locally. SC-09 and sections 12, 13.5 and 17 are references from the brief. Local review and separate publication approval are required.


## M6-P0-08 dedicated System Health

P0-08 changes `src/app/core/api/adapters/admin-read-result.ts`, `admin-auth-api.ts`, and `admin-auth-api.spec.ts`, plus `src/app/features/admin/shell/pages/admin-review-route.component.ts`, `admin-review-route.component.spec.ts`, `protected-admin-read.component.ts`, and `protected-admin-read.component.spec.ts`. All seven existing M6 reports are updated. The P0-07 local changes and 40 published checkpoint files were preserved. BRD v2.4-R1 dated 11 November 2026 was unavailable locally. SC-09 and sections 12, 13.5 and 17 remain references from the execution brief. Proposed consolidated commit message is `fix(admin): secure grant audit and system health reads`.

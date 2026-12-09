# M6 QA test report

9 December 2026 · Task 05 and Task 06 · M6

Baseline Admin `366796b3e357994efa4d4fa72e7e4c705d7a4a3d` plus the two local adapter files. Backend evidence is from Develop `206a7c257f82d9eba1d253c819c3f15881b3ece8` and the exact candidates listed below.

## Local execution

| Command | Observation |
| --- | --- |
| `npm.cmd run build -- --configuration development` | Passed |
| `npm.cmd run build -- --configuration production` | Passed |
| `node_modules/.bin/tsc.cmd --noEmit -p tsconfig.app.json` | Passed |
| `node_modules/.bin/tsc.cmd --noEmit -p tsconfig.spec.json` | Passed |
| `npm.cmd test -- --watch=false` | 646 passed across 87 files on sequential rerun. Initial run 645 passed, 1 timed out. |
| `npm.cmd test -- --watch=false --include src/app/**/http-map-moderation-api.spec.ts --include src/app/**/map-review-queue.component.spec.ts --include src/app/**/map-review-policy.spec.ts --include src/app/**/http-admin-review-provider.spec.ts` | 20 passed across 4 files on sequential rerun (13 Map, 7 review adapter). |
| `node tools/verify-production.mjs` | Passed authentication source graph and production marker checks |
| `node --test tests/security/production-isolation.test.mjs` | 20 passed |
| `git diff --check` | Passed |
| `git diff --no-ext-diff --binary HEAD` piped to Gitleaks 8.30.1 `stdin --redact=100 --no-banner --exit-code=42` | No leaks in the tracked code diff or the seven new reports |

Tests used the existing Node v22.23.2 toolchain and `VITEST_MAX_WORKERS=2`. The initial focused adapter run failed before executing tests because a Vitest forks worker failed to respond within 60 seconds. During concurrent builds and tests, the initial focused Map run had 12 passes and a 5-second router-test timeout. The full run under load reported the same Map timeout. Both sequential runs completed with every assertion passing. The worker startup failure and router timeout were consistent with local resource contention and did not reproduce when checks ran sequentially. No test timeout or test configuration was changed. The targeted specs use local synthetic data and mocked HTTP transport. Logs are in `%TEMP%\andril-m6-p0-20261209`.

## CI and live coverage

- Published Admin Foundation CI passed at the exact baseline. [Run 48119542158](https://github.com/Thulaanchan/Andril-Admin/actions/runs/48119542158)
- PR #886 exact candidate ran Member-02 secrets, offline, PostgreSQL and report jobs successfully. Latest Develop passed those jobs, backend build/test and Map PostgreSQL. [PR candidate Member-02 QA](https://github.com/Thulaanchan/Andril-Backend/actions/runs/47757753823) · [Develop Member-02 QA](https://github.com/Thulaanchan/Andril-Backend/actions/runs/48160889534) · [Develop Backend CI](https://github.com/Thulaanchan/Andril-Backend/actions/runs/48160889483) · [Develop Map QA](https://github.com/Thulaanchan/Andril-Backend/actions/runs/48160889606)
- Hosted Admin/Map integration was not executed. Acceptance depends on the approved isolated environment, test accounts, scoped grants, exact configured routes and redacted evidence. Backend CI verifies repository suites and PostgreSQL fixtures.

## M6-P0-02 human moderation verification

9 December 2026 · Tasks 06–07 · Admin `366796b3e357994efa4d4fa72e7e4c705d7a4a3d` plus local P0 changes

| Command | Result |
| --- | --- |
| `npm.cmd test -- --watch=false --include 'src/app/**/http-moderation-actions-api.spec.ts' --include 'src/app/**/report-details*.spec.ts' --include 'src/app/**/flag-details*.spec.ts' --include 'src/app/**/flag-queue*.spec.ts' --include 'src/app/**/http-admin-review-provider.spec.ts' --include 'src/app/**/http-map-moderation-api.spec.ts' --include 'src/app/**/map-review-queue.component.spec.ts' --include 'src/app/**/map-review-policy.spec.ts'` | 82 passed across 12 files on the one-worker rerun, including 13 Map cases. |
| `npm.cmd test -- --watch=false` | 663 passed across 87 files. |
| `npm.cmd run build -- --configuration development` | Passed. |
| `npm.cmd run build -- --configuration production` | Passed. |
| `node_modules/.bin/tsc.cmd --noEmit -p tsconfig.app.json` | Passed. |
| `node_modules/.bin/tsc.cmd --noEmit -p tsconfig.spec.json` | Passed. |
| `node tools/verify-production.mjs` | Passed. |
| `node --test tests/security/production-isolation.test.mjs` | 20 passed. |
| `git diff --check` and redacted Gitleaks 8.30.1 on local source diff and seven reports | Passed. Gitleaks reported no leaks. |

The first focused run with two workers completed 81 tests and hit the existing 5-second Map route-test timeout. The one-worker rerun and full suite passed with the repository's test timeout and configuration unchanged. Synthetic local tests cover scoped evidence, confirmation and cancellation, stale or missing revisions, same-session authority and permission checks, HTTP denial and conflict, redacted receipt binding and the AI revision gate. Logs are in `%TEMP%\andril-m6-p0-02`. Hosted authentication, persistence and browser end-to-end acceptance remain pending.

## M6-P0-03 verification

9 December 2026 · Tasks 06–07 · Admin `366796b3e357994efa4d4fa72e7e4c705d7a4a3d` plus local P0 changes

| Command | Result |
| --- | --- |
| `npm.cmd test -- --watch=false --include 'src/app/**/http-moderation-actions-api.spec.ts' --include 'src/app/**/report-details*.spec.ts' --include 'src/app/**/reports*.spec.ts' --include 'src/app/**/flag-details*.spec.ts' --include 'src/app/**/flag-queue*.spec.ts' --include 'src/app/**/http-admin-review-provider.spec.ts' --include 'src/app/**/http-map-moderation-api.spec.ts' --include 'src/app/**/map-review-queue.component.spec.ts' --include 'src/app/**/map-review-policy.spec.ts'` | 109 passed across 14 files. |
| `npm.cmd test -- --watch=false` | 680 passed across 87 files. |
| `npm.cmd run build -- --configuration development` | Passed. |
| `npm.cmd run build -- --configuration production` | Passed. |
| `node_modules/.bin/tsc.cmd --noEmit -p tsconfig.app.json` and `node_modules/.bin/tsc.cmd --noEmit -p tsconfig.spec.json` | Passed. |
| `node tools/verify-production.mjs` | Passed. |
| `node --test tests/security/production-isolation.test.mjs` | 20 passed. |
| `git diff --check` and Gitleaks 8.30.1 redacted stdin scan of the local source diff and seven reports | Passed. Gitleaks reported no leaks. |

Angular ran with `VITEST_MAX_WORKERS=1`. Repository test configuration and timeouts were unchanged. Synthetic tests cover assignment confirmation and cancellation, permission checks, case/module/reviewer substitution, unscoped responses, stale revisions, terminal states, expiry, duplicate submission, overflow protection, redacted receipts, and the unrecognized appeal route. Existing AD14 decisions, AD15 write guard and 13 Map regressions are included. Logs are under `%TEMP%\andril-m6-p0-03`. Live audit retrieval and authenticated browser acceptance remain pending.

## M6-P0-04 verification

9 December 2026 · Task 08 · Local Admin `366796b3e357994efa4d4fa72e7e4c705d7a4a3d` plus P0 changes

| Command | Result |
| --- | --- |
| `npm.cmd test -- --watch=false --include 'src/app/**/admin-review-boundary.spec.ts' --include 'src/app/**/http-admin-review-provider.spec.ts' --include 'src/app/**/http-moderation-actions-api.spec.ts' --include 'src/app/**/report-details*.spec.ts' --include 'src/app/**/flag-details*.spec.ts' --include 'src/app/**/flag-queue*.spec.ts' --include 'src/app/**/http-map-moderation-api.spec.ts' --include 'src/app/**/map-review-queue.component.spec.ts' --include 'src/app/**/map-review-policy.spec.ts'` | 141 passed across 13 files, including 13 Map regressions. |
| `npm.cmd test -- --watch=false` | 700 passed across 87 files. |
| `npm.cmd run build -- --configuration development` | Passed. |
| `npm.cmd run build -- --configuration production` | Passed. |
| `node_modules/.bin/tsc.cmd --noEmit -p tsconfig.app.json` and `node_modules/.bin/tsc.cmd --noEmit -p tsconfig.spec.json` | Passed. |
| `node tools/verify-production.mjs` | Passed. |
| `node --test tests/security/production-isolation.test.mjs` | 20 passed. |
| `git diff --check` and Gitleaks 8.30.1 redacted stdin scan of the source diff and all seven reports | Passed. Gitleaks reported no leaks. |

Runs used `VITEST_MAX_WORKERS=1` and the existing Angular configuration. Focused and Map tests overlap the full-suite count. Synthetic tests cover historical rendering, missing and malformed fields, impossible dates, read gating, wrong case and scope, late responses, evidence redaction and read-only behavior. Logs are under `%TEMP%\andril-m6-p0-04`. Hosted acceptance remains pending.

## M6-P0-05 verification

9 December 2026 · Task 08 · Admin `366796b3e357994efa4d4fa72e7e4c705d7a4a3d` plus local P0 changes

| Command | Result |
| --- | --- |
| `npm.cmd test -- --watch=false --include 'src/app/**/user-details.component.spec.ts' --include 'src/app/**/admin-review-boundary.spec.ts' --include 'src/app/**/http-admin-review-provider.spec.ts' --include 'src/app/**/http-moderation-actions-api.spec.ts' --include 'src/app/**/report-details*.spec.ts' --include 'src/app/**/flag-details*.spec.ts' --include 'src/app/**/flag-queue*.spec.ts' --include 'src/app/**/http-map-moderation-api.spec.ts' --include 'src/app/**/map-review-queue.component.spec.ts' --include 'src/app/**/map-review-policy.spec.ts'` | 199 passed across 14 files, including 13 Map regressions. |
| `npm.cmd test -- --watch=false` | 745 passed across 87 files. |
| `npm.cmd run build -- --configuration development` and `npm.cmd run build -- --configuration production` | Both passed. |
| `node_modules/.bin/tsc.cmd --noEmit -p tsconfig.app.json` and `node_modules/.bin/tsc.cmd --noEmit -p tsconfig.spec.json` | Both passed. |
| `node tools/verify-production.mjs` | Passed. |
| `node --test tests/security/production-isolation.test.mjs` | 20 passed. |
| `git diff --check` and Gitleaks 8.30.1 `stdin --redact=100 --no-banner --exit-code=42` | Passed. Gitleaks reported no leaks in the tracked diff, both new source files and seven reports. |

The first focused compile reported TS2739 because the shared operational review-state map lacked entries for the new safe statuses. The map was completed and the focused rerun passed. Checks ran sequentially with `VITEST_MAX_WORKERS=1`. Test configuration and assertions were preserved. Focused and Map counts overlap the full suite. Synthetic coverage includes account substitution, GUID semantics, state/revision/date validation, excluded module data, denial, unavailability, not-found and invalid states, expiry, replacement, revocation, late account responses, read-only reload and existing moderation. Logs are under `%TEMP%\andril-m6-p0-05`. Hosted acceptance remains pending.

## M6-P0-06 verification

9 December 2026 · Task 09 · Admin `366796b3e357994efa4d4fa72e7e4c705d7a4a3d` plus local changes

| Command | Result |
| --- | --- |
| `npm.cmd test -- --watch=false --include 'src/app/**/*dashboard*.spec.ts' --include 'src/app/**/admin-auth-api.spec.ts' --include 'src/app/**/user-details.component.spec.ts' --include 'src/app/**/admin-review-boundary.spec.ts' --include 'src/app/**/http-admin-review-provider.spec.ts' --include 'src/app/**/http-moderation-actions-api.spec.ts' --include 'src/app/**/report-details*.spec.ts' --include 'src/app/**/flag-details*.spec.ts' --include 'src/app/**/flag-queue*.spec.ts' --include 'src/app/**/http-map-moderation-api.spec.ts' --include 'src/app/**/map-review-queue.component.spec.ts' --include 'src/app/**/map-review-policy.spec.ts'` | First run timed out starting a Vitest worker and executed no tests. Rerun recorded 262 passed and three existing Map tests timed out. Dashboard and remaining focused suites passed. |
| `npm.cmd test -- --watch=false --include 'src/app/**/http-map-moderation-api.spec.ts' --include 'src/app/**/map-review-queue.component.spec.ts' --include 'src/app/**/map-review-policy.spec.ts'` | Standalone Map rerun passed all 13 tests. |
| `npm.cmd test -- --watch=false` | 780 passed across 87 files. |
| `npm.cmd run build -- --configuration development` and `npm.cmd run build -- --configuration production` | Both passed. |
| `node_modules/.bin/tsc.cmd --noEmit -p tsconfig.app.json` and `node_modules/.bin/tsc.cmd --noEmit -p tsconfig.spec.json` | Both passed. |
| `node tools/verify-production.mjs` | Passed. |
| `node --test tests/security/production-isolation.test.mjs` | 20 passed. |
| `git diff --check` and Gitleaks 8.30.1 `stdin --redact=100 --no-banner --exit-code=42` | Passed. No leaks found in the tracked diff, both new source files, or seven reports. |

Angular checks used `VITEST_MAX_WORKERS=1`. Test assertions, timeouts and configuration were preserved. Focused and Map counts overlap the full-suite result. Logs are under `%TEMP%\andril-m6-p0-06`. Hosted readiness acceptance remains pending.

## M6-P0-07 verification and CI maintenance

Verified from clean Admin checkpoint `6b02c5bb7c51a908e3ab599af12482b9c465645b`. Task 08 verification used `VITEST_MAX_WORKERS=1` and the existing test timeout. All commands are listed below.

- `npm.cmd test -- --watch=false --include 'src/app/**/admin-auth-api.spec.ts' --include 'src/app/**/supabase-admin-provider.spec.ts' --include 'src/app/**/protected-admin-read.component.spec.ts' --include 'src/app/**/*dashboard*.spec.ts' --include 'src/app/**/user-details.component.spec.ts' --include 'src/app/**/http-admin-review-provider.spec.ts' --include 'src/app/**/report-details*.spec.ts' --include 'src/app/**/flag-details*.spec.ts' --include 'src/app/**/flag-queue*.spec.ts'` passed 242 tests in 15 files after correcting a test selector that included shell navigation. An earlier audit-only compile identified a missing permission predicate declaration, which was corrected before the successful run.
- `npm.cmd test -- --watch=false --include 'src/app/**/http-map-moderation-api.spec.ts' --include 'src/app/**/map-review-queue.component.spec.ts' --include 'src/app/**/map-review-policy.spec.ts'` passed 13 tests in three files.
- `npm.cmd test -- --watch=false` passed 798 tests in 87 files. Focused and Map results overlap this total.
- `npm.cmd run build -- --configuration development` and `npm.cmd run build -- --configuration production` passed.
- `node_modules/.bin/tsc.cmd --noEmit -p tsconfig.app.json` and `node_modules/.bin/tsc.cmd --noEmit -p tsconfig.spec.json` passed.
- `node tools/verify-production.mjs` passed. `node --test tests/security/production-isolation.test.mjs` passed all 20 tests.
- `git diff --check` and Gitleaks 8.30.1 `stdin --redact=100 --no-banner --exit-code=42` passed for the complete local patch.

Logs are under `%TEMP%\andril-m6-p0-07`. Hosted audit acceptance remains pending.

Task 09 reviewed the prior [exact-head Foundation run](https://github.com/Thulaanchan/Andril-Admin/actions/runs/48232411149), which passed and warned that `actions/checkout@v4` and `actions/setup-node@v4` target Node.js 20 and were run on Node.js 24. GitHub recommends moving to Node.js 24-native action releases. Review compatible action pins and runner versions separately and retain the existing application Node version unless separately authorized. No workflow or dependency change is included here. [GitHub runtime retirement notice](https://github.blog/changelog/2026-09-23-node-20-is-no-longer-available-in-github-actions/) · [Checkout compatibility](https://github.com/actions/checkout#checkout-v5) · [Setup Node compatibility](https://github.com/actions/setup-node)

## M6-P0-08 verification

Baseline `6b02c5bb7c51a908e3ab599af12482b9c465645b` with preserved P0-07 changes. Task 09 ran sequentially with `VITEST_MAX_WORKERS=1` and the existing timeouts. All suites passed on the first run.

- `npm.cmd test -- --watch=false --include 'src/app/**/admin-review-route.component.spec.ts' --include 'src/app/**/protected-admin-read.component.spec.ts' --include 'src/app/**/admin-auth-api.spec.ts' --include 'src/app/**/supabase-admin-provider.spec.ts' --include 'src/app/**/*dashboard*.spec.ts' --include 'src/app/**/user-details.component.spec.ts' --include 'src/app/**/http-admin-review-provider.spec.ts' --include 'src/app/**/report-details*.spec.ts' --include 'src/app/**/flag-details*.spec.ts' --include 'src/app/**/flag-queue*.spec.ts'` passed 261 tests in 16 files.
- `npm.cmd test -- --watch=false --include 'src/app/**/http-map-moderation-api.spec.ts' --include 'src/app/**/map-review-queue.component.spec.ts' --include 'src/app/**/map-review-policy.spec.ts'` passed 13 tests in three files.
- `npm.cmd test -- --watch=false` passed 812 tests in 87 files. The focused and Map counts overlap the total.
- `npm.cmd run build -- --configuration development` and `npm.cmd run build -- --configuration production` passed.
- `node_modules/.bin/tsc.cmd --noEmit -p tsconfig.app.json` and `node_modules/.bin/tsc.cmd --noEmit -p tsconfig.spec.json` passed.
- `node tools/verify-production.mjs` passed. `node --test tests/security/production-isolation.test.mjs` passed all 20 tests.
- `git diff --check` and Gitleaks 8.30.1 `stdin --redact=100 --no-banner --exit-code=42` passed for the consolidated local patch.

Logs are in `%TEMP%\andril-m6-p0-08`. Hosted acceptance is pending. The P0-07 Node.js compatibility observation remains a separate maintenance item.

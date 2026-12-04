# Andril Admin â€” V4 final proposed Angular folder scaffold

Status: Angular foundation migrated under user-confirmed team authorization AND-M6-FE-TEAM-STANDING-AUTH-20261128. Owner: M6 Lucina. Reviewer: M5. Operational authentication and Admin features remain unavailable. The historical scaffold rationale below is retained for traceability.

## Permanent M6 development workflow (M6-FE-GIT-001)

User-authorized on 29 November 2026. This replaces the previous temporary task-branch and routine-PR workflow for all future M6 Admin frontend work, including M6-FE-003G through M6-FE-003M. Historical branch/PR references in task records describe the earlier workflow and do not override this rule.

- Permanent working and development branch: `Admin`.
- Make commits directly on `Admin` and push normally to `origin/Admin`.
- Never create temporary development, backup or `codex/*` task branches for this workflow.
- Do not create routine pull requests where direct pushes are permitted. Existing PR CI remains available when repository controls require a PR.
- Never modify or push `main`. Never force-push, use destructive reset/clean, or discard unrelated work.
- Preserve all existing implementation, tests, assets and documentation. Inspect and reconcile pending local/remote work before integration or cleanup.
- Respect repository-enforced permissions and branch protection. If direct publication is prohibited, preserve the work and report the exact restriction; do not bypass controls or silently create a task branch.

Before development, verify the official repository identity, current branch, working tree and remote heads. Use the existing `Admin` branch and synchronize by fast-forward only when safe:

```powershell
git status --short
git remote -v
git fetch origin
git switch Admin
git merge --ff-only origin/Admin
```

If there is unrelated uncommitted work, unexpected history or a failed fast-forward, preserve it and reconcile safely before continuing. Do not use a forced update to resolve divergence.

Before every push, review all task-owned tracked and untracked files, stage only reviewed changes, and pass the required verification using the approved Node/npm toolchain:

```powershell
npm.cmd run build -- --configuration development
npm.cmd run build -- --configuration production
npm.cmd test -- --watch=false
node tools/verify-production.mjs
node --test tests/security/production-isolation.test.mjs
git diff --check
git diff --cached --check
```

Commit reviewed changes directly on `Admin`, then publish with `git push origin Admin`. After every push, verify that local `HEAD`, `origin/Admin` and live remote `Admin` agree, confirm the required Admin push CI checks passed for that exact SHA, and leave the working tree clean. A successful push alone does not complete verification. Correct task-owned CI failures on `Admin` with normal commits and pushes.

Current executable scope includes the Angular foundation, AD01 Login, AD02 Verification presentation, and fail-closed session/permission/module boundaries. Operational authentication and Admin business access remain unavailable pending verified backend contracts. Keep production mock isolation and all existing security gates intact. See `docs/architecture/M6-FE-003E.md` and `M6-FE-003F.md` for historical implementation evidence.

### Backend endpoint configuration

Copy `public/backend-config.example.json` to the ignored `public/backend-config.json`
and replace the URL with the approved HTTPS API origin. Supply this file through
the deployment configuration for hosted environments; the same Angular build can
run against development, test, staging, or production without source edits. The
loader rejects HTTP, credentials, paths, queries, fragments, and extra keys.
The backend must allow the exact Admin web origin in `Cors:AllowedOrigins`.
`BackendEndpoint.checkHealth()` probes the public `/health` endpoint without
credentials. This endpoint configuration does not enable Admin authentication or
grant access to protected APIs; those remain unavailable until the approved
Admin identity and authorization contracts are connected and accepted.

## Basis
- Basic Angular workspace screenshot supplied by the team lead: framework bootstrap, root component, routing, CLI/TypeScript configuration and editor folder. SSR files are present in the screenshot but are deferred for the proposed CSR Admin application.
- Andril BRD v2.4-R1, 11 November 2026, sections 12â€“17 (review draft; retained approved rules and explicitly confirmed decisions apply).
- EventParkingReservationSystem / frontend/BookWithUs (uploaded Main-Branch snapshot): Core, Features, Shared; separate component folders and templates; standalone Angular and lazy routes.
- AND-ADMIN-ARCH-001 audit and subsequent review: hybrid feature-local models/services, consolidated Finance, shell navigation ownership, retained QA and testing.

## Organization
- `src/app/core`: application-wide session, permission/scope state, global models/services, API infrastructure and configuration. Global permission evaluation belongs here; role-management business UI belongs to access-control.
- `src/app/features/admin`: business features, with feature-local `models`, `services`, `pages`, `components`. Add local state and route files when justified. Finance has subdomains with separate permission and data boundaries; finance-level models/services/components are for genuine shared finance concerns only.
- `src/app/shared`: reusable UI (including generic page-header), directives, pipes and validators. No dependencies on business features.
- `src/app/features/admin/shell`: navigation, shell layout and route orchestration; no privileged logic in the layout.
- `tests`: cross-cutting test suites, synthetic fixtures and mocks; unit/component/service specs live beside source.
- `docs/qa` and `.github/workflows`: internal checklists, evidence and CI. The QA feature placeholders represent only authorized, sanitized status; they must not expose raw logs, private test evidence, secrets or internal release instructions.

## Security and scope
Exactly three product modules: Learning, Hobbies and Social. Admin is not a fourth module. Backend independently enforces actor, role, resource and module permissions on protected requests. No unrestricted access to hidden profiles, private diaries, chat or media. Finance groups purchased-coin wallet, purchases, transfers, gifts, refunds and ledger review; Flight Points and module XP remain separate. Human review required for major AI sanctions. No removed Hobbies event features. No client-side secrets or privileged keys. Map approval precedes public display and eligible rewards. Exact routes, roles, auth, DTOs, errors, expiry and tooling must be verified against approved backend contracts. Premium administration is pending confirmation of authorized Admin-specific scope and contracts (SC-07); not silently implemented. No new business powers are granted by folder names.

## Initialization and usage
This ZIP has 305 directories below Andril-Admin and 221 zero-byte .gitkeep files, plus this README. Every empty leaf is retained in Git. Extract to a fresh location; do not overlay earlier scaffolds because obsolete folders could remain. Do not replace existing source or initialize another Git history. Once approved, initialize Angular with pinned compatible tooling separately. Angular/CLI/Node/TypeScript versions, styling and test tools remain pending. Future generated files include package.json, package-lock.json, angular.json, tsconfig files, .gitignore, .editorconfig, src/main.ts, src/index.html, global styles, app component/config/routes, environment files, and feature routes/specs as implemented. Actual generated naming depends on the selected CLI and settings. No code, dependencies, credentials, API contracts, live data or executable CI configuration are included. No builds or tests are possible before initialization.

## V3 asset and theme refinement (proposed)
The mobile repository URL was supplied but its contents could not be retrieved in this environment. No mobile-specific conventions or assets are claimed as verified. V3 preserves the entire V2 directory inventory and uses the available BookWithUs snapshot and BRD v2.4-R1. Public assets are non-sensitive static assets only. Font folders are placeholders by role until licensed families are selected; store license notices in fonts/licenses. No font files or logos are bundled. Theme folders are for admin and module-specific visual accents, not separate product apps; approved colors remain governed by the BRD. Add assets and code only when needed. No new admin capabilities or technical decisions are approved.

## V4 framework foundation (planned, not generated)
All V3 directories are retained. The `.vscode/` folder is added for future shared editor settings. The expected initialized project will also contain the files below. These are **not empty placeholders in this ZIP**; generate valid files through a pinned Angular CLI and adapt them after verifying the selected toolchain. Component names shown use the familiar BookWithUs and screenshot convention; CLI naming options vary by version.

```text
Andril-Admin/
â”œâ”€â”€ .editorconfig
â”œâ”€â”€ .gitignore
â”œâ”€â”€ angular.json
â”œâ”€â”€ package.json
â”œâ”€â”€ package-lock.json
â”œâ”€â”€ tsconfig.json
â”œâ”€â”€ tsconfig.app.json
â”œâ”€â”€ tsconfig.spec.json
â”œâ”€â”€ .vscode/
â”‚   â””â”€â”€ (reviewed editor settings as needed)
â”œâ”€â”€ public/
â”‚   â””â”€â”€ favicon.ico (approved branding asset)
â””â”€â”€ src/
    â”œâ”€â”€ index.html
    â”œâ”€â”€ main.ts
    â”œâ”€â”€ styles.css
    â”œâ”€â”€ environments/
    â”‚   â”œâ”€â”€ environment.ts
    â”‚   â””â”€â”€ environment.development.ts
    â””â”€â”€ app/
        â”œâ”€â”€ app.component.ts
        â”œâ”€â”€ app.component.html
        â”œâ”€â”€ app.component.css
        â”œâ”€â”€ app.component.spec.ts
        â”œâ”€â”€ app.config.ts
        â””â”€â”€ app.routes.ts
```

Use `public/` as the single proposed static asset root, configured in `angular.json`; no duplicate `src/assets/` tree. Use client-side rendering for the proposed private dashboard; SSR files (`server.ts`, `main.server.ts`, `app.config.server.ts`) are not included. `node_modules/`, `dist/`, `.angular/`, `.git/`, and secrets are deliberately excluded. The proposed CSS convention, exact Angular version, dependency versions and test tools still need technical selection. No actual font files, brand assets or credentials are included. Remove a `.gitkeep` when its directory receives a real tracked file if it is no longer needed.

## Executable foundation (M6-FE-003E)

Use Node 22.23.2 and npm 10.9.8. Run `npm ci`, `npm run build -- --configuration development`, `npm test -- --watch=false`, `npm run build -- --configuration production`, and `npm run verify:production`. Local verification: `npm start -- --host 127.0.0.1 --port 4200`.

SCSS and standalone client rendering are retained. All routes load a safe unavailable page; no authentication, business service, identity storage or API client is included. The original 209 prototype tests are deferred with their feature batches; foundation tests are separate. No deployment or production readiness is implied. M5 retains merge authority.

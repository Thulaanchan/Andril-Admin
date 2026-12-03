# M6-FE-003M-FE · Final Integrated Frontend QA and Release Readiness

## Baseline and verdicts

The Admin checkpoint starts from `459b95237b9ec1e24471cedefd89bc0e4be8bbf1`. Its 79 reconstructed screens and 13 duplicate decisions remain intact, including AD86 under AD85. The baseline `main` is `c30b762dfa1280edeae8fa5a7fbd965dc573f00f`.

| Area | Verdict | Basis |
|---|---|---|
| UI reconstruction | PASS | 79 canonical IDs with individual implementation and visual evidence |
| Frontend QA | PASS | Integrated navigation, responsive rendering, keyboard, authorization and regression checks passed |
| Dependency security | PASS | M6-FE-SEC-DEP-001 remediated and verified by the clean install, audits and regression suite |
| Backend integration | BLOCKED | Approved operational contracts and trusted Admin grants are unavailable |
| Production release readiness | BLOCKED | Operational integration and product-policy approval are required before a production release |

## Integrated QA and corrections

- Nineteen exact canonical aliases now resolve to existing guarded routes. The canonical AD06 path is ordered ahead of the dynamic user route. Its missing-record view stays unavailable and the existing record-scoped restrictions route still requires an exact ID. Existing route paths and the deliberate unknown-child fallback under Users remain available.
- The shared legacy review wrapper follows the current route parameter, validates opaque IDs with the same validator as the newer routes, rejects malformed IDs before loading, and does not derive authority from a query string. Changing resources clears the prior boundary state before loading. Only components that declare the resource input receive it.
- Clearing the local session now invokes SessionBoundary from the shared account menu, even outside the dashboard. It returns to login and preserves the dashboard's immediate boundary cleanup. Session expiry, existing access guards, resource and module matching, minimization and stale-response rejection remain in force. Learning, Hobbies and Social remain the three product modules. FIX-01 and FIX-07–09 remain in effect.

The isolated Edge pass resolved all 79 canonical entries against Angular routing, checked 79 refreshes, and exercised eight additional nested or alternate entries. It checked 41 rendered links, all nine enabled sidebar destinations and 14 deliberately unavailable sidebar actions. Twelve targeted probes covered AD58–AD60 tab navigation and query fallback, history, malformed IDs, roles navigation, account-menu logout, explicit error routes and keyboard dialogs. The unchanged production route table was verified separately against unauthorized requests. All 78 protected canonical entries redirected to login.

Each canonical entry was rendered at 1920×1080, 1440×900, 1366×768 and 1280×720. The 316 checks found no broken images, horizontal overflow, page errors or non-loopback requests. The historical visual evidence remains linked by ID. The new captures cover the shared shell, the corrected journeys and the isolated default-deny presentation. Keyboard probes tested visible focus, focus containment, Escape, and focus restoration. Both browser contexts and loopback servers closed after verification.

## Dependency checkpoint

The baseline audit identified six Vite advisories on the development and build path `@angular/build@22.2.4 → vite@8.3.0`. The advisory range ended at 8.3.2 in this branch. The dependency-only patch moves Angular Build to the upstream 22.2.5 release, which pins Vite 8.3.5. The existing Angular runtime, Angular CLI 22.2.4, Node 22.23.2, npm 10.9.8, TypeScript and RxJS versions remain compatible and unchanged. There are no dependency overrides. A temporary resolution held the existing direct versions in place to resolve npm's optional-peer selection. The final lock passed a normal `npm ci`. The full audit dropped from two affected dependency entries to zero, the production-only audit also returned zero, and the dependency tree contains only Vite 8.3.5. [Vite patched release](https://github.com/vitejs/vite/releases/tag/v8.3.3) · [Angular compatibility](https://angular.dev/reference/versions)

## Verification and evidence

Both builds passed. The production initial bundle is 381.36 kB, with 91.36 kB estimated transfer size. The configured initial warning and error budgets are 2 MB and 3 MB. There were no build budget warnings. The focused run passed 45 tests. The full suite passed 586 Angular tests, including the 581 baseline tests. All 18 production-isolation tests, the production source and bundle verifier, redacted Gitleaks scans and Git whitespace checks passed.

SHA-256 verification matched all 506 baseline references, 22 supplemental role references, the source archives and shared branding assets. The Desktop evidence includes the final per-screen coverage, prior visual evidence references, current screenshots, changed-file manifest, risk and defect register, audit outputs, test logs, 79-row backend handover, and publication proof.

## Backend handover

The targeted Backend Develop read at `f30a243f135e018c99a03e6512cf387e53b0ab43` found no published Admin route in `contracts/openapi/andril-api.v1.yaml`. The Backend Admin permission reader still denies grants. Ordinary account and domain contracts do not grant Admin authority. The handover matrix lists the required contract and permission authority for each ID and the responsible owner group. The gift-credit policy conflict remains open. Unsupported operations and sensitive data remain unavailable.

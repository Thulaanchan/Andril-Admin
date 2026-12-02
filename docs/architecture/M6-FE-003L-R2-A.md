# M6-FE-003L-R2-A — Infrastructure and security observability

## Scope

This change reconstructs the five canonical Admin screens AD34, AD35, AD36, AD37, and AD39 from the supplied design references. It adds routes, sidebar destinations, reusable operational review presentation, default-safe state handling, and route/component/security checks.

| ID   | Screen                                            | Route                                            |
| ---- | ------------------------------------------------- | ------------------------------------------------ |
| AD34 | System Health & Infrastructure Monitoring Console | `/admin/system/health-monitoring`                |
| AD35 | Backup & Recovery Management Console              | `/settings/backups`                              |
| AD36 | Security & Threat Monitoring Console              | `/security/threat-monitoring`                    |
| AD37 | Security Incident Investigation Console           | `/security/incidents`, `/security/incidents/:id` |
| AD39 | Integration & API Management Console              | `/settings/integrations`                         |

## Presentation and safety

The screens share `OperationalReviewConsoleComponent` and `OperationalReviewStateComponent` inside the existing Admin shell. Each page retains the canonical screen heading, page hierarchy, metric slots, panels, safe detail drawer, and approved navigation.

All five routes use the existing authenticated guard. Their review adapters default to unavailable and reject ready operational payloads at the presentation boundary. Security threat and incident payloads are discarded by `projectSecurityObservabilityReview`; only an allowlisted non-ready status may pass through. Resource IDs are not rendered as identities or event content.

The detail drawers explain the access and contract requirements. Every operational or mutation control remains disabled. Attempts do not probe services, start a backup, block an IP, modify an integration, or claim an incident action succeeded. The feature adds no backend endpoint, DTO, permission, role, credential storage, or synthetic operational record.

## Backend contract review

The reviewed backend OpenAPI contains no `/api/v1/admin` paths. Its public `GET /health` describes API process responsiveness only and cannot support a system health, backup, security event, incident, or integration dashboard. The reviewed Admin permission reader remains deny-all pending a trusted grant source. The frontend therefore remains presentation-only and fail-closed.

## Verification

Final checks on the implementation include 499 Angular tests across 65 files, 14 production-isolation tests, the production source-marker verifier, development and production builds, and `git diff --check`. Browser evidence contains 20 screen/viewport cases (five screens by four desktop sizes), five safe information drawer cases, and five guarded-route checks. No console errors, broken images, horizontal overflow, or external requests were recorded.

The screenshot harness used temporary local preview routes solely to render authenticated screen content. Those routes were removed before final builds and are absent from the committed route table. The real routes were separately checked to redirect to login in the normal unauthenticated runtime.

## Remaining dependency

Approved operational read contracts and trusted permission grants are still missing. Backup/restore, health telemetry, integration status, security event retrieval, incident evidence, retention, and mutation authority must be reviewed by backend owners before live data or actions are connected.

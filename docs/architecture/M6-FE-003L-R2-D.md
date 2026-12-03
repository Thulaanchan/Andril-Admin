# M6-FE-003L-R2-D · Audit and Reporting Reconstruction

## Source and scope

R2-D starts from Admin `96b98b7952fa626418d607409e8e82406fcb61e3`, with 63 of 79 canonical IDs published. The final screen register supplies the canonical titles and the corrected navigation map supplies the routes. Each reference stem below has a primary HTML, PNG, and `_Spec.md` file. Each alternate has a distinct HTML and PNG. The reconstructions use the canonical HTML, screenshots and specifications as their presentation source. The originals are read-only.

| ID | Canonical title | Route | Reference stem | Alternate states |
|---|---|---|---|---|
| AD70 | Audit Event State Diff & Before/After Snapshot Inspector | `/security/audit-logs/compare/:id` | `15_Security_And_Audit/AD70_Audit_Log_Change_Comparison` | AD70_Log_ContextDrawer, AD70_Export_DiffModal |
| AD71 | Audit Log Data Export & Compliance Report Builder | `/security/audit-reports/export` | `15_Security_And_Audit/AD71_Audit_Log_Export_Reports` | AD71_Report_PreviewDrawer, AD71_Download_ReportModal |
| AD72 | Recurring Audit Report Job Schedules & Dispatch Registry | `/security/audit-reports/schedules` | `15_Security_And_Audit/AD72_Scheduled_Audit_Reports` | AD72_Schedule_EditorDrawer, AD72_Delete_ScheduleModal |
| AD73 | Scheduled Report Job Run History & Artifact Ledger | `/security/audit-reports/executions/:id` | `15_Security_And_Audit/AD73_Report_Execution_Details` | AD73_Full_LogDrawer, AD73_Resend_EmailModal |
| AD74 | Report Execution Failure Forensics & Manual Retry Console | `/security/audit-reports/failures/:id` | `15_Security_And_Audit/AD74_Scheduled_Report_Failure_Investigation` | AD74_Query_OptimizerDrawer, AD74_Retry_ConfirmModal |
| AD75 | Audit Reporting Defaults & Recipient Routing Policies | `/security/audit-reports/settings` | `15_Security_And_Audit/AD75_Audit_Report_Scheduling_Settings` | AD75_Recipient_AddDrawer, AD75_Save_SettingsModal |
| AD76 | Audit Report Dispatch Telemetry & Transmission Ledger | `/security/audit-reports/delivery-history` | `15_Security_And_Audit/AD76_Audit_Report_Notification_Delivery` | AD76_Notification_PayloadDrawer, AD76_Resend_ConfirmModal |
| AD83 | Export Permission Access Audit & Staff Clearance Dossier | `/security/audit-reports/export-permissions` | `15_Security_And_Audit/AD83_Report_Export_Permission_Access_Audit` | AD83_Audit_DrilldownDrawer, AD83_Export_AuditModal |

The eight displays use the shared Admin Shell, CanonicalReviewComponent, OperationalReviewStateComponent and accessible modal. They are configured in `src/app/features/admin/audit-logs/pages/audit-reporting/audit-reporting.ts` and registered in `src/app/features/admin/audit-logs/report-review.routes.ts`. The registry titles appear in the Angular headings. Side-by-side evidence retains the original design headings and documents presentation differences.

## Navigation

AD27 links to AD71 and remains the destination for returning from AD70. Its AD69 consolidation remains in effect. AD77 links to AD72 and AD76. AD78 and AD79 link to AD72. AD80, AD81 and AD82 link to AD76. These paths are supported by the original governance designs and use the established route guards. The source-approved AD71, AD72, AD75, AD76, and AD83 static destinations can be reached without creating record identifiers. AD70, AD73, and AD74 require exact opaque event or run identifiers. There are no links with fabricated IDs. Pending access-review destinations stay unavailable.

## Backend contract and security boundary

Backend Develop was inspected at `5b310cf5dbabe1767b213cff4ad60029dd32a75f`. The published `contracts/openapi/andril-api.v1.yaml` contains end-user notification list, detail and read operations. It contains no applicable admin audit event, report generation, scheduling, retention, artifact export, report re-dispatch or export-grant operations. The implementation in `src/Andril.API/Authorization/Admin/DenyAllAdminPermissionReader.cs` returns false. End-user notification operations cannot provide administrative delivery authority.

The route guard and review boundary retain default-deny grants, exact screen and resource matching, session invalidation, module isolation and stale-response rejection. The shared projection strips unverified ready payloads before storage in the route view and again at the component input. Missing values appear as Unavailable. The source identities, audit events, report executions, raw logs and payloads, signed artifacts, totals and apparent outcomes are omitted. Configuration fields and operational controls are disabled. Inspecting an overlay does not submit any action. FIX-01 and FIX-07–09 continue to apply. M6-FE-SEC-DEP-001 and the gift-credit conflict remain open. No backend edits or deployment are included.

## Evidence

The requested Desktop evidence directory contains four primary captures per screen, all 16 alternate captures, original/Angular comparisons, the 79-screen reconciliation, source and asset hashes, a changed-file manifest, the local verification logs and the publication record. The isolated rendering harness is kept outside the application. Production URL authorization is verified separately.


## Verification results

The development and production builds, 73 focused Angular tests, full 561-test Angular suite, 17 production-isolation tests, production verifier and Git whitespace check passed. The full suite preserves the 542 baseline tests and the isolation suite preserves the 16 baseline tests. The separate loopback-only Edge run confirmed all 32 primary views at 1920×1080, 1440×900, 1366×768 and 1280×720, plus all 16 original drawers and dialogs. Each alternate passed keyboard activation, focus trapping and focus restoration. All eight unauthenticated production URLs redirected to login. No unguarded preview routes are present in the production build. The browser and its local servers shut down on completion.

All eight screens and alternate pairs match their source structure with the documented shared-shell, unavailable-data and disabled-control differences. The side-by-side images and screen review CSV record the individual differences. All 506 extracted original files match their recorded SHA-256 hashes. The shell brand mark, logo and navigation sprite were reused without new imports.

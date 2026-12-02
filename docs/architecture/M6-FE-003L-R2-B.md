# M6-FE-003L-R2-B

## Checkpoints

B1 notice delivery and triage, B2 templates and dispatch policy, B3 campaigns and segments, and B4 staff delivery and report governance are implemented in the local Admin checkout. The individual visual review below determines release acceptance.

## Scope and verification

- The local work starts at Admin `f2e9069b83af54e1f606b25a035d7db6d0e886a8`. B1–B4 have 18 guarded routes and two retained AD58 views. The resource boundary validates bounded identifiers and clears stale views on navigation. Invalid or duplicate tab parameters select the AD58 overview.
- AD44 stays in AD23, AD50 in AD49, AD53 in AD52, and AD57 in AD56. AD59 and AD60 keep their canonical credit inside AD58. The AD72 and AD76 destinations are unavailable pending R2-D.
- Development and production builds passed under Node 22.23.2 and npm 10.9.8. Angular ran 526 checks across 66 files, including the existing 499. Production isolation ran 15 checks, including the existing 14. The production verifier and Git whitespace checks passed.
- Isolated headless Edge captured 80 primary views and 40 alternate views. All 20 production URL cases redirected an unauthenticated session to login. The isolated presentation entry point remained outside the repository, and browser requests were limited to loopback. Escape and opener-focus restoration were verified for the 40 alternate states.
- All 506 extracted reference files matched the SHA-256 baseline. The reference and browser output folders are outside the public checkout.

## Backend limits

The targeted Backend Develop review at `5b310cf5dbabe1767b213cff4ad60029dd32a75f` found no published Admin route contract for this batch and a deny-all Admin permission reader. M4 retains notification ownership. Reads and operations remain unavailable pending approved contracts and grants. Missing metrics display Unavailable. Restricted data, fabricated outcomes and simulated mutations are excluded. Existing FIX-01 and FIX-07–09 constraints continue to apply. M6-FE-SEC-DEP-001 and the gift-credit conflict remain open.

## Screen mappings and visual review

| ID | Canonical design | Route or embedded view | Alternate references | Visual review |
|---|---|---|---|---|
| AD45 — System Notice Details & Performance Analytics | `12_Notifications/AD45_Notice_Details_Analytics.html` | `/notifications/:id` | AD45_Delivery_Log_Drawer, AD45_Export_Report_Modal | MATCHED WITH DOCUMENTED DIFFERENCES. Notice summary and outcomes preserve their positions. Trend data is unavailable, and the exception drawer shows categories without recipient details. |
| AD46 — Multi-Channel Notification Delivery Ledger | `12_Notifications/AD46_Notification_Delivery_Logs.html` | `/notifications/delivery-logs` | AD46_Log_Detail_Drawer, AD46_Resend_Retry_Modal | MATCHED WITH DOCUMENTED DIFFERENCES. The delivery ledger and selected-log panel use a single unavailable row. The trace drawer retains a diagnostic surface with its payload withheld. |
| AD47 — Notification Dispatch Failure Diagnostic & Triage | `12_Notifications/AD47_Notification_Failure_Investigation.html` | `/notifications/failures/:id` | AD47_Recipient_ErrorDrawer, AD47_Targeted_RetryModal | MATCHED WITH DOCUMENTED DIFFERENCES. The incident queue, diagnostic panels and triage table retain their layout. Permanent-failure and retry information is shown without counts or recipients. |
| AD49 — Notification Message Template Library & Governance | `12_Notifications/AD49_Notification_Templates.html` | `/notifications/templates` | AD49_Template_EditorDrawer, AD49_Template_PublishModal | MATCHED WITH DOCUMENTED DIFFERENCES. The catalog and device-preview panel remain visible. The preview, editor fields and publication comparison contain no notification copy. |
| AD48 — Notification Dispatch Policies & Priority Rules | `12_Notifications/AD48_Notification_Rules_Preferences.html` | `/notifications/rules` | AD48_Rule_EditorDrawer, AD48_Rule_ConfirmModal | MATCHED WITH DOCUMENTED DIFFERENCES. The rules table and four configuration views retain the navigation. Editing and activation remain disabled and policy values are unavailable. |
| AD51 — Scheduled Notification Campaigns Directory | `12_Notifications/AD51_Notification_Campaigns.html` | `/notifications/campaigns` | AD51_Campaign_DetailDrawer, AD51_Campaign_PauseModal | MATCHED WITH DOCUMENTED DIFFERENCES. The campaign directory and preview retain the split-panel layout. The state tabs show unavailable records and the pause confirmation is inert. |
| AD55 — User Audience Segments Directory & Predicate Rules | `12_Notifications/AD55_Audience_Segmentation.html` | `/notifications/audience` | AD55_Segment_EditorDrawer, AD55_Segment_DeleteModal | MATCHED WITH DOCUMENTED DIFFERENCES. The roster, module views and selected-segment inspector are retained. Predicate values and deletion authority are unavailable. |
| AD56 — Audience Segment Definition & Filter Rule Builder | `12_Notifications/AD56_Create_Segment_Wizard.html` | `/notifications/audience/create` | AD56_Audience_BreakdownDrawer, AD56_Save_ConfirmModal | MATCHED WITH DOCUMENTED DIFFERENCES. Three selectable steps and the audience estimate panel are retained. The breakdown and save state omit simulated counts and mutations. |
| AD58 — Segment Profile & Longitudinal Growth Analytics | `12_Notifications/AD58_Segment_Details_Analytics.html` | `/notifications/audience/segments/:id` | AD58_Segment_UsageDrawer, AD58_Deactivate_ConfirmModal | MATCHED WITH DOCUMENTED DIFFERENCES. Overview, usage and change history share the parent. The reach and linked campaign panels show unavailable data. |
| AD59 — Segment Campaign Usage History Tab | `12_Notifications/AD59_Segment_Usage_History.html` | `/notifications/audience/segments/:id?tab=usage` | AD59_Campaign_DrilldownDrawer, AD59_Export_UsageModal | MATCHED WITH DOCUMENTED DIFFERENCES. The usage ledger, summary, trend and timeline retain the embedded layout. Export scope and campaign details remain unavailable. |
| AD60 — Segment Rule Revision History & Diff Tab | `12_Notifications/AD60_Segment_Change_History.html` | `/notifications/audience/segments/:id?tab=history` | AD60_Version_DiffDrawer, AD60_Rollback_ConfirmModal | MATCHED WITH DOCUMENTED DIFFERENCES. The history table and side-by-side version review remain visible without revision values or staff identities. Rollback is inert. |
| AD52 — Multi-Step Notification Campaign Authoring Wizard | `12_Notifications/AD52_Create_Campaign_Wizard.html` | `/notifications/campaigns/create` | AD52_Audience_FilterDrawer, AD52_Schedule_ConfirmModal | MATCHED WITH DOCUMENTED DIFFERENCES. Four selectable review steps retain their sequence. Audience, message and schedule fields are disabled, and device preview has no message body. |
| AD54 — Notification Campaign Performance & Engagement Analytics | `12_Notifications/AD54_Campaign_Analytics.html` | `/notifications/campaigns/:id/analytics` | AD54_Campaign_MetricDrawer, AD54_Export_ReportModal | MATCHED WITH DOCUMENTED DIFFERENCES. The trend, module reach and campaign-detail regions are retained. Charts show their unavailable state and the export selectors are disabled. |
| AD61 — Audience Cohort Version Comparison Matrix | `13_Analytics/AD61_Segment_Version_Comparison.html` | `/analytics/audience-comparison` | AD61_Segment_DrilldownDrawer, AD61_Export_ReportModal | MATCHED WITH DOCUMENTED DIFFERENCES. The cohort comparison chart and version matrix are retained. Both snapshots and export scope remain unavailable. |
| AD77 — Staff Delivery Failure Forensics & Address Remediation | `15_Security_And_Audit/AD77_Notification_Delivery_Failure_Investigation.html` | `/security/audit-reports/delivery-failures/:id` | AD77_Recipient_UpdateDrawer, AD77_Delivery_RetryModal | MATCHED WITH DOCUMENTED DIFFERENCES. The staff failure summary, remediation workspace, lifecycle and attempt ledger retain separate regions. Recipient identity, addresses and raw diagnostics are withheld. |
| AD78 — Automated Retry Backoff Policies & Failure Alert Rules | `15_Security_And_Audit/AD78_Notification_Retry_Rules_Alerts.html` | `/security/audit-reports/retry-rules` | AD78_Backoff_EditorDrawer, AD78_Save_RulesModal | MATCHED WITH DOCUMENTED DIFFERENCES. The backoff, alert-routing and recent alert regions are retained. The curve and operational configuration remain unavailable. |
| AD79 — Notification Retry Telemetry & Operational Health Analytics | `15_Security_And_Audit/AD79_Notification_Retry_Monitoring_Analytics.html` | `/security/audit-reports/retry-analytics` | AD79_Retry_DetailDrawer, AD79_Export_AnalyticsModal | MATCHED WITH DOCUMENTED DIFFERENCES. The retry outcome, trend, causes and activity ledger are retained. Telemetry charts, trace data and export authority remain unavailable. |
| AD80 — Notification Retry Performance Executive Audit Report | `15_Security_And_Audit/AD80_Notification_Retry_Performance_Report.html` | `/security/audit-reports/retry-performance` | AD80_Filter_Drawer, AD80_Generate_ReportModal | MATCHED WITH DOCUMENTED DIFFERENCES. The module, outcome and failure panels remain above the report history. The report scopes and formats are disabled. |
| AD81 — Report Execution Details & Longitudinal Historical Audit | `15_Security_And_Audit/AD81_Notification_Report_Details_Audit.html` | `/security/audit-reports/details/:id` | AD81_Notification_DrilldownDrawer, AD81_Download_ArtifactModal | MATCHED WITH DOCUMENTED DIFFERENCES. The execution summary, module matrix, audit trail and sample ledger are retained. Dispatch payloads and signed artifact details are withheld. |
| AD82 — Report Export Download Governance & Access History | `15_Security_And_Audit/AD82_Notification_Export_Access_Download_History.html` | `/security/audit-reports/export-access` | AD82_Role_PermissionDrawer, AD82_Quick_ExportModal | MATCHED WITH DOCUMENTED DIFFERENCES. The permission, summary, quick export, module, trend, and history regions are retained. Grant editing and export actions are disabled. |

## Asset manifest

| Source | Destination | SHA-256 | Usage and provenance |
|---|---|---|---|
| 01_Design_System/andril_icon_mark.png | public/brand/andril_icon_mark.png | 933A7DE0512E290DC61CC6F77CEA27831A4E7AEB0DB363A5F02BBD939AB03C2A | Brand mark. Original project asset. Identical prototype and checkout hashes. |
| 01_Design_System/andril_logo_crop.png | public/brand/andril_logo_crop.png | 2B7AC610E32EC917C0E2BD9FC28C1FF9390DDFA411FAB0EA82AA9727FF6A0A5C | Header and sidebar brand. Original project asset. Identical prototype and checkout hashes. |
| Existing Admin navigation sprite | public/icons/navigation/admin-navigation.svg | 83FB64C7C9CD4C6444BE5E4293B729628B771E0C96D5836D8713EAC0D241E4AA | Admin Shell navigation. Existing project-derived SVG. Reused without edits. |

## Changed files

- `docs/architecture/M6-FE-003L-R2-B.md`
- `src/app/app.routes.ts`
- `src/app/features/admin/analytics/audience-review.routes.ts`
- `src/app/features/admin/analytics/pages/audience-comparison/audience-comparison.ts`
- `src/app/features/admin/audit-logs/pages/report-governance/report-governance.ts`
- `src/app/features/admin/audit-logs/report-review.routes.ts`
- `src/app/features/admin/notifications/notifications-review.routes.ts`
- `src/app/features/admin/notifications/pages/console/notifications-console.component.html`
- `src/app/features/admin/notifications/pages/console/notifications-console.component.scss`
- `src/app/features/admin/notifications/pages/console/notifications-console.component.spec.ts`
- `src/app/features/admin/notifications/pages/console/notifications-console.component.ts`
- `src/app/features/admin/notifications/pages/review/campaigns-and-segments.ts`
- `src/app/features/admin/notifications/pages/review/notice-delivery.ts`
- `src/app/features/admin/notifications/pages/review/templates-and-rules.ts`
- `src/app/features/admin/security/pages/staff-delivery/staff-delivery.ts`
- `src/app/features/admin/shell/pages/canonical-review-route.component.ts`
- `src/app/features/admin/shell/pages/canonical-review-route.spec.ts`
- `src/app/features/admin/shell/pages/canonical-review-route.ts`
- `src/app/shared/components/canonical-review/canonical-review.component.html`
- `src/app/shared/components/canonical-review/canonical-review.component.scss`
- `src/app/shared/components/canonical-review/canonical-review.component.ts`
- `src/app/shared/components/canonical-review/canonical-review.model.ts`
- `src/app/shared/components/modal/modal.component.ts`
- `src/app/shared/components/operational-review-console/operational-review-state.component.ts`
- `tests/security/production-isolation.test.mjs`
- `tools/verify-production.mjs`

# M6-FE-003L-R2-C · Analytics and Activity Escalation

## Baseline and source decisions

Frontend Admin started at `f322abb6f018b14ca30479a1f5450668e984ab4c` with 56 of 79 canonical IDs published. The final canonical register and corrected navigation map supply the exact titles and routes. The Analytics prototype consolidates AD62–AD67 into broad tabs and an investigation drawer. The distinct canonical HTML/PNG pairs take precedence for presentation. AD68 is owned by Security and reconstructed from its dedicated design. AD69 remains merged into AD27. The full reconciliation retains both AD58 tabs among 79 canonical IDs and excludes the 13 approved legacy duplicates.

## Screen mappings and visual review

| ID and canonical title | Canonical route | Reference HTML | Alternate references | Visual acceptance |
|---|---|---|---|---|
| AD62 — Audience Behavioral Demographics & Module Distribution | `/analytics/audience-insights` | `13_Analytics/AD62_Audience_Insights_Analytics.html` | AD62_Segment_DetailDrawer, AD62_Export_InsightsModal | MATCHED WITH DOCUMENTED DIFFERENCES. Two-part composition panel, macro insights and cohort table retained. Module values and exports remain unavailable. |
| AD63 — Multi-Module Engagement Funnel & Interaction Telemetry | `/analytics/engagement` | `13_Analytics/AD63_Audience_Engagement_Insights.html` | AD63_Funnel_DetailDrawer, AD63_Export_EngagementModal | MATCHED WITH DOCUMENTED DIFFERENCES. Four-stage funnel, module contribution and telemetry ledger retained. No stage widths imply an observed rate. |
| AD64 — Longitudinal Cohort Retention & Churn Analysis | `/analytics/retention` | `13_Analytics/AD64_Audience_Retention_Analytics.html` | AD64_Cohort_DrilldownDrawer, AD64_Export_RetentionModal | MATCHED WITH DOCUMENTED DIFFERENCES. The cohort matrix preserves its aging columns and neutral unavailable cells. The benchmark chart has no data trace. |
| AD65 — User Activity & Behavioral Telemetry Analytics | `/analytics/user-activity` | `13_Analytics/AD65_User_Activity_Analytics.html` | AD65_User_DetailDrawer, AD65_Export_ActivityModal | MATCHED WITH DOCUMENTED DIFFERENCES. The activity directory and user inspector retain their split layout. Private identities and individual telemetry remain withheld. |
| AD66 — Individual User Action Event Timeline | `/analytics/user-timeline` | `13_Analytics/AD66_User_Activity_Timeline.html` | AD66_Event_DetailDrawer, AD66_Filter_CategoryModal | MATCHED WITH DOCUMENTED DIFFERENCES. The event timeline and selected-event panel remain distinct. The route has no invented user parameter and shows no event evidence. |
| AD67 — Specific User Action Event Deep-Dive Investigation | `/analytics/events/:id` | `13_Analytics/AD67_Activity_Event_Investigation.html` | AD67_Investigation_NoteDrawer, AD67_Event_ReviewModal | MATCHED WITH DOCUMENTED DIFFERENCES. The three-column event, audit, and client-review workspaces retain their structure. Raw context is withheld and note, review and escalation actions are inert. |
| AD68 — Administrative Action Escalation & Incident Resolution | `/security/escalations/:id` | `15_Security_And_Audit/AD68_Activity_Escalation_Resolution.html` | AD68_Case_EvidenceDrawer, AD68_Resolution_ConfirmModal | MATCHED WITH DOCUMENTED DIFFERENCES. Case overview, evidence history, timeline and disabled resolution fields retain their separate regions. Authorized human review remains required for major sanctions. |

## Security and backend

The targeted Backend Develop read at `5b310cf5dbabe1767b213cff4ad60029dd32a75f` covered `contracts/openapi/andril-api.v1.yaml` and `src/Andril.API/Authorization/Admin/DenyAllAdminPermissionReader.cs`. No applicable Admin analytics, event-investigation or escalation contract is published there. The grant reader returns false. Verified role, module and resource authority remains a prerequisite. The three product modules remain Learning, Hobbies and Social.

The existing session, permission and review boundaries remain authoritative. Route-param validation and stale response rejection remain in the common boundary. The R2-C review projection discards unverified ready payloads before component input. Missing values are Unavailable. The shared boundary test verifies an authorized explicit zero remains distinct from an absent field and that cross-module and restricted evidence are dropped. Audit fields, device context, communications and identifying activity remain withheld. AI signals are advisory, and any major sanction requires an authorized human decision. Production contains no functional escalation, note submission, export, or sanction path. FIX-01 and FIX-07–09 continue to apply. M6-FE-SEC-DEP-001 and the gift-credit conflict remain open.

## Verification

- Development and production builds passed with Node 22.23.2 and npm 10.9.8. Angular passed 542 tests including all 526 baseline tests, and production isolation passed 16 including all 15 baseline tests. The production source/marker verifier and Git whitespace check passed.
- Isolated headless Edge captured 28 primary presentations at 1920×1080, 1440×900, 1366×768 and 1280×720, plus all 14 alternate states. All seven real production URLs redirected an unauthorized session to login. The external harness blocked non-loopback requests and verified Escape and focus restoration. Both alternate states for each ID matched their source layout with the documented read-only and redaction differences. No preview route was registered in the production application.
- The packaged output contains per-screen evidence, the source integrity manifest and the 79-screen reconciliation. All 506 extracted reference files matched the SHA-256 baseline.
- Presentation code reuses AD24 and AD61 navigation, the shared Admin Shell and review boundary, and the accessible modal. Composition, funnel, cohort, timeline and resolver controls use separate semantic layouts with unavailable values.

## Reused assets

| Source | Destination | SHA-256 | Use and provenance |
|---|---|---|---|
| 01_Design_System/andril_icon_mark.png | public/brand/andril_icon_mark.png | 933A7DE0512E290DC61CC6F77CEA27831A4E7AEB0DB363A5F02BBD939AB03C2A | Shell brand mark. User-supplied project asset. Same source and destination SHA-256. |
| 01_Design_System/andril_logo_crop.png | public/brand/andril_logo_crop.png | 2B7AC610E32EC917C0E2BD9FC28C1FF9390DDFA411FAB0EA82AA9727FF6A0A5C | Shell logo. User-supplied project asset. Same source and destination SHA-256. |
| Existing Admin navigation sprite | public/icons/navigation/admin-navigation.svg | 83FB64C7C9CD4C6444BE5E4293B729628B771E0C96D5836D8713EAC0D241E4AA | Shell navigation. Existing project-derived SVG, reused in place. |

## Changed files

- `docs/architecture/M6-FE-003L-R2-C.md`
- `src/app/app.routes.ts`
- `src/app/features/admin/analytics/audience-review.routes.ts`
- `src/app/features/admin/analytics/pages/activity-review/activity-analytics.ts`
- `src/app/features/admin/analytics/pages/activity-review/activity-review.spec.ts`
- `src/app/features/admin/analytics/pages/activity-review/audience-analytics.ts`
- `src/app/features/admin/analytics/pages/reports/analytics-reports.component.html`
- `src/app/features/admin/analytics/pages/reports/analytics-reports.component.scss`
- `src/app/features/admin/analytics/pages/reports/analytics-reports.component.spec.ts`
- `src/app/features/admin/analytics/pages/reports/analytics-reports.component.ts`
- `src/app/features/admin/security/activity-escalation.routes.ts`
- `src/app/features/admin/security/pages/activity-escalation/activity-escalation.ts`
- `src/app/features/admin/shell/pages/canonical-review-route.spec.ts`
- `src/app/shared/components/canonical-review/canonical-review.component.html`
- `src/app/shared/components/canonical-review/canonical-review.component.scss`
- `src/app/shared/components/canonical-review/canonical-review.model.ts`
- `tests/security/production-isolation.test.mjs`
- `tools/verify-production.mjs`

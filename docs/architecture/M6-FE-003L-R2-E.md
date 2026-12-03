# M6-FE-003L-R2-E · Access Review and Remediation

## Sources and screen mappings

R2-E continues the 71-screen Admin checkpoint at `cd0b919fd2650f37e963c01d5c0cbbcc8d8e240a`. The final register supplies the titles and the corrected navigation map supplies the routes. Each reference stem has an original HTML, PNG and `_Spec.md`. Each alternate has its own HTML and PNG. The Roles archive supplied AD84 and AD85. The previously verified Security & Audit archive supplied AD87–AD92. The Angular class names in the specifications are prototype mappings. The implementation reuses the shared CanonicalReviewComponent and modal from the maintained Admin repository.

| ID | Exact canonical title | Route | Reference stem | Prototype component | Alternates |
|---|---|---|---|---|---|
| AD84 | Dual-Control Permission Change Review & Authorization | `/settings/roles/permission-requests` | `14_Roles_And_Permissions/AD84_Role_Permission_Review_Confirmation` | `AD84RolePermissionReviewConfirmationComponent` | AD84_Review_NotesDrawer, AD84_Approve_ConfirmModal |
| AD85 | Privileged Role Permission Change Audit Trail | `/settings/roles/audit-trail` | `14_Roles_And_Permissions/AD85_Role_Permission_Audit_History` | `AD85RolePermissionAuditHistoryComponent` | AD85_Change_DiffDrawer, AD85_Export_AuditModal |
| AD87 | Privileged Admin Access Violation Forensic Investigation | `/security/incidents/access-violations/:id` | `15_Security_And_Audit/AD87_Admin_Access_Violation_Investigation` | `AD87AdminAccessViolationInvestigationComponent` | AD87_Evidence_LogDrawer, AD87_Resolution_ConfirmModal |
| AD88 | Admin Access Review & Privilege Risk Assessment Console | `/security/access-review/risk-assessment` | `15_Security_And_Audit/AD88_Admin_Access_Review_Risk_Assessment` | `AD88AdminAccessReviewRiskAssessmentComponent` | AD88_Risk_FactorDrawer, AD88_Run_ReviewModal |
| AD89 | Admin Privilege Risk Diagnostics & Remediation Plan Formulator | `/security/access-review/remediation/plan/:adminId` | `15_Security_And_Audit/AD89_Admin_Permission_Risk_Details_Remediation` | `AD89AdminPermissionRiskDetailsRemediationComponent` | AD89_Risk_Factor_DrilldownDrawer, AD89_Create_RemediationModal |
| AD90 | Privileged Remediation Review & Dual-Control Approval | `/security/access-review/remediation/approval/:requestId` | `15_Security_And_Audit/AD90_Admin_Permission_Remediation_Review_Approval` | `AD90AdminPermissionRemediationReviewApprovalComponent` | AD90_Permission_DiffDrawer, AD90_Approve_RemediationModal |
| AD91 | Remediation Technical Execution, Token Revocation & Perimeter Verification | `/security/access-review/remediation/execution/:requestId` | `15_Security_And_Audit/AD91_Admin_Permission_Remediation_Execution_Verification` | `AD91AdminPermissionRemediationExecutionVerificationComponent` | AD91_Verification_LogDrawer, AD91_Confirm_ExecutionModal |
| AD92 | Executive Remediation Verification Report & Compliance Audit History | `/security/access-review/remediation/audit-history` | `15_Security_And_Audit/AD92_Admin_Permission_Remediation_Audit_History` | `AD92AdminPermissionRemediationAuditHistoryComponent` | AD92_Audit_DetailDrawer, AD92_Schedule_ReportModal |

AD84–AD85 are configured in `src/app/features/admin/access-control/pages/permission-review/permission-review.ts`. AD87–AD92 are configured in `src/app/features/admin/security/pages/access-review/access-review.ts`. AD86 is a confirmed duplicate of AD85 and shares its route and presentation. The reconciliation retains the other twelve approved duplicate dispositions.

## Navigation and authorization

AD25 and AD83 provide guarded entry points for permission requests and audit history. AD84 and AD85 link back to Roles and Permissions and to export governance and permission audit (AD82–AD83). AD87 links to AD25, AD27, AD28, AD84, AD85 and AD88. AD88 links into the guarded AD84 dual-control queue. AD89–AD92 retain source-backed review and audit links with staff and request details gated by exact opaque parameters. AD68’s existing human-review treatment remains authoritative for major sanctions. The shared route factory validates the named final route parameters `id`, `adminId` and `requestId` through the existing opaque ID validator. Destinations requiring a record identifier stay unavailable until an authorized record exists.

## Backend and privacy boundary

The targeted Backend Develop read at `5b310cf5dbabe1767b213cff4ad60029dd32a75f` found no applicable Admin grant, role approval, access review, remediation, verification or audit-export endpoints in `contracts/openapi/andril-api.v1.yaml`. The `DenyAllAdminPermissionReader` returns false. This implementation leaves live reads and changes behind the existing authenticated and business-unavailable guards. The boundary preserves default denial, exact matching, module isolation, response minimization, session expiry and stale-response checks. Self-elevation, wildcard grants, unauthorized cross-module permissions, sanctions and other mutations have no active UI or handler path. Review scores, identities, decision outcomes, evidence and credentials remain unavailable. FIX-01 and FIX-07–09 continue to apply. M6-FE-SEC-DEP-001 and the gift-credit conflict remain open.

## Individual visual acceptance

The original comparison preserves the shared shell and original workflow regions with documented design differences for unavailable information and disabled controls.

| ID | Primary and alternate differences |
|---|---|
| AD84 | Four KPI positions and split request queue, review and before/after matrix. Reviewer notes and confirmation retain their independent layouts with disabled inputs and approval. |
| AD85 | Audit ledger and right-hand four-stage lifecycle retained. The diff and export overlays omit actor details and files. AD86 uses this same route and presentation. |
| AD87 | Incident table, case dossier, three-stage chronology and resolution region retained. The evidence drawer omits raw data and the sanction action remains disabled. |
| AD88 | Risk matrix, KPI row, risk-factor breakdown and policy actions retained. The score, records and totals all remain unavailable. Governed review uses an independent link. |
| AD89 | Staff summary, indicator, risk factors, scope table and plan form retained. No score, weights, identities or suggested outcomes are populated. |
| AD90 | Request queue, before/after matrix, approval lifecycle and notes retained. No approval, rejection, self-approval or follow-on execution can be submitted. |
| AD91 | Execution queue and distinct impact, diagnostic and perimeter verification blocks retained. Real operations, token data and probe results remain unavailable. |
| AD92 | Four summary cards, 14-day trend frame, findings, filters and wide verification ledger retained. The audit drawer and proposed reporting dialog exclude evidence and exports. |

The Desktop evidence includes the per-screen comparisons and the 79-screen reconciliation. Earlier reconstructed screens link to their published phase records. R2-A’s five screens reuse their published screen-by-viewport and drawer evidence. No previous phase was re-audited.

## Final verification

The focused Angular suite passed 75 tests. The full Angular suite passed 581 tests, retaining the 561-test baseline. The production-isolation suite passed 18 tests, retaining its 17-test baseline. Both builds, the production verifier and Git whitespace checks passed with the pinned toolchain.

Isolated headless Edge captured four viewports per screen at 1920×1080, 1440×900, 1366×768 and 1280×720 and all 16 alternates. Browser checks confirmed keyboard activation, focus trapping and restoration, disabled notes and ledger filters, and the three corrected timeline layouts. All eight unauthenticated production URLs redirected to login. The harness blocked non-loopback requests and closed its browser and servers.

SHA-256 verification matched all 506 original baseline files and all 22 supplemental role references to the downloaded archive entries. The existing brand assets and navigation sprite retain their verified hashes. The evidence inventory verifies a current implementation path and individual visual record for each of the 79 canonical IDs. Operations and release readiness remain separate from the screen reconstruction count.

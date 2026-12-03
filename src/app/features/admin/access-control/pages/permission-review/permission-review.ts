import { CanonicalReview } from '../../../../../shared/components/canonical-review/canonical-review.model';

export const rolePermissionReview: CanonicalReview = {
  id: 'AD84',
  title: 'Dual-Control Permission Change Review & Authorization',
  navigation: 'roles',
  section: 'Roles & Permissions',
  metrics: [
    'Pending approvals',
    'Approved this period',
    'Rejected this period',
    'Total change requests',
  ],
  policyNote:
    'Dual control requires independent human authorization. Requesters cannot authorize their own changes.',
  actions: ['Request changes', 'Reject', 'Approve & apply'],
  panels: [
    {
      title: 'Pending Change Requests',
      span: 6,
      minHeight: 465,
      columns: [
        '#',
        'Request ID',
        'Target Role',
        'Requested By',
        'Requested On',
        'Status',
        'Action',
      ],
      rowSpan: 2,
    },
    {
      title: 'Selected Request Review',
      span: 6,
      minHeight: 174,
      kind: 'fields',
      labels: ['Change justification', 'Requested module scope', 'Independent approver'],
    },
    {
      title: 'Permission Scope Diff (Current vs Proposed)',
      span: 6,
      minHeight: 220,
      columns: ['Capability Token', 'Current State', 'Proposed State', 'Verdict'],
    },
  ],
  overlays: [
    {
      source: 'AD84_Review_NotesDrawer',
      trigger: 'Review discussion and notes',
      title: 'Discussion & Review Notes',
      layout: 'drawer',
      width: 560,
      presentation: 'form',
      detailTitle: 'Security review evaluation',
      note: 'Reviewer identities and notes are restricted. Adding notes requires verified access.',
      labels: ['Discussion', 'Review evaluation', 'Review note'],
      action: 'Add review note',
    },
    {
      source: 'AD84_Approve_ConfirmModal',
      trigger: 'Review approval confirmation',
      title: 'Confirm Permission Elevation',
      layout: 'dialog',
      width: 580,
      presentation: 'policy',
      detailTitle: 'Independent authorization',
      note: 'Verified request and approver authority are required. Self-approval remains denied.',
      labels: ['Requested permission change', 'Independent reviewer', 'Authorization decision'],
      action: 'Authorize permission change',
    },
  ],
  links: [
    {
      label: 'Roles and permissions',
      path: '/settings/roles-permissions',
    },
    {
      label: 'Permission audit history',
      path: '/settings/roles/audit-trail',
    },
    {
      label: 'Export download governance',
      path: '/security/audit-reports/export-access',
    },
    {
      label: 'Export permission access audit',
      path: '/security/audit-reports/export-permissions',
    },
  ],
};

export const rolePermissionAudit: CanonicalReview = {
  id: 'AD85',
  title: 'Privileged Role Permission Change Audit Trail',
  navigation: 'roles',
  section: 'Roles & Permissions',
  metrics: [
    'Total change requests',
    'Approved & applied',
    'Pending dual review',
    'Rejected by security',
  ],
  policyNote:
    'Audit entries and actor details require verified audit grants. Module scope remains isolated.',
  actions: ['Export audit report'],
  panels: [
    {
      title: 'Role Permission Audit Log',
      span: 7,
      minHeight: 440,
      columns: [
        '#',
        'Request ID',
        'Target Role',
        'Change Type',
        'Decision',
        'Approved By',
        'Approved On',
        'Diff',
      ],
      rowSpan: 3,
    },
    {
      title: 'Selected Request Lifecycle',
      span: 5,
      minHeight: 140,
      kind: 'fields',
      labels: ['Change summary', 'Module scope', 'Decision'],
    },
    {
      title: 'Approval Timeline',
      span: 5,
      minHeight: 130,
      kind: 'timeline',
      labels: ['Request', 'Security triage', 'Approval', 'System applied'],
    },
    {
      title: 'Policy Insights',
      span: 5,
      minHeight: 130,
      kind: 'fields',
      labels: ['Scope validation', 'Approval policy', 'Audit provenance'],
    },
  ],
  overlays: [
    {
      source: 'AD85_Change_DiffDrawer',
      trigger: 'Inspect change diff',
      title: 'Role State Snapshot Diff',
      layout: 'drawer',
      width: 560,
      presentation: 'table',
      detailTitle: 'Permission state comparison',
      note: 'Only separately authorized capabilities may appear in a trusted audit response.',
      labels: ['Capability', 'Previous state', 'Current state'],
    },
    {
      source: 'AD85_Export_AuditModal',
      trigger: 'Review permission audit export',
      title: 'Export Permission Audit Report',
      layout: 'dialog',
      width: 580,
      presentation: 'export',
      detailTitle: 'Audit report export',
      note: 'Audit exports require approved report and grant contracts.',
      labels: ['Audit scope', 'Date range', 'Export format'],
      action: 'Export audit report',
    },
  ],
  links: [
    {
      label: 'Roles and permissions',
      path: '/settings/roles-permissions',
    },
    {
      label: 'Permission change requests',
      path: '/settings/roles/permission-requests',
    },
    {
      label: 'Export download governance',
      path: '/security/audit-reports/export-access',
    },
    {
      label: 'Export permission access audit',
      path: '/security/audit-reports/export-permissions',
    },
  ],
};

import { CanonicalReview } from '../../../../../shared/components/canonical-review/canonical-review.model';

const area = { navigation: 'audit', section: 'Security & Audit Reporting' } as const;

export const staffDeliveryFailure: CanonicalReview = {
  ...area,
  id: 'AD77',
  title: 'Staff Delivery Failure Forensics & Address Remediation',
  policyNote:
    'Failure evidence and recipient remediation require a verified staff delivery record.',
  panels: [
    {
      title: 'Failed notification overview',
      kind: 'summary',
      labels: ['Report', 'Channel', 'Recipient status', 'Failure category'],
      note: 'Provider diagnostic unavailable. Recipient details require a verified staff delivery record.',
      span: 12,
    },
    {
      title: 'Investigation & recipient remediation',
      kind: 'fields',
      labels: ['Diagnostic summary', 'Verified recipient', 'Remediation', 'Authorization'],
      span: 8,
      minHeight: 250,
    },
    {
      title: 'Delivery lifecycle stepper',
      kind: 'lifecycle',
      labels: ['Scheduled', 'Dispatched', 'Delivery result', 'Review'],
      span: 4,
      minHeight: 250,
    },
    {
      title: 'Notification delivery attempt ledger',
      columns: [
        'Attempt #',
        'Timestamp',
        'Recipient target',
        'Status',
        'Provider code',
        'Diagnostic action',
      ],
      span: 8,
      minHeight: 245,
    },
    {
      title: 'Associated audit records',
      kind: 'fields',
      labels: ['Audit reference', 'Outcome', 'Timestamp'],
      note: 'Recipient remediation and delivery retry require verified authorization.',
      span: 4,
      minHeight: 245,
    },
  ],
  overlays: [
    {
      source: 'AD77_Recipient_UpdateDrawer',
      presentation: 'form',
      detailTitle: 'Recipient verification',
      note: 'Recipient information is restricted to a verified staff directory.',
      width: 560,
      trigger: 'Review recipient update',
      title: 'Recipient Update',
      layout: 'drawer',
      labels: ['Recipient identity', 'Approved staff destination', 'Change reason'],
      action: 'Update recipient',
    },
    {
      source: 'AD77_Delivery_RetryModal',
      presentation: 'policy',
      detailTitle: 'Staff delivery retry',
      note: 'Verify the authorized recipient, retry eligibility, and audit requirements.',
      width: 580,
      trigger: 'Review delivery retry',
      title: 'Delivery Retry Confirmation',
      layout: 'dialog',
      labels: ['Delivery eligibility', 'Recipient scope', 'Audit requirements'],
      action: 'Retry delivery',
    },
  ],
  links: [
    { label: 'Scheduled reports', path: '/security/audit-reports/schedules' },
    { label: 'Delivery history', path: '/security/audit-reports/delivery-history' },
  ],
};

export const retryRules: CanonicalReview = {
  ...area,
  id: 'AD78',
  title: 'Automated Retry Backoff Policies & Failure Alert Rules',
  panels: [
    {
      title: 'Automated retry engine configuration',
      kind: 'fields',
      labels: ['Strategy', 'Initial interval', 'Maximum attempts', 'Failure handling'],
      span: 8,
      minHeight: 220,
    },
    {
      title: 'Recent failure alert stream',
      kind: 'fields',
      labels: ['Category', 'Alert state', 'Escalation'],
      span: 4,
      minHeight: 220,
    },
    { title: 'Configured backoff curve', kind: 'chart', span: 8, minHeight: 190 },
    {
      title: 'Failure escalation & alert routing',
      kind: 'fields',
      labels: ['Alert destinations', 'Trigger criteria', 'Review scope'],
      span: 4,
      minHeight: 190,
    },
    {
      title: 'Escalation policy review',
      labels: ['Destinations', 'Minimum threshold', 'Authorization'],
      span: 8,
      minHeight: 155,
    },
  ],
  overlays: [
    {
      source: 'AD78_Backoff_EditorDrawer',
      presentation: 'form',
      detailTitle: 'Backoff and escalation',
      note: 'Configuration values require an approved operational policy.',
      width: 560,
      trigger: 'Review backoff editor',
      title: 'Backoff Editor',
      layout: 'drawer',
      labels: ['Strategy', 'Approved intervals', 'Retry limits'],
      action: 'Update backoff',
    },
    {
      source: 'AD78_Save_RulesModal',
      presentation: 'policy',
      detailTitle: 'Retry policy and alert review',
      note: 'Policy changes require verified authority and an authorized audit record.',
      width: 560,
      trigger: 'Review rules save',
      title: 'Save Rules Confirmation',
      layout: 'dialog',
      labels: ['Backoff policy', 'Alert scope', 'Authorization'],
      action: 'Save rules',
    },
  ],
  links: [
    {
      label: 'Retry monitoring',
      path: '/security/audit-reports/retry-analytics',
    },
    { label: 'Scheduled reports', path: '/security/audit-reports/schedules' },
  ],
};

export const retryAnalytics: CanonicalReview = {
  ...area,
  id: 'AD79',
  title: 'Notification Retry Telemetry & Operational Health Analytics',
  metrics: [
    'Audit report dispatches sent',
    'Delivered successfully',
    'Notifications retried',
    'Failed after retries',
  ],
  filters: ['Date range', 'Product module', 'Channel'],
  panels: [
    {
      title: 'Retry outcome resolution efficacy',
      kind: 'chart',
      secondaryChartTitle: 'Delivery & retry daily trend',
      span: 7,
    },
    {
      title: 'Top failure causes breakdown',
      kind: 'fields',
      labels: ['Failure category', 'Share', 'Trend'],
      span: 5,

    },
    {
      title: 'Recent retry activity log',
      columns: [
        'Notification ID',
        'Timestamp',
        'Channel',
        'Retry stage',
        'Diagnostic reason',
        'Action',
      ],
      span: 7,
      minHeight: 265,
    },
    {
      title: 'SecOps insights & recommendations',
      kind: 'fields',
      labels: ['Affected channel', 'Operational insight'],
      span: 5,
      minHeight: 265,
    },
  ],
  overlays: [
    {
      source: 'AD79_Retry_DetailDrawer',
      presentation: 'diagnostic',
      detailTitle: 'Sanitized retry telemetry',
      note: 'Raw execution traces and delivery addresses are restricted.',
      width: 560,
      trigger: 'Review retry detail',
      title: 'Retry Detail',
      layout: 'drawer',
      labels: ['Outcome', 'Retry stage', 'Sanitized reason'],
    },
    {
      source: 'AD79_Export_AnalyticsModal',
      presentation: 'export',
      detailTitle: 'Retry telemetry export',
      note: 'Use approved aggregate telemetry and verified export authority.',
      width: 560,
      trigger: 'Review analytics export',
      title: 'Export Retry Analytics',
      layout: 'dialog',
      labels: ['Range', 'Module scope', 'Format'],
      action: 'Export analytics',
    },
  ],
  links: [
    {
      label: 'Retry rules',
      path: '/security/audit-reports/retry-rules',
    },
    {
      label: 'Performance report',
      path: '/security/audit-reports/retry-performance',
    },
    { label: 'Scheduled reports', path: '/security/audit-reports/schedules' },
  ],
};

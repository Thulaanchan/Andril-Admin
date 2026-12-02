import { CanonicalReview } from '../../../../../shared/components/canonical-review/canonical-review.model';

const communications = { navigation: 'notifications', section: 'Notifications' } as const;

export const noticeDetails: CanonicalReview = {
  ...communications,
  id: 'AD45',
  title: 'System Notice Details & Performance Analytics',
  summary: ['Notice status', 'Delivery channels', 'Product module scope'],
  metrics: ['Targeted recipients', 'Successfully delivered', 'Open rate', 'Engagement rate'],
  filters: ['Date range', 'Channel', 'Product module'],
  panels: [
    { title: 'Delivery trends & recipient engagement', kind: 'chart', span: 7, minHeight: 345 },
    {
      title: 'Notice details',
      labels: ['Notice title', 'Author', 'Channel', 'Dispatch status'],
      span: 5,
      minHeight: 345,
    },
    {
      title: 'Delivery outcomes',
      columns: [
        'Delivery disposition',
        'Recipient count',
        'Percentage',
        'Provider status',
        'Action',
      ],
      span: 7,
      minHeight: 220,
    },
    { title: 'Module reach', labels: ['Learning', 'Hobbies', 'Social'], span: 5, minHeight: 220 },
  ],
  overlays: [
    {
      source: 'AD45_Delivery_Log_Drawer',
      presentation: 'metrics',
      detailTitle: 'Delivery exception breakdown',
      note: 'Retry eligibility and retry policy depend on verified delivery outcomes.',
      width: 860,
      trigger: 'Review delivery exceptions',
      title: 'Delivery Exception Drawer',
      layout: 'drawer',
      labels: ['Provider status', 'Failure category', 'Retry policy'],
    },
    {
      source: 'AD45_Export_Report_Modal',
      presentation: 'export',
      detailTitle: 'Export format',
      note: 'Use approved aggregate data only. Recipient records are excluded.',
      width: 680,
      trigger: 'Review export options',
      title: 'Export Analytics Report',
      layout: 'dialog',
      labels: ['Date range', 'Module scope', 'Export format'],
      action: 'Export report',
    },
  ],
  links: [
    { label: 'Back to Notifications', path: '/notifications' },
    { label: 'Delivery logs', path: '/notifications/delivery-logs' },
  ],
};

export const deliveryLedger: CanonicalReview = {
  ...communications,
  id: 'AD46',
  title: 'Multi-Channel Notification Delivery Ledger',
  metrics: ['Total dispatches', 'Delivered', 'Awaiting retry', 'Permanent failures'],
  filters: ['Date range', 'Channel', 'Product module', 'Delivery status'],
  navigationTabs: ['All logs', 'In-app', 'Push', 'Email', 'Failed deliveries'],
  panels: [
    {
      title: 'Message delivery log',
      columns: [
        'Log ID',
        'Title / event name',
        'Channel',
        'Module',
        'Recipients',
        'Status',
        'Sent at',
      ],
      span: 7,
      minHeight: 570,
    },
    {
      title: 'Log details',
      labels: ['Delivery status', 'Provider', 'Dispatch timing', 'Retry eligibility'],
      span: 5,
      minHeight: 570,
    },
  ],
  overlays: [
    {
      source: 'AD46_Log_Detail_Drawer',
      presentation: 'diagnostic',
      detailTitle: 'Sanitized delivery trace',
      note: 'Raw provider payloads, addresses and device tokens are restricted.',
      width: 860,
      trigger: 'Review log detail',
      title: 'Message Broker Trace',
      layout: 'drawer',
      labels: ['Event', 'Channel', 'Attempt history'],
    },
    {
      source: 'AD46_Resend_Retry_Modal',
      presentation: 'policy',
      detailTitle: 'Retry eligibility',
      note: 'Retry requires an eligible failure, an approved dispatch scope, and deduplication.',
      width: 680,
      trigger: 'Review resend policy',
      title: 'Resend Confirmation',
      layout: 'dialog',
      labels: ['Eligibility', 'Delivery scope', 'Deduplication'],
      action: 'Confirm retry',
    },
  ],
  links: [{ label: 'Back to Notifications', path: '/notifications' }],
};

export const dispatchFailure: CanonicalReview = {
  ...communications,
  id: 'AD47',
  title: 'Notification Dispatch Failure Diagnostic & Triage',
  metrics: ['Dispatch volume', 'Successful deliveries', 'Eligible failures', 'Permanent failures'],
  filters: ['Channel', 'Product module', 'Failure category'],
  navigationTabs: [
    'Failure investigation',
    'Failed / pending retries',
    'Failure rules & throttling',
  ],
  panels: [
    {
      title: 'Incidents under investigation',
      columns: ['Incident', 'Product module', 'Status'],
      span: 4,
      minHeight: 520,
      rowSpan: 2,
    },
    {
      title: 'Delivery incident timeline',
      labels: ['Scheduled', 'Dispatched', 'Provider outcome', 'Triage'],
      span: 4,
      minHeight: 220,
    },
    {
      title: 'Detected root cause',
      labels: ['Failure category', 'Affected channel', 'Eligibility'],
      span: 4,
      minHeight: 220,
    },
    {
      title: 'Recipient failure triage',

      columns: [
        'User ID',
        'Account email / handle',
        'Channel & device',
        'Error code / diagnostic',
        'Retry eligibility',
        'Actions',
      ],
      span: 8,
      minHeight: 290,
    },
  ],
  overlays: [
    {
      source: 'AD47_Recipient_ErrorDrawer',
      presentation: 'diagnostic',
      detailTitle: 'Provider response and remediation',
      note: 'Recipient identity, device details, and raw provider responses are restricted.',
      width: 620,
      trigger: 'Review recipient error',
      title: 'Recipient Error Details',
      layout: 'drawer',
      labels: ['Recipient identity', 'Service diagnostic', 'Device detail', 'Remediation status'],
    },
    {
      source: 'AD47_Targeted_RetryModal',
      presentation: 'metrics',
      detailTitle: 'Eligible and excluded outcomes',
      note: 'Permanent failures and already delivered recipients are excluded from retry.',
      width: 680,
      trigger: 'Review targeted retry',
      title: 'Targeted Retry Confirmation',
      layout: 'dialog',
      labels: ['Transient failures', 'Permanent failures', 'Deduplication'],
      action: 'Confirm targeted retry',
    },
  ],
  links: [{ label: 'Delivery logs', path: '/notifications/delivery-logs' }],
};

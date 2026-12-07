export const adminReads = {
  health: {
    route: 'admin/system/health-monitoring',
    permission: 'system.health.read',
    endpoint: '/api/v1/admin/system/health',
  },
  grantAudit: {
    route: 'security/audit-logs',
    permission: 'admin.audit.read',
    endpoint: '/api/v1/admin/access-control/audit',
  },
} as const;

export type AdminRead = keyof typeof adminReads;

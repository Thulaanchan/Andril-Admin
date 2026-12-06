import { Component, inject, input } from '@angular/core';
import { Router } from '@angular/router';
export interface NavigationItem {
  readonly id: string;
  readonly label: string;
  readonly group: 'Core Operations' | 'Finance & Rewards' | 'Governance';
  readonly visible: boolean;
  readonly badge?: string;
  readonly route?: string;
  readonly icon?: string;
}
export const ADMIN_NAVIGATION: readonly NavigationItem[] = [
  { id: 'dashboard', label: 'Dashboard', group: 'Core Operations', visible: true },
  { id: 'users', label: 'Users', group: 'Core Operations', visible: true },
  { id: 'modules', label: 'Module Management', group: 'Core Operations', visible: true },
  { id: 'moderation', label: 'Content Moderation', group: 'Core Operations', visible: true },
  { id: 'reports', label: 'Reports & Appeals', group: 'Core Operations', visible: true },
  { id: 'security', label: 'Security & Incidents', group: 'Core Operations', visible: true },
  {
    id: 'threat-monitoring',
    label: 'Threat Monitoring',
    group: 'Core Operations',
    visible: true,
    route: '/security/threat-monitoring',
    icon: 'security',
  },
  {
    id: 'security-incidents',
    label: 'Security Incident Investigation',
    group: 'Core Operations',
    visible: true,
    route: '/security/incidents',
    icon: 'security',
  },
  { id: 'aisafety', label: 'AI Safety (AI-03)', group: 'Core Operations', visible: true },
  { id: 'support', label: 'Support Tickets', group: 'Core Operations', visible: true },
  { id: 'knowledge-base', label: 'Knowledge Base', group: 'Core Operations', visible: true },
  { id: 'user-feedback', label: 'User Feedback', group: 'Core Operations', visible: true },
  { id: 'finance', label: 'Finance', group: 'Finance & Rewards', visible: true },
  { id: 'rewards', label: 'XP & Flight Points', group: 'Finance & Rewards', visible: true },
  { id: 'notifications', label: 'Notifications', group: 'Governance', visible: true },
  { id: 'analytics', label: 'Analytics & Reports', group: 'Governance', visible: true },
  {
    id: 'audit',
    label: 'Audit Log',
    group: 'Governance',
    visible: true,
    route: '/security/audit-logs',
  },
  {
    id: 'roles',
    label: 'Roles & Permissions',
    group: 'Governance',
    visible: true,
    route: '/settings/roles-permissions',
  },
  {
    id: 'settings',
    label: 'System Settings',
    group: 'Governance',
    visible: true,
    route: '/settings/system',
  },
  {
    id: 'health-monitoring',
    label: 'Health & Infrastructure',
    group: 'Governance',
    visible: true,
    route: '/admin/system/health-monitoring',
    icon: 'settings',
  },
  {
    id: 'backups',
    label: 'Backups & Recovery',
    group: 'Governance',
    visible: true,
    route: '/settings/backups',
    icon: 'settings',
  },
  {
    id: 'integrations',
    label: 'Integrations & API',
    group: 'Governance',
    visible: true,
    route: '/settings/integrations',
    icon: 'settings',
  },
  {
    id: 'admin-profile',
    label: 'Admin Profile',
    group: 'Governance',
    visible: true,
    route: '/security/profile',
    icon: 'security',
  },
];
@Component({
  selector: 'app-admin-sidebar',
  standalone: true,
  templateUrl: './sidebar.component.html',
})
export class SidebarComponent {
  private readonly router = inject(Router, { optional: true });
  readonly items = input<readonly NavigationItem[]>(ADMIN_NAVIGATION);
  readonly active = input('dashboard');
  readonly sessionLabel = input('No verified session');
  readonly groups = ['Core Operations', 'Finance & Rewards', 'Governance'] as const;

  navigate(event: Event, route: string): void {
    if (!this.router) return;
    event.preventDefault();
    void this.router.navigateByUrl(route);
  }
}

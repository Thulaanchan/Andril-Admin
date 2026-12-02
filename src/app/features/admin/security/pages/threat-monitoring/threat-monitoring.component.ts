import { Component, input } from '@angular/core';
import { ReviewView } from '../../../../../shared/components/review-presentation/review-view';
import {
  OperationalReviewConsoleComponent,
  OperationalScreenConfig,
} from '../../../../../shared/components/operational-review-console/operational-review-console.component';
import { projectSecurityObservabilityReview } from '../../services/security-observability-review-policy';

@Component({
  selector: 'app-ad36-threat-monitoring',
  standalone: true,
  imports: [OperationalReviewConsoleComponent],
  templateUrl: './threat-monitoring.component.html',
})
export class ThreatMonitoringComponent {
  readonly config: OperationalScreenConfig = {
    screenId: 'AD36',
    title: 'Security & Threat Monitoring Console',
    activeNavigation: 'threat-monitoring',
    breadcrumbs: ['Home', 'Security & Audit', 'Threat Monitoring'],
    metrics: ['Platform security', 'Active threats', 'Blocked attempts', 'Quarantined accounts'],
    panels: [
      {
        title: 'Security event trends',
        description:
          'Event volume and attack vectors are unavailable without an authorized security source.',
        span: 'main',
      },
      {
        title: 'Activity origin',
        description: 'No geolocation or network-origin data is available.',
        span: 'side',
      },
      {
        title: 'Security event stream',
        description:
          'Events and threat details require exact-resource authorization and evidence minimization.',
        span: 'main',
        columns: ['Time', 'Security event', 'Product module', 'Origin', 'Risk'],
      },
      {
        title: 'Detection rules',
        description:
          'Thresholds and edge protection settings are not approved for display or change.',
        span: 'side',
      },
      {
        title: 'Quick security controls',
        description: 'Blocking, unblocking, suspension, and rule changes are unavailable.',
        span: 'side',
      },
    ],
    actions: [
      { key: 'block', label: 'Block address' },
      { key: 'unblock', label: 'Unblock address' },
      { key: 'rules', label: 'Edit detection rules' },
    ],
    detailActionLabel: 'Review security access',
    dialogHeading: 'Security event access requirements',
    dialogMessage:
      'No independently authorized security event source is connected. This panel contains no threat identity, origin address, location, or rule configuration.',
  };
  readonly resourceId = input<string | null>(null);
  readonly view = input<ReviewView, ReviewView>(
    { status: 'unavailable' },
    { transform: projectSecurityObservabilityReview },
  );

  blockIp(): false {
    return false;
  }
  unblockIp(): false {
    return false;
  }
  editDetectionRules(): false {
    return false;
  }
  rejectAction(action: string): false {
    if (action === 'block') return this.blockIp();
    if (action === 'unblock') return this.unblockIp();
    if (action === 'rules') return this.editDetectionRules();
    return false;
  }
}

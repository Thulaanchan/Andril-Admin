import { Component, input } from '@angular/core';
import { ReviewView } from '../../../../../shared/components/review-presentation/review-view';
import {
  OperationalReviewConsoleComponent,
  OperationalScreenConfig,
} from '../../../../../shared/components/operational-review-console/operational-review-console.component';
import { projectSettingsReview } from '../../services/settings-review-policy';

@Component({
  selector: 'app-ad39-integration-management',
  standalone: true,
  imports: [OperationalReviewConsoleComponent],
  templateUrl: './integration-management.component.html',
})
export class IntegrationManagementComponent {
  readonly config: OperationalScreenConfig = {
    screenId: 'AD39',
    title: 'Integration & API Management Console',
    activeNavigation: 'integrations',
    breadcrumbs: ['Home', 'Admin & Settings', 'Integrations & API'],
    metrics: ['Connected services', 'API requests', 'API errors', 'Webhook deliveries'],
    panels: [
      {
        title: 'External integration connectors',
        description: 'Integration identities and connection states are not available.',
        span: 'main',
        columns: ['Connector', 'Purpose', 'Status', 'Request volume', 'Webhooks'],
      },
      {
        title: 'API usage overview',
        description: 'Request and error rates need an approved telemetry source.',
        span: 'main',
      },
      {
        title: 'Rate limits and quotas',
        description: 'No approved quota or rate-limit configuration is available.',
        span: 'side',
      },
      {
        title: 'API keys and webhooks',
        description:
          'Secret values, signing keys, and webhook payloads are never displayed or collected here.',
        span: 'side',
      },
    ],
    actions: [
      { key: 'add', label: 'Add integration' },
      { key: 'rotate', label: 'Rotate API key' },
      { key: 'ping', label: 'Test webhook' },
      { key: 'quota', label: 'Change quota' },
    ],
    detailActionLabel: 'Review integration access',
    dialogHeading: 'Integration and API access requirements',
    dialogMessage:
      'No connector inventory, API traffic, quota contract, or webhook reader is connected. Credentials and secret values are never collected here.',
  };
  readonly resourceId = input<string | null>(null);
  readonly view = input<ReviewView, ReviewView>(
    { status: 'unavailable' },
    { transform: projectSettingsReview },
  );

  addIntegration(): false {
    return false;
  }
  rotateApiKey(): false {
    return false;
  }
  testWebhook(): false {
    return false;
  }
  changeQuota(): false {
    return false;
  }
  rejectAction(action: string): false {
    if (action === 'add') return this.addIntegration();
    if (action === 'rotate') return this.rotateApiKey();
    if (action === 'ping') return this.testWebhook();
    if (action === 'quota') return this.changeQuota();
    return false;
  }
}

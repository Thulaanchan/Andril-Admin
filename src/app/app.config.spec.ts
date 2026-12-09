import { TestBed } from '@angular/core/testing';
import { appConfig } from './app.config';
import {
  ADMIN_REVIEW_PROVIDER,
  ADMIN_REVIEW_REQUIREMENTS,
} from './core/api/adapters/admin-review-boundary';
import { HttpAdminReviewProvider } from './core/api/adapters/http-admin-review-provider';

describe('appConfig runtime wiring', () => {
  it('registers HttpAdminReviewProvider and verified screen requirements', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [...appConfig.providers],
    });

    const provider = TestBed.inject(ADMIN_REVIEW_PROVIDER);
    const requirements = TestBed.inject(ADMIN_REVIEW_REQUIREMENTS);

    expect(provider).toBeInstanceOf(HttpAdminReviewProvider);
    expect(requirements['AD34']?.permission).toBe('system.health.read');
    expect(requirements['AD27']?.permission).toBe('admin.audit.read');
    expect(requirements['AD05']?.permission).toBe('users.standing.read');
    expect(requirements['AD16']).toEqual({ permission: 'safety.ai.review', module: 'social' });
  });
});

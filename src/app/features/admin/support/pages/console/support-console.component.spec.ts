import { TestBed } from '@angular/core/testing';
import { describe, it, expect } from 'vitest';
import { SupportConsoleComponent } from './support-console.component';
import { KnowledgeBaseComponent } from '../knowledge-base/knowledge-base.component';
import { UserFeedbackComponent } from '../feedback/user-feedback.component';
import {
  AD40_PRIVATE_VIEW,
  AD42_PRIVATE_VIEW,
  AD43_PRIVATE_VIEW,
} from '../../../../../../../tests/fixtures/notifications-analytics-support.fixture';

describe('AD40, AD42 and AD43 support page identity and privacy', () => {
  const pages = [
    {
      id: 'AD40',
      title: 'Admin Support & Help Center Console',
      type: SupportConsoleComponent,
      view: AD40_PRIVATE_VIEW,
      metrics: 5,
      navigation: 'Support Tickets',
    },
    {
      id: 'AD42',
      title: 'Knowledge Base Management Console',
      type: KnowledgeBaseComponent,
      view: AD42_PRIVATE_VIEW,
      metrics: 4,
      navigation: 'Knowledge Base',
    },
    {
      id: 'AD43',
      title: 'User Feedback Management Console',
      type: UserFeedbackComponent,
      view: AD43_PRIVATE_VIEW,
      metrics: 4,
      navigation: 'User Feedback',
    },
  ] as const;

  it.each(pages)('$id keeps a distinct page heading and safe unavailable summary', (page) => {
    const fixture = TestBed.createComponent(page.type);
    fixture.componentRef.setInput('view', page.view);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('h1').textContent).toContain(page.id);
    expect(fixture.nativeElement.querySelector('h1').textContent).toContain(page.title);
    expect(fixture.nativeElement.querySelectorAll('.kpi-card')).toHaveLength(page.metrics);
    expect(fixture.nativeElement.querySelector('.nav-item.active').textContent).toContain(
      page.navigation,
    );
    expect(
      fixture.nativeElement.querySelector('.nav-item.active').getAttribute('aria-current'),
    ).toBe('page');
    expect(fixture.nativeElement.textContent).toContain('Unavailable');
    expect(fixture.nativeElement.outerHTML).not.toContain('K-FIX-PRIVATE');
    expect(fixture.nativeElement.textContent).not.toContain('TEST-K-');
  });

  it('keeps ticket, article, feedback mutation and export controls disabled', () => {
    for (const page of pages) {
      const fixture = TestBed.createComponent(page.type);
      fixture.detectChanges();
      expect(
        [...fixture.nativeElement.querySelectorAll('.support-screen button')].every(
          (button: HTMLButtonElement) => button.disabled,
        ),
      ).toBe(true);
    }
  });

  it.each(pages)('$id links only to the four fail-closed security reviews', (page) => {
    const fixture = TestBed.createComponent(page.type);
    fixture.detectChanges();
    expect(
      [...fixture.nativeElement.querySelectorAll('button.nav-item')].every(
        (item: HTMLButtonElement) => item.disabled,
      ),
    ).toBe(true);
    expect(fixture.nativeElement.querySelectorAll('a.nav-item[href]')).toHaveLength(4);
  });
});

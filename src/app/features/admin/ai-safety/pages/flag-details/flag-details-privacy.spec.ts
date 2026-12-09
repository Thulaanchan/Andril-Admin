import { TestBed } from '@angular/core/testing';
import { describe, it, expect } from 'vitest';
import { FlagDetailsComponent } from './flag-details.component';
import { AD16_FIXTURE } from '../../../../../../../tests/fixtures/ad16.fixture';
describe('AD16 FIX-01 denied response allowlist', () => {
  it.each([
    'reportedExcerpt',
    'tokens',
    'explainabilityTokens',
    'reviewerNotes',
    'auditNotes',
    'contextualSummary',
    'privateIdentities',
    'attachmentName',
    'sensitiveMetadata',
    'cachedPresentation',
  ])('does not retain %s anywhere in component state or rendered attributes', (key) => {
    const raw: any = structuredClone(AD16_FIXTURE);
    raw[key] = 'I-FIX01-PRIVATE-TOP';
    raw.data[key] = 'I-FIX01-PRIVATE-NESTED';
    raw.data.fields = {
      f0: { value: 'I-FIX01-PRIVATE-UNMARKED' },
      private: { value: 'I-FIX01-PRIVATE-LABEL', title: 'I-FIX01-PRIVATE-TOOLTIP' },
    };
    const f = TestBed.createComponent(FlagDetailsComponent);
    f.componentRef.setInput('view', raw);
    f.detectChanges();
    expect(JSON.stringify(f.componentInstance.view())).not.toContain('I-FIX01-PRIVATE');
    expect(JSON.stringify(f.componentInstance.minimized())).not.toContain('I-FIX01-PRIVATE');
    expect(f.nativeElement.outerHTML).not.toContain('I-FIX01-PRIVATE');
    expect(
      [...f.nativeElement.querySelectorAll('textarea,input[type=text]')].every(
        (e: any) => !e.value,
      ),
    ).toBe(true);
    expect(f.componentInstance.view().data?.fields).toEqual({});
  });
  it('switches case/module without retaining another case context', () => {
    const f = TestBed.createComponent(FlagDetailsComponent);
    f.componentRef.setInput('view', AD16_FIXTURE);
    f.detectChanges();
    f.componentInstance.openReview('Review', 'TEST-AI-001');
    f.componentRef.setInput('view', {
      ...AD16_FIXTURE,
      data: {
        ...AD16_FIXTURE.data,
        resourceId: 'learning-case',
        resourceModule: 'learning',
        authorizedModules: ['learning'],
        tokens: ['I-FIX01-PRIVATE-SOCIAL'],
      },
    });
    f.componentRef.setInput('resourceId', 'learning-case');
    f.detectChanges();
    expect(f.componentInstance.resourceMatches()).toBe(false);
    expect(f.nativeElement.querySelector('.screen-ad16')).toBeNull();
    expect(f.componentInstance.reviewResource()).toBe('');
    expect(f.nativeElement.outerHTML).not.toContain('I-FIX01-PRIVATE');
  });
  it('denies an invalid or inaccessible module before case metadata is visible', () => {
    const f = TestBed.createComponent(FlagDetailsComponent);
    f.componentRef.setInput('view', {
      ...AD16_FIXTURE,
      data: { ...AD16_FIXTURE.data, resourceModule: 'unknown', authorizedModules: ['unknown'] },
    });
    f.detectChanges();
    expect(f.componentInstance.view().status).toBe('denied');
    expect(f.nativeElement.querySelector('.h-screen')).toBeNull();
  });
});

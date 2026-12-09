import { ActivatedRoute, Router } from '@angular/router';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { ScopedCaseLookupComponent } from './scoped-case-lookup.component';

describe('ScopedCaseLookupComponent', () => {
  function setup(moduleScope: unknown) {
    const navigate = vi.fn().mockResolvedValue(true);
    TestBed.overrideComponent(ScopedCaseLookupComponent, { set: { template: '' } });
    TestBed.configureTestingModule({
      imports: [ScopedCaseLookupComponent],
      providers: [
        { provide: ActivatedRoute, useValue: { snapshot: { data: { moduleScope } } } },
        { provide: Router, useValue: { navigate } },
      ],
    });
    return { fixture: TestBed.createComponent(ScopedCaseLookupComponent), navigate };
  }

  it.each(['learning', 'hobbies'] as const)(
    'routes a valid %s case ID to the matching scoped detail route',
    async (moduleScope) => {
      const { fixture, navigate } = setup(moduleScope);
      const id = 'AAAAAAAA-AAAA-4AAA-8AAA-AAAAAAAAAAAA';
      fixture.componentInstance.caseId.set(id);

      expect(fixture.componentInstance.validCaseId()).toBe(true);
      expect(await fixture.componentInstance.openCase()).toBe(true);
      expect(navigate).toHaveBeenCalledExactlyOnceWith([
        `/moderation/cases/${moduleScope}`,
        id.toLowerCase(),
      ]);
    },
  );

  it('does not navigate for malformed IDs or unsupported module scopes', async () => {
    const { fixture, navigate } = setup('social');
    fixture.componentInstance.caseId.set('unknown-case');

    expect(fixture.componentInstance.moduleScope()).toBeNull();
    expect(await fixture.componentInstance.openCase()).toBe(false);
    expect(navigate).not.toHaveBeenCalled();
  });
});

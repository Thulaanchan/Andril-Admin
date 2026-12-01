import { TestBed } from '@angular/core/testing';
import { describe, it, expect } from 'vitest';
import { ClassroomsComponent } from './classrooms.component';
import { AD08_FIXTURE } from '../../../../../../../tests/fixtures/ad08.fixture';
describe('Learning queue category selection', () => {
  it('selects discussions and restores all supplied cases', () => {
    const f = TestBed.createComponent(ClassroomsComponent);
    f.componentRef.setInput('view', AD08_FIXTURE);
    f.detectChanges();
    expect(f.componentInstance.visibleRows()).toHaveLength(6);
    f.componentInstance.selectedTab.set('Discussions');
    expect(f.componentInstance.filteredRows()).toHaveLength(3);
    f.componentInstance.selectedTab.set('All Queued');
    expect(f.componentInstance.filteredRows()).toHaveLength(6);
  });
});

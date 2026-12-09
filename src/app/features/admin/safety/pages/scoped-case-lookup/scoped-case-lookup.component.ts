import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { isNonEmptyUuid } from '../../../../../core/api/adapters/api-field-validation';
import { isModuleScope, ModuleScope } from '../../../../../core/models/module-scope/module-scope';
import { AdminShellComponent } from '../../../shell/layout/admin-shell.component';

@Component({
  selector: 'app-scoped-case-lookup',
  standalone: true,
  imports: [AdminShellComponent],
  templateUrl: './scoped-case-lookup.component.html',
  styleUrl: './scoped-case-lookup.component.scss',
})
export class ScopedCaseLookupComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly caseId = signal('');
  readonly moduleScope = computed<ModuleScope | null>(() => {
    const value = this.route.snapshot.data['moduleScope'];
    return isModuleScope(value) && (value === 'learning' || value === 'hobbies') ? value : null;
  });
  readonly validCaseId = computed(() => isNonEmptyUuid(this.caseId().trim()));
  readonly moduleLabel = computed(() =>
    this.moduleScope() === 'learning'
      ? 'Learning'
      : this.moduleScope() === 'hobbies'
        ? 'Hobbies'
        : 'Unavailable',
  );

  async openCase(event?: Event): Promise<boolean> {
    event?.preventDefault();
    const module = this.moduleScope();
    const caseId = this.caseId().trim().toLowerCase();
    if (!module || !isNonEmptyUuid(caseId)) return false;
    return this.router.navigate([`/moderation/cases/${module}`, caseId]);
  }
}

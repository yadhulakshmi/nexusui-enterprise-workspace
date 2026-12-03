import { computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';

import { canPlanResources } from '../../core/models/people.model';
import { EnterpriseDataService } from '../../core/services/enterprise-data.service';
import { WorkspaceContextService } from '../../core/services/workspace-context.service';

export function peopleAccess() {
  const repo = inject(EnterpriseDataService);
  const context = toSignal(inject(WorkspaceContextService).context$);
  return { repo, data: toSignal(repo.data$), context,
    admin: computed(() => context()?.profile.role === 'administrator'),
    planner: computed(() => canPlanResources(context()?.profile.role)) };
}

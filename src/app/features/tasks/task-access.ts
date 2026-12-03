import { computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';

import { canManageProjects } from '../../core/models/project-management.model';
import { EnterpriseDataService } from '../../core/services/enterprise-data.service';
import { WorkspaceContextService } from '../../core/services/workspace-context.service';

export function taskAccess() {
  const repository = inject(EnterpriseDataService);
  const context = toSignal(inject(WorkspaceContextService).context$);
  return { repository, context, data: toSignal(repository.data$),
    manage: computed(() => { const role = context()?.profile.role; return !!role && canManageProjects(role); }),
    admin: computed(() => context()?.profile.role === 'administrator') };
}


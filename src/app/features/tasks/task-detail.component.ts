import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, computed, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { map } from 'rxjs';

import { Task } from '../../core/models/enterprise-data.model';
import { blockers, scheduleConflicts, TaskCommand, taskPath, taskTransitions } from '../../core/models/task-management.model';
import { NotificationService } from '../../core/services/notification.service';
import { ConfirmationService } from '../../shared/components/confirmation-dialog/confirmation.service';
import { ProgressComponent } from '../../shared/ui/progress/progress.component';
import { taskAccess } from './task-access';

@Component({
  standalone: true, imports: [CommonModule, RouterModule, ProgressComponent], selector: 'nx-task-detail',
  templateUrl: './task-detail.component.html', styleUrls: ['./task-pages.component.scss'], changeDetection: ChangeDetectionStrategy.OnPush
})
export class TaskDetailComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly confirmation = inject(ConfirmationService);
  private readonly notices = inject(NotificationService);
  private readonly destroy = inject(DestroyRef);
  private readonly change = inject(ChangeDetectorRef);
  readonly access = taskAccess();
  private readonly id = toSignal(this.route.paramMap.pipe(map(params => params.get('taskId'))));
  readonly path = taskPath;
  readonly transitions = taskTransitions;
  readonly model = computed(() => {
    const data = this.access.data();
    const task = data?.tasks.find(item => item.id === this.id());
    const project = data?.projects.find(item => item.id === task?.projectId);
    if (!data || !task || !project) { return null; }
    return { task, project, editable: this.access.manage() && !project.archived && project.status !== 'completed',
      assignee: data.members.find(item => item.id === task.assigneeId)?.name ?? 'Unassigned',
      parent: data.tasks.find(item => item.id === task.parentId),
      subtasks: data.tasks.filter(item => item.parentId === task.id),
      predecessors: data.tasks.filter(item => task.dependencyIds.includes(item.id)),
      successors: data.tasks.filter(item => item.dependencyIds.includes(task.id)), blockers: blockers(task, data.tasks),
      conflicts: scheduleConflicts(task, data.tasks),
      history: data.activity.filter(item => item.entity.type === 'task' && item.entity.id === task.id)
        .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
        .map(item => ({ ...item, actor: item.demoActor ?? data.members.find(member => member.id === item.actorId)?.name })) };
  });
  error = '';
  confirming = false;
  commentEdit = '';

  checklistCount(task: Task): number { return task.checklist?.filter(item => item.done).length ?? 0; }
  checklistPercent(task: Task): number { return task.checklist?.length ? this.checklistCount(task) / task.checklist.length : 0; }
  ownsComment(author?: string): boolean {
    return !!author && this.access.context()?.profile.email.trim().toLowerCase() === author;
  }

  run(command: TaskCommand): boolean {
    this.error = '';
    try {
      const id = this.access.repository.execute(command);
      this.notices.show('Task changes saved.', { tone: 'success' });
      if (command.type === 'task-duplicate') { void this.router.navigate([taskPath, id]); }
      if (command.type === 'task-delete') { void this.router.navigate([taskPath]); }
      return true;
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Unable to save the change.';
      return false;
    }
  }

  confirm(command: TaskCommand, title: string): void {
    if (this.confirming) { return; }
    this.confirming = true;
    const id = this.id();
    const identity = this.access.context()?.profile.email;
    this.confirmation.confirm({ title, description: 'Confirm this change to the current task.',
      variant: command.type === 'task-delete' || command.type === 'task-archive' || command.type === 'task-comment' && command.remove || command.type === 'task-check' && command.remove ? 'destructive' : 'standard' }).pipe(takeUntilDestroyed(this.destroy)).subscribe(accepted => {
      this.confirming = false;
      if (accepted && id === this.id() && identity === this.access.context()?.profile.email) { this.run(command); }
      this.change.markForCheck();
    });
  }
}


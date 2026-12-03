import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { map } from 'rxjs';

import { Department } from '../../core/models/enterprise-data.model';
import { PeopleCommand } from '../../core/models/people.model';
import { ConfirmationService } from '../../shared/components/confirmation-dialog/confirmation.service';
import { peopleAccess } from './people-access';

@Component({ standalone:true, selector:'nx-departments', imports:[CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl:'./departments.component.html', styleUrls:['./people-pages.component.scss'], changeDetection:ChangeDetectionStrategy.OnPush })
export class DepartmentsComponent {
  readonly access = peopleAccess();
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly builder = inject(NonNullableFormBuilder);
  private readonly confirm = inject(ConfirmationService);
  private readonly destroy = inject(DestroyRef);
  readonly id = toSignal(this.route.paramMap.pipe(map(value => value.get('departmentId'))));
  readonly departments = computed(() => this.access.data()?.departments ?? []);
  readonly department = computed(() => this.departments().find(item => item.id === this.id()));
  readonly members = computed(() => this.access.data()?.members.filter(item => item.departmentId === this.id()) ?? []);
  readonly projects = computed(() => this.access.data()?.projects.filter(item => item.departmentId === this.id()) ?? []);
  readonly query = signal('');
  readonly archived = signal(false);
  readonly editing = signal<string | null>(null);
  readonly error = signal('');
  readonly note = signal('');
  readonly form = this.builder.group({ name:'', label:'', description:'', leadId:'', parentId:'' });
  readonly rows = computed(() => this.departments().filter(item => !!item.archived === this.archived() &&
    (item.name+' '+item.description).toLowerCase().includes(this.query().trim().toLowerCase())));
  readonly organization = computed(() => {
    const current = this.departments().filter(item => !item.archived);
    const rows: { item:Department; level:number }[] = [];
    const visit = (parent: string | undefined, level:number) => {
      for (const item of current.filter(dept => dept.parentId === parent)) { rows.push({ item, level }); visit(item.id,level+1); }
    };
    visit(undefined,0);
    return rows;
  });
  readonly history = computed(() => this.access.data()?.peopleActivity?.filter(item => item.kind==='department' && item.recordId===this.id()).slice().reverse() ?? []);
  memberName(id:string): string { return this.access.data()?.members.find(item => item.id===id)?.name ?? 'Unassigned'; }
  departmentName(id:string): string { return this.departments().find(item => item.id===id)?.name ?? 'Independent department'; }
  open(dept?:Department): void {
    this.editing.set(dept?.id ?? '');
    this.form.reset({ name:dept?.name ?? '', label:dept?.label ?? '', description:dept?.description ?? '', leadId:dept?.leadId ?? '', parentId:dept?.parentId ?? '' });
    this.error.set('');
  }
  save(): void {
    const id = this.editing();
    if (id===null) { return; }
    const input = this.form.getRawValue();
    const saved = this.run({ type:'people-department-save', id:id || undefined, input:{ ...input, parentId:input.parentId || undefined } });
    if (saved) { this.editing.set(null); void this.router.navigate(['/workspace/departments',saved]); }
  }
  change(item:Department, remove:boolean): void {
    this.confirm.confirm({ title:remove ? 'Delete department?' : item.archived ? 'Restore department?' : 'Archive department?',
      description:'The repository checks retained members, projects and hierarchy.', variant:remove ? 'destructive' : 'standard' })
      .pipe(takeUntilDestroyed(this.destroy)).subscribe(ok => {
        if (!ok) { return; }
        if (this.run(remove ? {type:'people-department-delete',id:item.id} : {type:'people-department-state',id:item.id,archived:!item.archived}) && remove) {
          void this.router.navigateByUrl('/workspace/departments');
        }
      });
  }
  private run(command:PeopleCommand): string | undefined {
    this.error.set('');
    try { const id = this.access.repo.execute(command); this.note.set('Department changes saved.'); return id; }
    catch (error) { this.error.set(error instanceof Error ? error.message : 'Department changes could not be saved.'); return undefined; }
  }
}

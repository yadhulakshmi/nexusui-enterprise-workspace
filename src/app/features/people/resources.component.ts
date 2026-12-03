import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal, TemplateRef, ViewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { ActivatedRoute, RouterModule } from '@angular/router';

import { addDays, daysBetween, ResourceAllocation } from '../../core/models/enterprise-data.model';
import { AvailabilityAdjustment, PeopleCommand } from '../../core/models/people.model';
import { allocationHoursInWindow, capacityInWindow } from '../../core/models/resource-capacity';
import { scheduleDay } from '../../core/models/task-management.model';
import { ConfirmationService } from '../../shared/components/confirmation-dialog/confirmation.service';
import { peopleAccess } from './people-access';

@Component({ standalone:true, selector:'nx-resource-planning', imports:[CommonModule,ReactiveFormsModule,RouterModule,MatDialogModule],
  templateUrl:'./resources.component.html', styleUrls:['./people-pages.component.scss','./resources.component.scss'], changeDetection:ChangeDetectionStrategy.OnPush })
export class ResourcesComponent {
  readonly access = peopleAccess();
  private readonly route = inject(ActivatedRoute);
  private readonly builder = inject(NonNullableFormBuilder);
  private readonly confirm = inject(ConfirmationService);
  private readonly destroy = inject(DestroyRef);
  private readonly dialog = inject(MatDialog);
  @ViewChild('planningEditor') private planningEditor?: TemplateRef<unknown>;
  private dialogRef?: MatDialogRef<unknown>;
  constructor() { this.destroy.onDestroy(() => this.dialogRef?.close()); }
  readonly schedule = !!this.route.snapshot.data['schedule'];
  readonly reference = computed(() => this.access.data()?.asOf ?? '');
  readonly start = signal('');
  readonly end = signal('');
  readonly span = signal(7);
  readonly project = signal(this.route.snapshot.queryParamMap.get('project') ?? '');
  readonly dept = signal('');
  readonly member = signal(this.route.snapshot.queryParamMap.get('member') ?? '');
  readonly state = signal('active');
  readonly condition = signal('');
  readonly selected = signal('');
  readonly editor = signal<'allocation'|'availability'|null>(null);
  readonly editId = signal<string | undefined>(undefined);
  readonly error = signal('');
  readonly notice = signal('');
  readonly window = computed(() => {
    const start = this.start() || this.reference();
    return { start, end: this.end() || (start ? addDays(start,this.span()-1) : '') };
  });
  readonly validWindow = computed(() => scheduleDay(this.window().start) && scheduleDay(this.window().end) &&
    daysBetween(this.window().start,this.window().end) >= 0 && daysBetween(this.window().start,this.window().end) < 93);
  readonly projects = computed(() => this.access.data()?.projects.filter(item => !item.archived) ?? []);
  readonly planProjects = computed(() => this.projects().filter(item => item.status!=='completed'));
  readonly form = this.builder.group({ memberId:'', projectId:'', start:'', end:'', hours:0, note:'' });
  readonly eligible = computed(() => this.access.data()?.members.filter(item => item.active) ?? []);
  readonly rows = computed(() => {
    const data = this.access.data();
    const window = this.window();
    if (!data || !this.validWindow()) { return []; }
    const project = this.projects().find(item => item.id === this.project());
    const scope = project ? { ...data, allocations:data.allocations.filter(item => item.projectId===project.id) } : data;
    const currentProjects = new Set(this.projects().map(item=>item.id));
    const duration = daysBetween(window.start,window.end)+1;
    return data.members.filter(member => (this.state()==='all' || member.active === (this.state()==='active')) &&
      (!this.dept() || member.departmentId===this.dept()) && (!this.member() || member.id===this.member()) &&
      (!project || project.memberIds.includes(member.id))).map(member => {
      const capacity = capacityInWindow(scope,member.id,window);
      return { member, capacity, allocations:scope.allocations.filter(item => item.memberId===member.id && currentProjects.has(item.projectId)).map(item => {
        const visible = item.dates.end>=window.start && item.dates.start<=window.end;
        const from = Math.max(0,daysBetween(window.start,item.dates.start));
        const through = Math.min(duration,daysBetween(window.start,item.dates.end)+1);
        return { item, visible, left:from/duration*100, width:(through-from)/duration*100,
          hours:allocationHoursInWindow(item,window) };
      }), adjustments:(data.availabilityAdjustments ?? []).filter(item => item.memberId===member.id && item.start<=window.end && item.end>=window.start) };
    }).filter(row => !this.condition() || (this.condition()==='over' && !!row.capacity.over) ||
      (this.condition()==='conflict' && row.capacity.conflict) || (this.condition()==='zero' && row.capacity.effective===0) ||
      (this.condition()==='unavailable' && row.capacity.effective===null));
  });
  readonly ticks = computed(() => {
    const {start,end} = this.window();
    if (!this.validWindow()) { return []; }
    const count = daysBetween(start,end)+1;
    const step = count<=7 ? 1 : Math.ceil(count/7);
    return Array.from({length:Math.ceil(count/step)},(_,i)=>({ day:addDays(start,i*step), position:100*i*step/count }));
  });
  readonly todayPosition = computed(() => {
    const day = this.reference();
    const {start,end} = this.window();
    return this.validWindow() && day>=start && day<=end ? 100*daysBetween(start,day)/(daysBetween(start,end)+1) : null;
  });
  readonly selectedAllocation = computed(() => this.access.data()?.allocations.find(item => item.id===this.selected()));
  readonly activity = computed(() => (this.access.data()?.peopleActivity ?? []).filter(item => item.kind === 'allocation' || item.kind === 'availability').slice(-15).reverse());
  readonly departments = computed(() => {
    const summary = new Map<string,{ name:string; allocated:number; effective:number; known:number }>();
    for (const row of this.rows()) {
      const id = row.member.departmentId;
      const total = summary.get(id) ?? {name:this.access.data()?.departments.find(item=>item.id===id)?.name ?? id,allocated:0,effective:0,known:0};
      total.allocated+=row.capacity.allocated; total.effective+=row.capacity.effective ?? 0; total.known+=row.capacity.effective===null ? 0 : 1;
      summary.set(id,total);
    }
    return [...summary.values()];
  });
  projectName(id:string):string { return this.projects().find(item=>item.id===id)?.name ?? 'Archived project'; }
  memberName(id:string):string { return this.access.data()?.members.find(item=>item.id===id)?.name ?? 'Member unavailable'; }
  step(offset:number):void {
    if (!this.validWindow()) { return; }
    const days = daysBetween(this.window().start,this.window().end)+1;
    const start = addDays(this.window().start,offset*days);
    const end = addDays(start,days-1);
    if (scheduleDay(start) && scheduleDay(end)) { this.start.set(start); this.end.set(end); }
  }
  preset(days:number):void { this.start.set(''); this.end.set(''); this.span.set(days); }
  private openDialog():void {
    if (!this.planningEditor || this.dialogRef) { return; }
    this.error.set('');
    this.dialogRef = this.dialog.open(this.planningEditor, { ariaLabel:'Edit planning record', maxWidth:'min(92vw, 45rem)' });
    this.dialogRef.afterClosed().pipe(takeUntilDestroyed(this.destroy)).subscribe(() => { this.dialogRef = undefined; this.editor.set(null); });
  }
  openAllocation(item?:ResourceAllocation):void {
    this.editor.set('allocation'); this.editId.set(item?.id);
    this.form.reset({ memberId:item?.memberId ?? this.member(), projectId:item?.projectId ?? this.project(),
      start:item?.dates.start ?? this.window().start, end:item?.dates.end ?? this.window().end, hours:item?.hours ?? 0, note:item?.note ?? '' });
    this.openDialog();
  }
  openAdjustment(item?:AvailabilityAdjustment):void {
    this.editor.set('availability'); this.editId.set(item?.id);
    this.form.reset({ memberId:item?.memberId ?? this.member(), start:item?.start ?? this.window().start, end:item?.end ?? this.window().start,
      hours:item?.dailyHours ?? 0, projectId:'', note:item?.note ?? '' });
    this.openDialog();
  }
  save():void {
    if (!this.editor()) { return; }
    const {memberId,projectId,start,end,hours,note} = this.form.getRawValue();
    const id = this.editId();
    const saved = this.editor()==='allocation' ? this.run({type:'people-allocation-save',id,input:{memberId,projectId,dates:{start,end},hours,note:note.trim()}}) :
      this.run({type:'people-availability-save',id,input:{memberId,start,end,dailyHours:hours,note:note.trim()}});
    if (saved) { this.editor.set(null); this.dialogRef?.close(); }
  }
  remove(type:'people-allocation-delete'|'people-availability-delete',id:string):void {
    this.confirm.confirm({title:'Remove planning record?',description:'This removes the selected planning record.',variant:'destructive'})
      .pipe(takeUntilDestroyed(this.destroy)).subscribe(ok=>{ if (ok) { this.run({type,id}); } });
  }
  private run(command:PeopleCommand):string | undefined {
    this.error.set(''); this.notice.set('');
    try { const id = this.access.repo.execute(command); this.notice.set('Planning changes saved.'); return id; }
    catch (error) { this.error.set(error instanceof Error ? error.message : 'Planning change could not be saved.'); return undefined; }
  }
}

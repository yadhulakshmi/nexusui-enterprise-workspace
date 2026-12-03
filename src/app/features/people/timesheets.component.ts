import { CommonModule, DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';

import { addDays } from '../../core/models/enterprise-data.model';
import { PeopleCommand, TimeEntry, Timesheet } from '../../core/models/people.model';
import { weekStart } from '../../core/models/people-operations';
import { allocationHoursInWindow } from '../../core/models/resource-capacity';
import { scheduleDay } from '../../core/models/task-management.model';
import { ConfirmationService } from '../../shared/components/confirmation-dialog/confirmation.service';
import { peopleAccess } from './people-access';

@Component({ standalone:true, selector:'nx-timesheets', imports:[CommonModule,ReactiveFormsModule,RouterModule],
  templateUrl:'./timesheets.component.html', styleUrls:['./people-pages.component.scss'], changeDetection:ChangeDetectionStrategy.OnPush })
export class TimesheetsComponent {
  readonly access = peopleAccess();
  private readonly route = inject(ActivatedRoute);
  private readonly document = inject(DOCUMENT);
  private readonly builder = inject(NonNullableFormBuilder);
  private readonly confirm = inject(ConfirmationService);
  private readonly destroy = inject(DestroyRef);
  readonly approvals = !!this.route.snapshot.data['approvals'];
  readonly member = signal('');
  readonly start = signal('');
  readonly selection = signal('');
  readonly filter = signal(this.approvals ? 'submitted' : '');
  readonly query = signal('');
  readonly project = signal(this.route.snapshot.queryParamMap.get('project') ?? '');
  readonly editing = signal<string | null>(null);
  readonly notice = signal('');
  readonly error = signal('');
  readonly period = computed(() => {
    const day = this.start() || this.access.data()?.asOf;
    return day ? weekStart(day) : '';
  });
  readonly end = computed(() => this.period() ? addDays(this.period(),6) : '');
  readonly list = computed(() => (this.access.data()?.timesheets ?? []).filter(item =>
    (this.approvals ? item.status!=='draft' : !this.member() || this.member()===item.memberId) &&
    (!this.filter() || this.filter()===item.status) && (!this.project() || item.entries.some(entry=>entry.projectId===this.project())) &&
    (!this.query() || [this.memberName(item.memberId),item.start].join(' ').toLowerCase().includes(this.query().toLowerCase())))
    .slice().sort((a,b)=>b.start.localeCompare(a.start) || a.id.localeCompare(b.id)));
  readonly sheet = computed(() => {
    const sheets = this.access.data()?.timesheets;
    return this.selection() ? sheets?.find(item=>item.id===this.selection()) :
      this.approvals ? undefined : sheets?.find(item=>item.memberId===this.member() && item.start===this.period());
  });
  readonly projects = computed(()=>this.access.data()?.projects.filter(item=>!item.archived && item.memberIds.includes(this.sheet()?.memberId ?? this.member())) ?? []);
  readonly form = this.builder.group({ day:'', projectId:'',taskId:'',minutes:30,note:'' });
  readonly totals = computed(() => {
    const sheet = this.sheet();
    if (!sheet) { return null; }
    const days = Array.from({length:7},(_,i)=>({day:addDays(sheet.start,i),minutes:0}));
    const project = new Map<string,number>();
    const tasks = new Map<string,number>();
    for (const entry of sheet.entries) {
      const day = days.find(item=>item.day===entry.day);
      if (day) { day.minutes+=entry.minutes; }
      project.set(entry.projectId,(project.get(entry.projectId) ?? 0)+entry.minutes);
      if (entry.taskId) { tasks.set(entry.taskId,(tasks.get(entry.taskId) ?? 0)+entry.minutes); }
    }
    const dates = {start:sheet.start,end:addDays(sheet.start,6)};
    const allocated = (this.access.data()?.allocations ?? []).filter(item=>item.memberId===sheet.memberId)
      .reduce((sum,item)=>sum+allocationHoursInWindow(item,dates),0);
    const minutes = days.reduce((sum,item)=>sum+item.minutes,0);
    return { days, project:[...project], tasks:[...tasks], allocated, minutes, variance:minutes/60-allocated };
  });
  readonly statusTotals = computed(() => ['draft','submitted','approved','rejected'].map(status=>({ status,
    minutes:this.list().filter(item=>item.status===status).flatMap(item=>item.entries).reduce((sum,item)=>sum+item.minutes,0) })));
  constructor() {
    if (this.approvals) { return; }
    const requested = this.route.snapshot.queryParamMap.get('member');
    if (requested && this.access.data()?.members.some(item=>item.id===requested && item.active)) { this.member.set(requested); return; }
    const email = this.access.context()?.profile.email.toLowerCase();
    try {
      const stored = JSON.parse(this.document.defaultView?.localStorage.getItem('nexusui.task-view.v1.'+email) ?? 'null');
      if (this.access.data()?.members.some(item=>item.id===stored?.member && item.active)) { this.member.set(stored.member); }
    } catch { }
  }
  totalMinutes(sheet: Timesheet):number { return sheet.entries.reduce((sum, row) => sum + row.minutes, 0); }
  memberName(id:string):string { return this.access.data()?.members.find(item=>item.id===id)?.name ?? 'Member unavailable'; }
  projectName(id:string):string { return this.access.data()?.projects.find(item=>item.id===id)?.name ?? 'Project unavailable'; }
  taskName(id:string):string { return this.access.data()?.tasks.find(item=>item.id===id)?.title ?? 'Task unavailable'; }
  tasks(projectId:string) { return this.access.data()?.tasks.filter(item=>item.projectId===projectId && !item.archived) ?? []; }
  step(offset:number):void { if (this.period()) { this.pick(addDays(this.period(),offset*7)); } }
  pick(day:string):void {
    if (scheduleDay(day)) { this.start.set(day); this.selection.set(''); this.editing.set(null); }
  }
  chooseMember(id:string):void { this.member.set(id); this.selection.set(''); this.editing.set(null); }
  openSheet():void {
    const id = this.run({type:'people-sheet-open',memberId:this.member(),day:this.period()});
    if (id) { this.selection.set(id); }
  }
  openEntry(item?:TimeEntry):void {
    this.editing.set(item?.id ?? '');
    this.form.reset({day:item?.day ?? this.sheet()?.start ?? '',projectId:item?.projectId ?? '',taskId:item?.taskId ?? '',minutes:item?.minutes ?? 30,note:item?.note ?? ''});
  }
  save():void {
    const sheet = this.sheet();
    const id = this.editing();
    if (!sheet || id===null) { return; }
    const fields = this.form.getRawValue();
    if (this.run({type:'people-entry-save',id:sheet.id,entryId:id || undefined,input:{...fields,taskId:fields.taskId || undefined}})) { this.editing.set(null); }
  }
  remove(entry:TimeEntry):void {
    const sheet = this.sheet();
    if (!sheet) { return; }
    this.confirm.confirm({title:'Remove time entry?',description:'This entry will be removed from the editable timesheet.',variant:'destructive'})
      .pipe(takeUntilDestroyed(this.destroy)).subscribe(ok=>{ if (ok) { this.run({type:'people-entry-delete',id:sheet.id,entryId:entry.id}); } });
  }
  change(status:'submitted'|'approved'|'rejected',reason?:string):void {
    const sheet = this.sheet();
    if (sheet && this.run({type:'people-sheet-state',id:sheet.id,status,reason})) { this.editing.set(null); }
  }
  private run(command:PeopleCommand):string | undefined {
    this.error.set(''); this.notice.set('');
    try { const id = this.access.repo.execute(command); this.notice.set('Timesheet changes saved.'); return id; }
    catch (error) { this.error.set(error instanceof Error ? error.message : 'Timesheet changes could not be saved.'); return undefined; }
  }
}

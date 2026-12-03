import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { map } from 'rxjs';

import { BusinessMember } from '../../core/models/enterprise-data.model';
import { PeopleCommand } from '../../core/models/people.model';
import { memberReferences } from '../../core/models/people-operations';
import { ConfirmationService } from '../../shared/components/confirmation-dialog/confirmation.service';
import { AvatarComponent } from '../../shared/ui/avatar/avatar.component';
import { peopleAccess } from './people-access';

@Component({ standalone: true, selector: 'nx-team-directory', imports: [CommonModule, ReactiveFormsModule, RouterModule, AvatarComponent],
  templateUrl: './team.component.html', styleUrls: ['./people-pages.component.scss'], changeDetection: ChangeDetectionStrategy.OnPush })
export class TeamComponent {
  readonly access = peopleAccess();
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroy = inject(DestroyRef);
  private readonly confirm = inject(ConfirmationService);
  private readonly builder = inject(NonNullableFormBuilder);
  readonly id = toSignal(this.route.paramMap.pipe(map(params => params.get('memberId'))));
  readonly editing = !!this.route.snapshot.data['editor'];
  readonly member = computed(() => this.access.data()?.members.find(item => item.id === this.id()));
  readonly totals = computed(() => {
    const members = this.access.data()?.members ?? [];
    const active = members.filter(member => member.active);
    return { active:active.length, inactive:members.length-active.length, departments:new Set(active.map(member=>member.departmentId)).size };
  });
  readonly departments = computed(() => this.access.data()?.departments ?? []);
  readonly query = signal('');
  readonly department = signal('');
  readonly availability = signal('');
  readonly state = signal('active');
  readonly title = signal('');
  readonly project = signal('');
  readonly projects = computed(() => this.access.data()?.projects.filter(item => !item.archived) ?? []);
  readonly skill = signal('');
  readonly sort = signal('name');
  readonly view = signal<'grid' | 'table'>('grid');
  readonly page = signal(0);
  readonly error = signal('');
  readonly rows = computed(() => {
    const query = this.query().trim().toLowerCase();
    return [...(this.access.data()?.members ?? [])].filter(item =>
      (!query || [item.name,item.id,item.email,item.jobTitle,...(item.skills ?? [])].join(' ').toLowerCase().includes(query)) &&
      (!this.project() || item.projectIds.includes(this.project())) && (!this.department() || item.departmentId === this.department()) && (!this.availability() || item.availability === this.availability()) &&
      (this.state() === 'all' || item.active === (this.state() === 'active')) &&
      (!this.skill() || item.skills?.some(skill => skill.toLowerCase().includes(this.skill().toLowerCase()))) &&
      (!this.title() || item.jobTitle.toLowerCase().includes(this.title().toLowerCase())))
      .sort((a,b) => this.sort() === 'title' ? a.jobTitle.localeCompare(b.jobTitle) || a.name.localeCompare(b.name) : a.name.localeCompare(b.name));
  });
  readonly index = computed(() => Math.min(this.page(), Math.max(0, Math.ceil(this.rows().length / 12) - 1)));
  readonly visible = computed(() => this.rows().slice(this.index()*12, (this.index()+1)*12));
  readonly chips = computed(() => [
    { control:this.query, defaultValue:'', label:'Search · '+this.query() },
    { control:this.department, defaultValue:'', label:'Department · '+this.dept(this.department()) },
    { control:this.project, defaultValue:'', label:'Project · '+(this.projects().find(item => item.id === this.project())?.name ?? this.project()) },
    { control:this.availability, defaultValue:'', label:'Availability · '+this.availability() },
    { control:this.state, defaultValue:'active', label:'State · '+this.state() },
    { control:this.title, defaultValue:'', label:'Position · '+this.title() },
    { control:this.skill, defaultValue:'', label:'Skill · '+this.skill() }
  ].filter(item => item.control() !== item.defaultValue));
  reset():void {
    for (const chip of this.chips()) { chip.control.set(chip.defaultValue); }
    this.page.set(0);
  }
  readonly snapshot = computed(() => {
    const data = this.access.data();
    const id = this.id();
    return { projects: data?.projects.filter(item => id && item.memberIds.includes(id)) ?? [],
      tasks: data?.tasks.filter(item => item.assigneeId === id) ?? [],
      history: data?.peopleActivity?.filter(item => item.kind === 'member' && item.recordId === id).slice().reverse() ?? [],
      canDelete: !!data && !!id && !memberReferences(data, id) };
  });
  readonly form = this.builder.group({ name:'', email:'', jobTitle:'', departmentId:'',
    weeklyCapacity: 40, availability: this.builder.control<BusinessMember['availability']>('available'), skills:'', profile:'' });

  constructor() {
    if (this.editing) {
      const member = this.access.repo.current?.members.find(item => item.id === this.route.snapshot.paramMap.get('memberId'));
      if (member) { this.form.patchValue({ ...member, skills: member.skills?.join(', ') ?? '', profile: member.profile ?? '' }); }
    }
  }
  dept(id: string): string { return this.departments().find(item => item.id === id)?.name ?? 'Department unavailable'; }
  save(): void {
    const { skills, ...value } = this.form.getRawValue();
    const id = this.run({ type:'people-member-save', id:this.id() ?? undefined,
      input:{ ...value, skills:skills.split(',').map(item => item.trim()).filter(Boolean) } });
    if (id) { void this.router.navigate(['/workspace/team',id]); }
  }
  run(command: PeopleCommand): string | undefined {
    this.error.set('');
    try { return this.access.repo.execute(command); }
    catch (error) { this.error.set(error instanceof Error ? error.message : 'Member change could not be saved.'); return undefined; }
  }
  change(member: BusinessMember, remove: boolean): void {
    this.confirm.confirm({ title: remove ? 'Delete member?' : member.active ? 'Deactivate member?' : 'Activate member?',
      description: 'Current leadership, assignments and retained history are validated before saving.', variant: remove ? 'destructive' : 'standard' })
      .pipe(takeUntilDestroyed(this.destroy)).subscribe(ok => {
        if (!ok) { return; }
        const id = this.run(remove ? { type:'people-member-delete', id:member.id } : { type:'people-member-state', id:member.id, active:!member.active });
        if (id && remove) { void this.router.navigateByUrl('/workspace/team'); }
      });
  }
}

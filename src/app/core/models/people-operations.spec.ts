import { createEnterpriseDemo } from '../data/demo-enterprise-data';
import { enterprisePayload, restoreEnterprise } from '../data/enterprise-persistence';
import { calculateDashboard } from '../../features/dashboard/dashboard-metrics';
import { applyPeopleCommand, validatePeople, weekStart } from './people-operations';
import { PeopleCommand } from './people.model';
import { allocationHoursInWindow, capacityInWindow } from './resource-capacity';

describe('Enterprise people and planning', () => {
  const data = createEnterpriseDemo('2026-12-01');
  const project = data.projects.find(item => item.status === 'active')!;
  const member = data.members.find(item => item.id === project.managerId)!;
  let sequence = 0;
  const apply = (command: PeopleCommand, source = data, role: 'administrator' | 'project-manager' | 'team-member' = 'administrator') => {
    const result = applyPeopleCommand(source, command, { role, actor:'Demo reviewer', timestamp:'2026-12-01T12:00:00Z', makeId:()=>String(++sequence) });
    validatePeople(result.data);
    return result;
  };
  beforeEach(() => { sequence = 100; });

  it('migrates Phase 7 records and round-trips schema 3 people changes', () => {
    const raw = { version:2, seedDay:data.asOf, ...enterprisePayload(data) };
    const restored = restoreEnterprise(raw)?.data;
    expect(restored?.tasks.map(item=>item.id)).toEqual(data.tasks.map(item=>item.id));
    const added = apply({type:'people-member-save', input:{...member,name:'Demo Planner',email:'planner-new@example.com'}},restored);
    const v3 = {version:3,seedDay:data.asOf,...enterprisePayload(added.data)};
    expect(restoreEnterprise(v3)?.data.members.find(item=>item.id===added.id)?.name).toBe('Demo Planner');
    expect(restoreEnterprise({...v3, allocations:[null]})).toBeUndefined();
  });

  it('protects current leaders and requires administrative member permissions', () => {
    expect(() => apply({type:'people-member-state',id:member.id,active:false})).toThrowError(/Reassign/);
    expect(() => apply({type:'people-member-save',input:member},data,'project-manager')).toThrowError(/administrators/);
    expect(() => apply({type:'people-member-save',input:{...member,email:'someone@other.test'}})).toThrow();
    expect(() => apply({type:'people-member-save',input:member})).toThrowError(/unique/);
  });

  it('deactivates an unassigned member, preserves the ID on edit, and deletes only after deactivation', () => {
    const added = apply({type:'people-member-save',input:{...member,name:'Demo Analyst',email:'analyst-new@example.com'}});
    expect(() => apply({type:'people-member-delete',id:added.id},added.data)).toThrowError(/Deactivate/);
    const changed = apply({type:'people-member-save',id:added.id,input:{...member,name:'Demo Analyst II',email:'analyst-new@example.com'}},added.data);
    expect(changed.id).toBe(added.id);
    const deactivated = apply({type:'people-member-state',id:added.id,active:false},changed.data);
    const removed = apply({type:'people-member-delete',id:added.id},deactivated.data);
    expect(removed.data.members.some(item=>item.id===added.id)).toBeFalse();
  });

  it('archives and restores eligible departments and rejects cycles and live references', () => {
    const parent = apply({type:'people-department-save',input:{name:'Demo division',label:'Division',description:'Sample department.',leadId:''}});
    const child = apply({type:'people-department-save',input:{name:'Demo branch',label:'Branch',description:'Sample branch.',leadId:'',parentId:parent.id}},parent.data);
    const prior = child.data.departments.find(item=>item.id===parent.id)!;
    expect(() => apply({type:'people-department-save',id:parent.id,input:{...prior,parentId:child.id}},child.data)).toThrowError(/cycle/);
    expect(() => apply({type:'people-department-state',id:parent.id,archived:true},child.data)).toThrowError(/Move active/);
    const archived = apply({type:'people-department-state',id:child.id,archived:true},child.data);
    const restored = apply({type:'people-department-state',id:child.id,archived:false},archived.data);
    expect(restored.data.departments.find(item=>item.id===child.id)?.archived).toBeFalse();
  });

  it('prorates inclusive hours and exposes allocation conflicts without blocking valid planning', () => {
    const window = {start:'2026-12-01',end:'2026-12-07'};
    const row = {memberId:member.id,projectId:project.id,dates:{start:'2026-11-30',end:'2026-12-03'},hours:40};
    expect(allocationHoursInWindow(row,window)).toBe(30);
    const first = apply({type:'people-allocation-save',input:row},data,'project-manager');
    const next = apply({type:'people-allocation-save',input:row},first.data,'project-manager');
    const stats = capacityInWindow(next.data,member.id,window);
    expect(stats.conflict).toBeTrue();
    expect(stats.over).toBeGreaterThan(0);
    expect(() => apply({type:'people-allocation-save',input:{...row,memberId:'missing'}},data)).toThrow();
  });

  it('distinguishes zero capacity from unavailable capacity and excludes archived project hours', () => {
    const modified = { ...data, projects:data.projects.map(item => item.id===project.id ? {...item,archived:true} : item),
      members:data.members.map(item => item.id===member.id ? {...item,weeklyCapacity:0} : item) };
    const window = {start:data.asOf,end:data.asOf};
    const stats = capacityInWindow(modified,member.id,window);
    expect(stats.effective).toBe(0);
    expect(stats.utilization).toBeNull();
    expect(capacityInWindow(modified,'missing',window).effective).toBeNull();
    expect(stats.allocated).toBeLessThan(capacityInWindow(data,member.id,window).allocated);
  });

  it('applies distinct availability adjustments to the dashboard and rejects overlapping dates', () => {
    const change = {memberId:member.id,start:data.asOf,end:data.asOf,dailyHours:0,note:'Nonworking day'};
    const prior = calculateDashboard(data).workload.members.find(item=>item.id===member.id)!.capacity;
    const saved = apply({type:'people-availability-save',input:change});
    const after = calculateDashboard(saved.data).workload.members.find(item=>item.id===member.id)!.capacity;
    expect(after).toBeCloseTo(prior-member.weeklyCapacity/7);
    expect(() => apply({type:'people-availability-save',input:change},saved.data)).toThrowError(/overlap/);
  });

  it('validates whole minutes, daily caps, task relationships and the review workflow', () => {
    expect(weekStart('2024-02-29')).toBe('2024-02-26');
    expect(weekStart('2027-01-01')).toBe('2026-12-28');
    const opened = apply({type:'people-sheet-open',memberId:member.id,day:data.asOf});
    const id = opened.id;
    expect(() => apply({type:'people-sheet-state',id,status:'submitted'},opened.data)).toThrowError(/Add a time entry/);
    const entry = {day:data.asOf,projectId:project.id,minutes:1200,note:'Draft review'};
    expect(() => apply({type:'people-entry-save',id,input:{...entry,minutes:1.5}},opened.data)).toThrow();
    const logged = apply({type:'people-entry-save',id,input:entry},opened.data);
    expect(() => apply({type:'people-entry-save',id,input:{...entry,minutes:300}},logged.data)).toThrowError(/1440/);
    const sent = apply({type:'people-sheet-state',id,status:'submitted'},logged.data);
    expect(() => apply({type:'people-entry-save',id,input:entry},sent.data)).toThrowError(/Only draft or rejected/);
    expect(() => apply({type:'people-sheet-state',id,status:'rejected',reason:' '},sent.data)).toThrowError(/rejection reason/);
    const rejected = apply({type:'people-sheet-state',id,status:'rejected',reason:'Clarify the review.'},sent.data);
    const resent = apply({type:'people-sheet-state',id,status:'submitted'},rejected.data);
    const approved = apply({type:'people-sheet-state',id,status:'approved'},resent.data,'project-manager');
    expect(approved.data.timesheets?.[0].history.map(item=>item.status)).toEqual(['draft','submitted','rejected','submitted','approved']);
    expect(() => apply({type:'people-sheet-open',memberId:member.id,day:data.asOf},data,'team-member')).toThrowError(/read-only/);
  });
});

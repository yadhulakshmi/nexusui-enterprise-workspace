import { addDays, EnterpriseData } from '../../core/models/enterprise-data.model';
import { DemoRole } from '../../core/models/auth.model';
import { canPlanResources } from '../../core/models/people.model';
import { allocationHoursInWindow, capacityInWindow } from '../../core/models/resource-capacity';
import { DashboardFilter } from '../dashboard/dashboard-metrics';
import { currentDashboardData, normalizeScope, projectScope } from '../dashboard/filters/dashboard-scope';

export const subjects = ['projects', 'tasks', 'resources', 'financials', 'timesheets'] as const;
export type Subject = typeof subjects[number];
export type Cell = string | number;
export interface ReportConfig { readonly name: string; readonly description?:string; readonly sort?:'name'|'reverse'; readonly subject: Subject; readonly filter: DashboardFilter; readonly columns: readonly string[]; }
export const columns: Record<Subject, readonly string[]> = {
  projects: ['Project','Code','Department','Status','Health','Progress %','Target UTC'],
  tasks: ['Task','Project','Assignee','Status','Priority','Due UTC','Overdue'],
  resources: ['Member','Nominal h','Effective h','Allocated h','Utilization %'],
  financials: ['Project','Budget USD','Actual USD','Variance USD','Utilization %'],
  timesheets: ['Member','Week UTC','Status','Logged minutes','Approved minutes']
};
export const reportNames: Record<Subject,string> = {projects:'Project portfolio',tasks:'Task delivery',resources:'Resource capacity',financials:'Financial variance',timesheets:'Timesheet review'};

export function reportData(source: EnterpriseData, subject: Subject, raw: DashboardFilter, role: DemoRole) {
  if (!canPlanResources(role)) { throw new Error('Reporting is available to administrators and project managers.'); }
  const current = currentDashboardData(source);
  const filter = normalizeScope(raw, current);
  const data = projectScope(current, filter);
  const projectIds = new Set(data.projects.map(item => item.id));
  const members = new Map(data.members.map(item => [item.id, item.name]));
  const departments = new Map(data.departments.map(item => [item.id, item.name]));
  const projects = new Map(data.projects.map(item => [item.id,item.name]));
  const window = filter.dates ?? {start:data.asOf,end:addDays(data.asOf,6)};
  const rounded = (value: number) => Math.round(value * 100) / 100;
  const tables: Record<Subject, () => readonly Cell[][]> = {
    projects: () => data.projects.map(item => [item.name,item.code,departments.get(item.departmentId) ?? '',item.status,item.health,item.progress,item.target]),
    tasks: () => data.tasks.map(item => [item.title,projects.get(item.projectId) ?? '',members.get(item.assigneeId) ?? 'Unassigned',item.status,item.priority,item.due,
      item.status !== 'completed' && item.due < data.asOf ? 'Yes' : 'No']),
    resources: () => {
      const assigned = new Set(data.projects.flatMap(item => item.memberIds));
      return data.members.filter(item => item.active && assigned.has(item.id) && (!filter.memberId || filter.memberId===item.id)).map(item => {
        const row = capacityInWindow(data,item.id,window);
        return [item.name,rounded(row.nominal ?? 0),rounded(row.effective ?? 0),rounded(row.allocated),row.utilization===null ? 'Unavailable' : rounded(row.utilization)];
      });
    },
    financials: () => data.projects.map(item => [item.name,item.budget,item.actualCost,rounded(item.budget-item.actualCost),
      item.budget ? rounded(100*item.actualCost/item.budget) : 'Unavailable']),
    timesheets: () => (source.timesheets ?? []).filter(item => (!filter.memberId || filter.memberId===item.memberId) && members.has(item.memberId)).flatMap(item => {
      const entries = item.entries.filter(entry=>projectIds.has(entry.projectId) && (!filter.dates || (entry.day>=filter.dates.start && entry.day<=filter.dates.end)));
      if (!entries.length && (item.entries.length || filter.dates || filter.projectId || filter.departmentId || filter.health || filter.status)) { return []; }
      const total = entries.reduce((sum,entry)=>sum+entry.minutes,0);
      return [[members.get(item.memberId) ?? '',item.start,item.status,total,item.status==='approved'?total:0]];
    })
  };
  const rows = [...tables[subject]()].sort((a,b)=>String(a[0]).localeCompare(String(b[0])) || String(a[1]).localeCompare(String(b[1])));
  return {rows,filter,window,headers:columns[subject], asOf:source.asOf, scoped:data};
}

export function insightSummary(source:EnterpriseData, subject:Subject, raw:DashboardFilter, role:DemoRole) {
  return summarizeInsight(source,subject,reportData(source,subject,raw,role));
}

export function summarizeInsight(source:EnterpriseData, subject:Subject, model:ReturnType<typeof reportData>) {
  const data=model.scoped;
  const sum=(index:number)=>model.rows.reduce((total,row)=>total+(typeof row[index]==='number'?Number(row[index]):0),0);
  const dateMatch=(day:string)=>!model.filter.dates || (day>=model.filter.dates.start && day<=model.filter.dates.end);
  const counts=(labels:readonly string[])=>{
    const values=new Map<string,number>();
    for(const label of labels){values.set(label,(values.get(label) ?? 0)+1);}
    return [...values].sort(([a],[b])=>a.localeCompare(b)).map(([label,value])=>({label,value}));
  };
  const chart=new Map<string,number>();
  const departments=new Map(source.departments.map(row=>[row.id,row.name]));
  const projects=new Map(source.projects.map(row=>[row.id,row]));
  const memberDepartments=new Map(source.members.map(row=>[row.id,departments.get(row.departmentId) ?? 'Unassigned']));
  const breakdowns:{ title:string; rows:readonly {label:string;value:number}[] }[]=[];
  const totals=(pairs:readonly (readonly [string,number])[])=>{
    const rows=new Map<string,number>();
    for(const [label,value] of pairs){rows.set(label,(rows.get(label) ?? 0)+value);}
    return [...rows].sort(([a],[b])=>a.localeCompare(b)).map(([label,value])=>({label,value}));
  };
  const add=(day:string,units:number)=>{if(dateMatch(day)){chart.set(day.slice(0,7),(chart.get(day.slice(0,7)) ?? 0)+units);}};
  let metrics:readonly {label:string;value:number}[];
  let groups:readonly {label:string;value:number}[]=[];
  switch(subject){
    case 'projects': {
      const completed=data.projects.filter(item=>item.completed && dateMatch(item.completed));
      completed.forEach(item=>add(item.completed!,1));
      metrics=[{label:'Current projects',value:data.projects.length},{label:'Active projects',value:data.projects.filter(item=>item.status==='active').length},
        {label:'At-risk or delayed projects',value:data.projects.filter(item=>item.health!=='on-track').length},
        {label:'Recorded completions',value:completed.length},{label:'Completed by target',value:completed.filter(item=>item.completed!<=item.target).length},
        {label:'Milestones completed',value:data.milestones.filter(item=>item.status==='completed').length},
        {label:'Open manual risks',value:data.risks?.filter(item=>item.status==='open').length ?? 0}];
      groups=counts(model.rows.map(row=>String(row[2])));
      const ids=new Set(data.projects.map(row=>row.id));
      const entries=(source.timesheets ?? []).filter(sheet=>!model.filter.memberId || sheet.memberId===model.filter.memberId)
        .flatMap(sheet=>sheet.entries.filter(row=>ids.has(row.projectId) && dateMatch(row.day)).map(row=>({row,member:sheet.memberId})));
      const planningWindows=(source.timesheets ?? []).filter(sheet=>(!model.filter.memberId || sheet.memberId===model.filter.memberId) &&
        sheet.entries.some(row=>ids.has(row.projectId) && dateMatch(row.day)));
      const planned=planningWindows.reduce((sum,sheet)=>{
        const end=addDays(sheet.start,6), range=model.filter.dates;
        const window={start:range && range.start>sheet.start?range.start:sheet.start,end:range && range.end<end?range.end:end};
        return sum+data.allocations.filter(row=>row.memberId===sheet.memberId).reduce((total,row)=>total+allocationHoursInWindow(row,window),0);
      },0);
      metrics=[...metrics,{label:'Logged hours in reported periods',value:sum(3)/60},{label:'Planned hours in reported periods',value:planned}];
      breakdowns.push({title:'Logged minutes by project',rows:totals(entries.map(({row})=>[projects.get(row.projectId)?.name ?? 'Project unavailable',row.minutes]))},
        {title:'Logged minutes by department',rows:totals(entries.map(({member,row})=>[memberDepartments.get(member) ?? 'Unassigned',row.minutes]))});
      breakdowns.push({title:'Project lifecycle',rows:counts(data.projects.map(row=>row.status))},
        {title:'Project health',rows:counts(data.projects.map(row=>row.health))},
        {title:'Project priority',rows:counts(data.projects.map(row=>row.priority))});
      break;
    }
    case 'tasks': {
      const closed=data.tasks.filter(item=>item.status==='completed');
      const open=data.tasks.filter(item=>item.status!=='completed');
      closed.forEach(item=>{if(item.completed){add(item.completed,1);}});
      const unfinished=new Set(source.tasks.filter(item=>item.status!=='completed').map(item=>item.id));
      metrics=[{label:'Open tasks',value:open.length},{label:'Completion rate %',value:data.tasks.length?100*closed.length/data.tasks.length:0},
        {label:'Overdue tasks',value:open.filter(item=>item.due<data.asOf).length},{label:'Due in seven UTC days',value:open.filter(item=>item.due>=data.asOf && item.due<=addDays(data.asOf,6)).length},
        {label:'Blocked tasks',value:open.filter(item=>item.status==='blocked'||item.dependencyIds.some(id=>unfinished.has(id))).length},
        {label:'Unassigned tasks',value:data.tasks.filter(item=>!item.assigneeId).length}];
      groups=counts(data.tasks.map(item=>item.priority));
      breakdowns.push({title:'Tasks by project',rows:counts(model.rows.map(row=>String(row[1])))},
        {title:'Tasks by department',rows:counts(data.tasks.map(row=>departments.get(projects.get(row.projectId)?.departmentId ?? '') ?? 'Unassigned'))});
      break;
    }
    case 'resources':
      metrics=[{label:'Nominal hours',value:sum(1)},{label:'Effective hours',value:sum(2)},{label:'Allocated hours',value:sum(3)},
        {label:'Availability adjustment impact h',value:sum(2)-sum(1)},
        {label:'Remaining hours',value:model.rows.reduce((total,row)=>total+Math.max(0,Number(row[2])-Number(row[3])),0)},
        {label:'Overallocated hours',value:model.rows.reduce((total,row)=>total+Math.max(0,Number(row[3])-Number(row[2])),0)}];
      breakdowns.push({title:'Allocated hours by department',rows:totals(data.allocations.map(row=>[memberDepartments.get(row.memberId) ?? 'Unassigned',allocationHoursInWindow(row,model.window)]))},
        {title:'Allocated hours by project',rows:totals(data.allocations.map(row=>[projects.get(row.projectId)?.name ?? 'Project unavailable',allocationHoursInWindow(row,model.window)]))});
      break;
    case 'financials':
      metrics=[{label:'Budget USD',value:sum(1)},{label:'Actual USD',value:sum(2)},{label:'Variance USD',value:sum(3)},
        {label:'Over-budget projects',value:model.rows.filter(row=>Number(row[3])<0).length},
        {label:'Budget utilization %', value:sum(1)>0 ? 100*sum(2)/sum(1) : 0}];
      breakdowns.push({title:'Budget USD by department',rows:totals(data.projects.map(row=>[departments.get(row.departmentId) ?? 'Unassigned',row.budget]))},
        {title:'Actual USD by department',rows:totals(data.projects.map(row=>[departments.get(row.departmentId) ?? 'Unassigned',row.actualCost]))});
      break;
    case 'timesheets': {
      for(const row of model.rows){
        const week=String(row[1]);
        chart.set(week,(chart.get(week) ?? 0)+Number(row[3]));
      }
      metrics=['draft','submitted','approved','rejected'].map(status=>({label:status+' minutes',
        value:model.rows.filter(row=>row[2]===status).reduce((total,row)=>total+Number(row[3]),0)}));
      groups=counts(model.rows.map(row=>String(row[2])));
      const ids=new Set(data.projects.map(row=>row.id));
      const entries=(source.timesheets ?? []).filter(sheet=>!model.filter.memberId || sheet.memberId===model.filter.memberId)
        .flatMap(sheet=>sheet.entries.filter(row=>ids.has(row.projectId) && dateMatch(row.day)).map(row=>({row,member:sheet.memberId})));
      const planningWindows=(source.timesheets ?? []).filter(sheet=>(!model.filter.memberId || sheet.memberId===model.filter.memberId) &&
        sheet.entries.some(row=>ids.has(row.projectId) && dateMatch(row.day)));
      const planned=planningWindows.reduce((sum,sheet)=>{
        const end=addDays(sheet.start,6), range=model.filter.dates;
        const window={start:range && range.start>sheet.start?range.start:sheet.start,end:range && range.end<end?range.end:end};
        return sum+data.allocations.filter(row=>row.memberId===sheet.memberId).reduce((total,row)=>total+allocationHoursInWindow(row,window),0);
      },0);
      metrics=[...metrics,{label:'Logged hours in reported periods',value:sum(3)/60},{label:'Planned hours in reported periods',value:planned}];
      breakdowns.push({title:'Logged minutes by project',rows:totals(entries.map(({row})=>[projects.get(row.projectId)?.name ?? 'Project unavailable',row.minutes]))},
        {title:'Logged minutes by department',rows:totals(entries.map(({member,row})=>[memberDepartments.get(member) ?? 'Unassigned',row.minutes]))});
      breakdowns.push({title:'Project lifecycle',rows:counts(data.projects.map(row=>row.status))},
        {title:'Project health',rows:counts(data.projects.map(row=>row.health))},
        {title:'Project priority',rows:counts(data.projects.map(row=>row.priority))});
      break;
    }
  }
  return {metrics,groups,breakdowns,trend:[...chart].sort(([a],[b])=>a.localeCompare(b)).slice(-24).map(([label,value])=>({label,value}))};
}

function csvCell(value: Cell): string {
  if (typeof value === 'number' && Number.isFinite(value)) { return String(value); }
  const text = String(value);
  const safe = /^[\s\uFEFF]*[=+\-@\uFF1D\uFF0B\uFF0D\uFF20]/u.test(text) || /^[\t\r\n]/.test(text) ? "'" + text : text;
  return '"' + safe.replace(/"/g,'""') + '"';
}
export function reportCsv(data: EnterpriseData, config: ReportConfig, role: DemoRole): string {
  const model = reportData(data,config.subject,config.filter,role);
  const selected = model.headers.map((name,index)=>({name,index})).filter(item=>config.columns.includes(item.name));
  if (!selected.length) { throw new Error('Select at least one permitted column.'); }
  return '\uFEFF' + [selected.map(item=>item.name),...(config.sort==='reverse'?[...model.rows].reverse():model.rows).map(row=>selected.map(item=>row[item.index]))]
    .map(row=>row.map(csvCell).join(',')).join('\r\n');
}

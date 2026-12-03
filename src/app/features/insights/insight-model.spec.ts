import { createEnterpriseDemo } from '../../core/data/demo-enterprise-data';
import { insightSummary, reportCsv, reportData } from './insight-model';
import { emptyLibrary, parseLibrary } from './library-model';
import { readLocalText } from './local-text';

describe('Workspace insights and local library rules',()=>{
  const seed=createEnterpriseDemo('2026-12-03');
  it('filters the current project cohort and keeps signed financial variance',()=>{
    const project={...seed.projects[0],budget:100,actualCost:125};
    const data={...seed,projects:[project,...seed.projects.slice(1)]};
    const result=reportData(data,'financials',{projectId:project.id},'administrator');
    expect(result.rows).toEqual([[project.name,100,125,-25,125]]);
    expect(insightSummary(data,'financials',{projectId:project.id},'project-manager').metrics.find(item=>item.label==='Over-budget projects')?.value).toBe(1);
    expect(()=>reportData(data,'financials',{},'team-member')).toThrowError(/administrators/);
  });

  it('exports all scoped rows, preserves numeric negatives and neutralizes executable spreadsheet text',()=>{
    const project={...seed.projects[0],name:' =SUM(1,2) "note"\nline',budget:100,actualCost:125};
    const data={...seed,projects:[project,...seed.projects.slice(1)]};
    const config={name:'Finance',subject:'financials' as const,filter:{projectId:project.id},columns:['Project','Variance USD']};
    const csv=reportCsv(data,config,'administrator');
    expect(csv).toContain('"Project","Variance USD"');
    expect(csv).toContain('"\' =SUM(1,2) ""note""\nline",-25');
    expect(csv).not.toContain('Actual USD');
    expect(()=>reportCsv(data,config,'team-member')).toThrow();
    expect(()=>reportCsv(data,{...config,columns:['Member email']},'administrator')).toThrowError(/permitted column/);
  });

  it('uses scoped entry minutes and separates approved time from draft time',()=>{
    const project=seed.projects[0], memberId=project.managerId;
    const entry={id:'entry-1',projectId:project.id,day:'2026-12-03',minutes:45,note:'Demo work'};
    const data={...seed,timesheets:[{id:'sheet-1',memberId,start:'2026-11-30',status:'approved' as const,entries:[entry],history:[]},
      {id:'sheet-2',memberId,start:'2026-11-30',status:'draft' as const,entries:[{...entry,id:'entry-2',minutes:25}],history:[]}]};
    const totals=insightSummary(data,'timesheets',{projectId:project.id},'administrator');
    expect(totals.metrics.find(item=>item.label==='approved minutes')?.value).toBe(45);
    expect(totals.metrics.find(item=>item.label==='draft minutes')?.value).toBe(25);
    expect(reportData(data,'timesheets',{projectId:seed.projects[1].id},'administrator').rows.length).toBe(0);
  });

  it('rejects malformed libraries, folder cycles and unauthorized report columns',()=>{
    expect(parseLibrary(emptyLibrary())).toEqual(emptyLibrary());
    expect(parseLibrary({...emptyLibrary(),folders:[{id:'first',name:'First',parent:'second'},{id:'second',name:'Second',parent:'first'}]})).toBeUndefined();
    const report={id:'report',name:'Test',subject:'tasks',columns:['Password'],filter:{},updated:'2026-12-03T00:00:00Z'};
    expect(parseLibrary({...emptyLibrary(),reports:[report]})).toBeUndefined();
  });

  it('accepts bounded UTF-8 files and rejects unsupported or disguised content',async()=>{
    const file=(name:string,body:string,type='text/plain')=>Object.assign(new Blob([body],{type}),{name}) as File;
    await expectAsync(readLocalText(file('brief.txt','Résumé — workspace'))).toBeResolvedTo('Résumé — workspace');
    await expectAsync(readLocalText(file('page.txt','<!doctype html><html>'))).toBeRejected();
    await expectAsync(readLocalText(file('preview.svg','<svg>'))).toBeRejected();
    await expectAsync(readLocalText(file('too-large.txt','a'.repeat(65537)))).toBeRejected();
  });
});

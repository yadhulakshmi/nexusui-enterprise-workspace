import { CommonModule, DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, DestroyRef, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';

import { addDays } from '../../core/models/enterprise-data.model';
import { EnterpriseDataService } from '../../core/services/enterprise-data.service';
import { ConfirmationService } from '../../shared/components/confirmation-dialog/confirmation.service';
import { EnterpriseChartComponent } from '../../shared/charts/enterprise-chart.component';
import { pageWindow } from '../../shared/ui/pages/page-window';
import { ChartData } from '../../shared/charts/chart-options';
import { DashboardFilter } from '../dashboard/dashboard-metrics';
import { currentDashboardData, normalizeScope, scopeKeys, scopeLabels, scopeOptions } from '../dashboard/filters/dashboard-scope';
import { columns, insightSummary, reportCsv, ReportConfig, reportData, reportNames, Subject, subjects, summarizeInsight } from './insight-model';
import { downloadText } from './local-download';
import { WorkspaceLibrary } from './workspace-library.service';

@Component({standalone:true,selector:'nx-insights',imports:[CommonModule,RouterModule,EnterpriseChartComponent],
  templateUrl:'./insights.component.html',styleUrls:['./workspace-pages.component.scss'],changeDetection:ChangeDetectionStrategy.OnPush})
export class InsightsComponent {
  private readonly route=inject(ActivatedRoute);
  private readonly router=inject(Router);
  private readonly document=inject(DOCUMENT);
  private readonly destroy=inject(DestroyRef);
  private readonly confirm=inject(ConfirmationService);
  readonly library=inject(WorkspaceLibrary);
  readonly data=toSignal(inject(EnterpriseDataService).data$);
  readonly routeData=toSignal(this.route.data);
  readonly queryParams=toSignal(this.route.queryParamMap);
  readonly params=toSignal(this.route.paramMap);
  readonly reports=computed(()=>this.routeData()?.['reports']===true);
  readonly savedId=computed(()=>this.params()?.get('reportId') ?? '');
  readonly building=computed(()=>!this.reports() || this.routeData()?.['builder']===true || !!this.savedId());
  readonly missing=computed(()=>!!this.savedId() && !this.library.data().reports.some(item=>item.id===this.savedId()));
  readonly subject=signal<Subject>('projects');
  readonly filter=signal<DashboardFilter>({});
  readonly description=signal('');
  readonly reverse=signal(false);
  readonly category=signal('');
  readonly name=signal('Project portfolio');
  readonly selected=signal<readonly string[]>(columns.projects);
  readonly error=signal('');
  readonly notice=signal('');
  readonly query=signal('');
  readonly page=signal(0);
  readonly exportAt=signal('');
  readonly subjects=subjects;
  readonly names=reportNames;
  readonly fields=scopeKeys;
  readonly labels=scopeLabels;
  readonly options=computed(()=>{const data=this.data();return data ? scopeOptions(currentDashboardData(data),this.model()?.filter ?? {}) : undefined;});
  readonly model=computed(()=>{
    const data=this.data(),role=this.library.context()?.profile.role;
    return data && role && this.library.planner() ? reportData(data,this.subject(),this.filter(),role) : undefined;
  });
  readonly rows=computed(()=>{const rows=this.model()?.rows ?? [];return this.reverse()?[...rows].reverse():rows;});
  readonly paging=computed(()=>pageWindow(this.rows().length,20,this.page()));
  readonly visibleCols=computed(()=>this.model()?.headers.map((name,index)=>({name,index})).filter(item=>this.selected().includes(item.name)) ?? []);
  readonly unavailableFilters=computed(()=>{
    const current=this.model()?.filter;
    const selected=this.filter();
    return !!current && (scopeKeys.some(key=>!!selected[key] && selected[key]!==current[key]) || (!!selected.dates && !current.dates));
  });
  readonly reportsList=computed(()=>this.library.data().reports.filter(item=>(!this.category() || item.subject===this.category()) && item.name.toLowerCase().includes(this.query().trim().toLowerCase())));
  readonly history=computed(()=>this.library.data().history.filter(item=>item.kind==='report').slice().reverse());
  readonly totals=computed(()=>{
    const model=this.model();
    if (!model) { return []; }
    return this.visibleCols().flatMap(col=>/USD|minutes| h$/.test(col.name) ? [{label:col.name,value:model.rows.reduce((sum,row)=>sum+(Number(row[col.index]) || 0),0)}] : []);
  });
  readonly overview=computed(()=>{
    const data=this.data(),role=this.library.context()?.profile.role;
    if(!data || !role || !this.library.planner() || this.reports() || this.routeData()?.['subject']){return [];}
    return subjects.map(subject=>({subject,metrics:(subject===this.subject()?this.summary()?.metrics ?? []:
      insightSummary(data,subject,this.filter(),role).metrics).slice(0,3)}));
  });
  readonly showTrend=signal(false);
  readonly summary=computed(()=>{
    const data=this.data(),model=this.model();
    return data && model && !this.reports() ? summarizeInsight(data,this.subject(),model) : undefined;
  });
  readonly plot=computed<ChartData>(()=>{
    const model=this.model();
    if (!model) { return {kind:'donut',valueLabel:'Records',rows:[]}; }
    const subject=this.subject();
    if (this.showTrend() && this.summary()?.trend.length){return {kind:'line',valueLabel:subject==='timesheets'?'Logged minutes':'Recorded completions',rows:this.summary()!.trend};}
    if (subject==='resources' || subject==='financials') {
      const resource=subject==='resources', grouped=new Map<string,{label:string;value:number;comparison:number}>();
      for (const row of model.rows) {
        const label=String(row[0]);
        const group=grouped.get(label) ?? {label,value:0,comparison:0};
        group.value+=Number(row[resource?3:2]);group.comparison+=Number(row[resource?2:1]);grouped.set(label,group);
      }
      return {kind:'bar',valueLabel:resource?'Allocated h':'Actual USD',comparisonLabel:resource?'Effective h':'Budget USD',
        rows:[...grouped.values()].sort((a,b)=>b.value-a.value || a.label.localeCompare(b.label)).slice(0,12)};
    }
    const values=new Map<string,number>();
    for (const row of model.rows) {
      const label=String(row[subject==='timesheets'?2:3]);
      values.set(label,(values.get(label) ?? 0)+(subject==='timesheets'?Number(row[3]):1));
    }
    return {kind:'donut',valueLabel:subject==='timesheets'?'Logged minutes':'Records',rows:[...values].map(([label,value])=>({label,value}))};
  });
  private loaded='';
  constructor(){
    effect(()=>{
      const id=this.savedId();
      const setup=this.routeData();
      const saved=id ? this.library.data().reports.find(item=>item.id===id) : undefined;
      const requested=this.queryParams()?.get('subject');
      const template=subjects.find(item=>item===requested);
      const identity=this.library.context()?.profile.email ?? '';
      const key=JSON.stringify([identity,id,saved?.id,setup?.['subject'],template]);
      if(key===this.loaded){return;}
      this.loaded=key;
      this.notice.set('');this.error.set('');this.exportAt.set('');this.query.set('');this.category.set('');
      this.choose(saved?.subject ?? setup?.['subject'] ?? template ?? 'projects');
      this.filter.set(saved?.filter ?? {});
      if(saved){this.selected.set(saved.columns);this.name.set(saved.name);this.description.set(saved.description ?? '');this.reverse.set(saved.sort==='reverse');}
    },{allowSignalWrites:true});
  }
  choiceLabel(options:readonly {id:string;label:string}[],id?:string):string {return options.find(item=>item.id===id)?.label ?? '';}
  choose(value:string):void{
    const subject=subjects.find(item=>item===value);
    if(!subject){return;}
    this.description.set('');this.reverse.set(false);this.showTrend.set(false);this.subject.set(subject);this.name.set(reportNames[subject]);this.selected.set(columns[subject]);this.page.set(0);
  }
  scope(key:typeof scopeKeys[number],value:string):void{
    const data=this.data();
    if(data){this.filter.set(normalizeScope({...this.filter(),[key]:value || undefined},currentDashboardData(data)));this.page.set(0);}
  }
  period(days:number):void {const date=this.data()?.asOf;if(date){this.dates(addDays(date,1-days),date);}}
  dates(start:string,end:string):void{
    const data=this.data();
    if(!data){return;}
    const scoped=normalizeScope({...this.filter(),dates:start && end?{start,end}:undefined},currentDashboardData(data));
    this.error.set((start || end) && !scoped.dates?'Use an inclusive UTC date range ending on or before the snapshot.':'');
    if(scoped.dates || (!start && !end)){this.filter.set(scoped);this.page.set(0);}
  }
  toggle(column:string,checked:boolean):void{
    this.selected.update(value=>checked?[...new Set([...value,column])]:value.filter(item=>item!==column));
  }
  private config():ReportConfig{
    return {name:this.name(),description:this.description(),sort:this.reverse()?'reverse':'name',subject:this.subject(),filter:this.model()?.filter ?? {},columns:this.selected()};
  }
  save():void{
    this.run(()=>{
      const config=this.config();
      const id=this.library.saveReport(config,this.savedId() || undefined);
      this.filter.set(config.filter);
      this.notice.set('Report configuration saved.');
      void this.router.navigate(['/workspace/reports',id]);
    });
  }
  duplicate():void{
    this.run(()=>{const id=this.library.saveReport({...this.config(),name:(this.name().slice(0,93)+' (copy)')});void this.router.navigate(['/workspace/reports',id]);});
  }
  output(format:'CSV'|'print'):void{
    this.run(()=>{
      const role=this.library.context()?.profile.role,data=this.data();
      if(!role || !data || !this.visibleCols().length){throw new Error('Choose at least one column before exporting.');}
      const config=this.config();
      const csv=reportCsv(data,config,role);
      this.library.recordReport(this.savedId(),format);
      this.exportAt.set(new Date().toISOString());
      if(format==='CSV'){downloadText(this.document,'nexusui-'+this.subject()+'-'+data.asOf+'.csv',csv,'text/csv;charset=utf-8');}
      else{this.document.defaultView?.setTimeout(()=>this.document.defaultView?.print(),0);}
      this.notice.set(format==='CSV'?'CSV prepared.':'Print requested.');
    });
  }
  remove():void{
    const id=this.savedId(),identity=this.library.context()?.profile.email;
    this.confirm.confirm({title:'Delete saved report?',description:'This removes its configuration from the current demo workspace.',variant:'destructive'})
      .pipe(takeUntilDestroyed(this.destroy)).subscribe(ok=>{
        if(ok && identity===this.library.context()?.profile.email){this.run(()=>{this.library.removeReport(id);void this.router.navigateByUrl('/workspace/reports');});}
      });
  }
  private run(action:()=>void):void{
    this.error.set('');
    try{action();}catch(error){this.error.set(error instanceof Error?error.message:'The operation could not be completed.');}
  }
}

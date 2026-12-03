import { DOCUMENT } from '@angular/common';
import { computed, effect, inject, Injectable, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';

import { canPlanResources } from '../../core/models/people.model';
import { EnterpriseDataService } from '../../core/services/enterprise-data.service';
import { WorkspaceContextService } from '../../core/services/workspace-context.service';
import { currentDashboardData, normalizeScope } from '../dashboard/filters/dashboard-scope';
import { ReportConfig } from './insight-model';
import { emptyLibrary, LibraryData, LibraryEvent, LocalDocument, parseLibrary } from './library-model';

@Injectable()
export class WorkspaceLibrary {
  private readonly document=inject(DOCUMENT);
  private readonly repo=inject(EnterpriseDataService);
  private readonly contexts=inject(WorkspaceContextService);
  readonly context=toSignal(this.contexts.context$);
  private unreadableKey='';
  private readonly state=signal<{key:string;value:LibraryData}>({key:'',value:emptyLibrary()});
  readonly notice=signal('');
  readonly planner=computed(()=>canPlanResources(this.context()?.profile.role));
  readonly data=computed(()=>{
    const current=this.state().key===this.key()?this.state().value:emptyLibrary();
    return this.planner()?current:{...current,reports:[],history:current.history.filter(item=>item.kind!=='report')};
  });
  constructor() {
    effect(()=>{
      const key=this.key();
      if (key!==this.state().key) { this.notice.set(''); this.state.set({key,value:this.read(key)}); }
    },{allowSignalWrites:true});
  }
  private key():string {
    const email=this.context()?.profile.email.trim().toLowerCase();
    return email ? 'nexusui.workspace-library.v1.'+email : '';
  }
  private read(key:string):LibraryData {
    this.unreadableKey='';
    if (!key) { return emptyLibrary(); }
    try {
      const storage=this.document.defaultView?.localStorage;
      if(!storage){throw new Error('Storage unavailable');}
      const raw=storage.getItem(key);
      if (raw===null) { return emptyLibrary(); }
      const value=parseLibrary(JSON.parse(raw));
      if (value) { return value; }
    } catch { /* Keep the original browser record when reads fail. */ }
    this.unreadableKey=key;
    this.notice.set('Saved library records could not be read. Changes are blocked to preserve the stored library.');
    return emptyLibrary();
  }
  private commit(produce:(source:LibraryData)=>LibraryData, kind:LibraryEvent['kind'], label:string, record:string, restricted=true):void {
    const context=this.contexts.current;
    const key=this.key();
    if (!key || !context || key!=='nexusui.workspace-library.v1.'+context.profile.email.trim().toLowerCase() ||
       (restricted && !canPlanResources(context.profile.role))) { throw new Error('Your current role cannot save this change.'); }
    const source=this.state().key===key ? this.state().value : this.read(key);
    if(this.unreadableKey===key){throw new Error('The stored library could not be read and was preserved.');}
    const next=produce(source);
    const event={id:crypto.randomUUID(),kind,label,record,actor:context.profile.name,at:new Date().toISOString()};
    const value={...next,history:[...next.history,event].slice(-150)};
    if (!parseLibrary(value)) { throw new Error('Check the record fields, relationships and library storage limits.'); }
    const storage=this.document.defaultView?.localStorage;
    if (!storage) { throw new Error('Library storage is unavailable.'); }
    storage.setItem(key,JSON.stringify(value));
    this.state.set({key,value});
    this.notice.set('');
  }
  saveFolder(name:string,parent:string,key?:string):string {
    const id=key || crypto.randomUUID();
    this.commit(data=>{
      if (key && !data.folders.some(item=>item.id===key)) { throw new Error('Folder unavailable.'); }
      return {...data,folders:[...data.folders.filter(item=>item.id!==id),{id,name:name.trim(),parent}]};
    },'folder',key?'Folder updated.':'Folder created.',id);
    return id;
  }
  removeFolder(id:string):void {
    this.commit(data=>{
      if (data.folders.some(item=>item.parent===id) || data.documents.some(item=>item.folder===id)) { throw new Error('Move its documents and subfolders first.'); }
      return {...data,folders:data.folders.filter(item=>item.id!==id)};
    },'folder','Folder deleted.',id);
  }
  saveDocument(input:Pick<LocalDocument,'title'|'body'|'folder'|'project'|'tags'>,key?:string):string {
    const id=key || crypto.randomUUID();
    this.commit(data=>{
      const old=data.documents.find(item=>item.id===id);
      if (key && !old) { throw new Error('Document unavailable.'); }
      if (input.project && old?.project!==input.project && !this.repo.current?.projects.some(item=>item.id===input.project && !item.archived)) { throw new Error('Choose an active project.'); }
      const versions=old && (old.body!==input.body || old.title!==input.title.trim()) ?
        [...old.versions,{id:crypto.randomUUID(),title:old.title,body:old.body,savedAt:old.updated,author:old.author}].slice(-5) : old?.versions ?? [];
      const document={...input,title:input.title.trim(),id,author:old?.author ?? this.context()?.profile.name ?? 'Demo user',updated:new Date().toISOString(),versions,archived:old?.archived,favorite:old?.favorite};
      return {...data,documents:[...data.documents.filter(item=>item.id!==id),document]};
    },'document',key?'Document updated.':'Document created.',id);
    return id;
  }
  setDocumentFlag(id:string,flag:'archived'|'favorite',value:boolean):void {
    this.commit(data=>{
      if(!data.documents.some(item=>item.id===id)){throw new Error('Document unavailable.');}
      return {...data,documents:data.documents.map(item=>item.id===id?{...item,[flag]:value}:item)};
    },'document',flag==='archived'?(value?'Document archived.':'Document restored.'):'Document favorite updated.',id,flag==='archived');
  }
  removeDocument(id:string):void {
    if (this.contexts.current?.profile.role!=='administrator') { throw new Error('Only administrators can permanently delete documents.'); }
    this.commit(data=>{
      if(!data.documents.some(item=>item.id===id && item.archived)){throw new Error('Archive a document before permanent deletion.');}
      return {...data,documents:data.documents.filter(item=>item.id!==id)};
    },'document','Document deleted.',id);
  }
  saveReport(config:ReportConfig,key?:string):string {
    const id=key || crypto.randomUUID();
    this.commit(data=>{
      if(key && !data.reports.some(item=>item.id===key)){throw new Error('Saved report unavailable.');}
      const current=this.repo.current;
      if(!current){throw new Error('The current workspace is unavailable.');}
      const filter=normalizeScope(config.filter,currentDashboardData(current));
      return {...data,reports:[...data.reports.filter(item=>item.id!==id),
        {...config,filter,name:config.name.trim(),id,updated:new Date().toISOString()}]};
    },'report',key?'Report configuration updated.':'Report configuration saved.',id);
    return id;
  }
  removeReport(id:string):void {
    this.commit(data=>({...data,reports:data.reports.filter(item=>item.id!==id)}),'report','Report configuration deleted.',id);
  }
  recordReport(id:string,format:'CSV'|'print'):void {
    this.commit(data=>data,'report',format==='CSV'?'CSV generated.':'Print requested.',id);
  }
  support():void { this.commit(data=>data,'support','Local support request simulated.','',false); }
}

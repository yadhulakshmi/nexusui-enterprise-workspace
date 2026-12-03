import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterModule } from '@angular/router';

import { pageWindow } from '../../shared/ui/pages/page-window';
import { EnterpriseDataService } from '../../core/services/enterprise-data.service';
import { WorkspaceControlsState } from '../../core/services/workspace-controls-state.service';
import { WorkspaceLibrary } from './workspace-library.service';

interface Row { id:string; kind:string; label:string; actor:string; at:string; route?:string; project?:string; }
@Component({standalone:true,selector:'nx-workspace-activity',imports:[CommonModule,RouterModule],
 templateUrl:'./activity.component.html',styleUrls:['./workspace-pages.component.scss'],changeDetection:ChangeDetectionStrategy.OnPush})
export class ActivityComponent {
  readonly library=inject(WorkspaceLibrary);
  private readonly controls=inject(WorkspaceControlsState);
  readonly data=toSignal(inject(EnterpriseDataService).data$);
  readonly kind=signal('');
  readonly actor=signal('');
  readonly project=signal(inject(ActivatedRoute).snapshot.queryParamMap.get('project') ?? '');
  readonly from=signal('');
  readonly to=signal('');
  readonly page=signal(0);
  readonly selected=signal('');
  readonly unreadOnly=signal(false);
  private readonly version=signal(0);
  readonly feed=computed<Row[]>(()=>{
    const data=this.data();
    if(!data){return [];}
    const planner=this.library.planner();
    const rows:Row[]=data.activity.filter(item=>planner || item.category!=='financial').map(item=>{
      const isProject=item.entity.type==='project';
      const project=isProject?item.entity.id:data.tasks.find(task=>task.id===item.entity.id)?.projectId;
      return {id:item.id,kind:isProject?'Project':'Task',label:item.description,at:item.timestamp,project,
        actor:item.demoActor ?? data.members.find(member=>member.id===item.actorId)?.name ?? 'Demo activity',
        route:'/workspace/'+(isProject?'projects/':'tasks/')+item.entity.id};
    });
    for(const item of data.peopleActivity ?? []){
      if(planner || item.kind==='member' || item.kind==='department'){
        rows.push({id:item.id,kind:item.kind,label:item.message,actor:item.actor,at:item.timestamp,
          route:item.kind==='timesheet'?'/workspace/timesheets':item.kind==='department'?'/workspace/departments':item.kind==='member'?'/workspace/team':'/workspace/resources'});
      }
    }
    for(const item of this.library.data().history){
      if((item.kind==='report' || item.kind==='support') && !planner){continue;}
      const document=this.library.data().documents.find(row=>row.id===item.record);
      rows.push({id:item.id,kind:item.kind,label:item.label,actor:item.actor,at:item.at,project:document?.project,
        route:item.kind==='report'?'/workspace/reports':document?'/workspace/documents/'+document.id:item.kind==='support'?'/workspace/help':'/workspace/documents'});
    }
    return rows.sort((a,b)=>b.at.localeCompare(a.at) || a.id.localeCompare(b.id));
  });
  readonly kinds=computed(()=>[...new Set(this.feed().map(item=>item.kind))].sort());
  readonly rows=computed(()=>this.feed().filter(item=>(!this.kind() || item.kind===this.kind()) && (!this.project() || item.project===this.project())
    && (!this.actor() || item.actor.toLowerCase().includes(this.actor().trim().toLowerCase())) &&
    (!this.from() || item.at.slice(0,10)>=this.from()) && (!this.to() || item.at.slice(0,10)<=this.to())));
  readonly paging=computed(()=>pageWindow(this.rows().length,20,this.page()));
  readonly notices=computed(()=>{
    this.version();
    const identity=this.library.context()?.profile.email;
    return identity ? this.controls.notifications(identity).filter(item=>!this.unreadOnly() || !item.read) : [];
  });
  read(id?:string):void{
    const identity=this.library.context()?.profile.email;
    if(identity){this.controls.markRead(identity,id);this.version.update(value=>value+1);}
  }
}

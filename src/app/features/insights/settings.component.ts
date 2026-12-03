import { CommonModule, DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, DestroyRef, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';

import { identities, methods } from '../../core/models/workspace-setup.model';
import { EnterpriseDataService } from '../../core/services/enterprise-data.service';
import { ThemePreference, ThemeService } from '../../core/services/theme.service';
import { WorkspaceControlsState } from '../../core/services/workspace-controls-state.service';
import { WorkspaceContextService } from '../../core/services/workspace-context.service';
import { ConfirmationService } from '../../shared/components/confirmation-dialog/confirmation.service';
import { downloadText } from './local-download';

@Component({standalone:true,selector:'nx-workspace-settings',imports:[CommonModule,RouterModule,ReactiveFormsModule],
 templateUrl:'./settings.component.html',styleUrls:['./workspace-pages.component.scss'],changeDetection:ChangeDetectionStrategy.OnPush})
export class SettingsComponent {
  private readonly document=inject(DOCUMENT);
  private readonly builder=inject(NonNullableFormBuilder);
  private readonly contexts=inject(WorkspaceContextService);
  private readonly repo=inject(EnterpriseDataService);
  private readonly controls=inject(WorkspaceControlsState);
  private readonly confirm=inject(ConfirmationService);
  private readonly destroy=inject(DestroyRef);
  readonly theme=inject(ThemeService);
  readonly data=toSignal(this.repo.data$);
  readonly context=toSignal(this.contexts.context$);
  readonly admin=computed(()=>this.context()?.profile.role==='administrator');
  readonly notice=signal('');
  readonly error=signal('');
  readonly desk=signal('');
  readonly categories=signal<readonly string[]>([]);
  readonly methods=methods;
  readonly accents=identities;
  readonly themes:readonly ThemePreference[]=['light','dark','system'];
  readonly form=this.builder.group({name:'',description:'',methodology:'',identity:''});
  private prior='';
  constructor(){
    effect(()=>{
      const ctx=this.context();
      if(!ctx || ctx.profile.email===this.prior){return;}
      this.prior=ctx.profile.email;
      this.form.reset({name:ctx.configuration.workspace.name,description:ctx.configuration.workspace.description,
        methodology:ctx.configuration.methodology,identity:ctx.configuration.workspace.identity});
      this.categories.set(this.controls.enabledCategories(ctx.profile.email));
      try{
        const pref=JSON.parse(this.document.defaultView?.localStorage.getItem('nexusui.task-view.v1.'+ctx.profile.email.toLowerCase()) ?? '{}');
        if(typeof pref.member==='string'){this.desk.set(pref.member);}
      }catch{this.desk.set('');}
    },{allowSignalWrites:true});
  }
  saveWorkspace():void{
    this.run(()=>{
      const entry=this.form.getRawValue();
      this.contexts.updateWorkspace(entry);
      this.notice.set('Workspace settings saved.');
    });
  }
  category(name:string,value:boolean):void{
    this.run(()=>{
      const email=this.context()?.profile.email;
      if(!email){throw new Error('The demo account is unavailable.');}
      const selected=value?[...new Set([...this.categories(),name])]:this.categories().filter(item=>item!==name);
      this.controls.setCategories(email,selected);this.categories.set(selected);
      this.notice.set('Notification preferences saved.');
    });
  }
  clear():void{
    this.run(()=>{
      const identity=this.context()?.profile.email.trim().toLowerCase();
      const storage=this.document.defaultView?.localStorage;
      if(!identity || !storage){throw new Error('Browser storage is unavailable.');}
      storage.removeItem('nexusui.kanban.v1.'+identity);
      storage.removeItem('nexusui.project-view.'+identity);
      this.controls.clearHistory(identity);
      this.notice.set('Recent navigation and board and portfolio preferences cleared.');
    });
  }
  export():void{
    this.run(()=>{
      const data=this.repo.current;
      if(this.contexts.current?.profile.role!=='administrator' || !data){throw new Error('Only administrators can export this summary.');}
      const payload={asOf:data.asOf,projects:data.projects.map(item=>({id:item.id,name:item.name,status:item.status,health:item.health})),
        taskCount:data.tasks.length,memberCount:data.members.length,departmentCount:data.departments.length};
      downloadText(this.document,'nexusui-demo-summary.json',JSON.stringify(payload,null,2),'application/json');
      this.notice.set('Demo summary prepared.');
    });
  }
  reset():void{
    const identity=this.context()?.profile.email;
    this.confirm.confirm({title:'Reset this demo dataset?',description:'This replaces this account’s projects, tasks, people, resource records and timesheets with the original demo seed. Workspace setup, preferences, documents and report configurations are kept.',variant:'destructive'})
      .pipe(takeUntilDestroyed(this.destroy)).subscribe(ok=>{
        if(ok && identity===this.context()?.profile.email){this.run(()=>{this.repo.resetDemo();this.notice.set('The current demo dataset was reset.');});}
      });
  }
  private run(action:()=>void):void{
    this.error.set('');this.notice.set('');
    try{action();}catch(error){this.error.set(error instanceof Error?error.message:'The operation could not be completed.');}
  }
}

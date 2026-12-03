import { CommonModule, DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, DestroyRef, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';

import { EnterpriseDataService } from '../../core/services/enterprise-data.service';
import { pageWindow } from '../../shared/ui/pages/page-window';
import { ConfirmationService } from '../../shared/components/confirmation-dialog/confirmation.service';
import { downloadText } from './local-download';
import { WorkspaceLibrary } from './workspace-library.service';
import { readLocalText } from './local-text';

@Component({standalone:true,selector:'nx-local-documents',imports:[CommonModule,RouterModule,ReactiveFormsModule],
 templateUrl:'./documents.component.html',styleUrls:['./workspace-pages.component.scss'],changeDetection:ChangeDetectionStrategy.OnPush})
export class DocumentsComponent {
  private readonly route=inject(ActivatedRoute);
  private readonly router=inject(Router);
  private readonly document=inject(DOCUMENT);
  private readonly destroy=inject(DestroyRef);
  private readonly confirm=inject(ConfirmationService);
  private readonly builder=inject(NonNullableFormBuilder);
  readonly library=inject(WorkspaceLibrary);
  readonly enterprise=toSignal(inject(EnterpriseDataService).data$);
  readonly params=toSignal(this.route.paramMap);
  readonly queryParams=toSignal(this.route.queryParamMap);
  readonly id=computed(()=>this.params()?.get('documentId') ?? '');
  readonly item=computed(()=>this.library.data().documents.find(item=>item.id===this.id()));
  readonly folder=signal('');
  readonly search=signal('');
  readonly project=signal(this.route.snapshot.queryParamMap.get('project') ?? '');
  readonly archived=signal(false);
  readonly favorites=signal(false);
  readonly table=signal(false);
  readonly editing=signal(false);
  readonly folderForm=signal(false);
  readonly folderId=signal('');
  readonly folderName=signal('');
  readonly folderParent=signal('');
  readonly page=signal(0);
  readonly error=signal('');
  readonly notice=signal('');
  readonly busy=signal(false);
  readonly form=this.builder.group({title:'',body:'',folder:'',project:'',tags:''});
  readonly rows=computed(()=>this.library.data().documents.filter(item=>!!item.archived===this.archived() && (!this.favorites() || item.favorite) && (!this.folder() || item.folder===this.folder()) &&
    (!this.project() || item.project===this.project()) && [item.title,item.tags,item.author].join(' ').toLowerCase().includes(this.search().trim().toLowerCase()))
      .slice().sort((a,b)=>b.updated.localeCompare(a.updated) || a.title.localeCompare(b.title)));
  readonly paging=computed(()=>pageWindow(this.rows().length,12,this.page()));
  private previous='';
  private destroyed=false;
  private importGeneration=0;
  constructor(){
    this.destroy.onDestroy(()=>{this.destroyed=true;});
    effect(()=>{
      const project=this.queryParams()?.get('project') ?? '';
      const scope=JSON.stringify([this.library.context()?.profile.email,this.id(),project]);
      if(scope===this.previous){return;}
      this.previous=scope;
      this.importGeneration++;this.busy.set(false);
      this.editing.set(false);this.folderForm.set(false);this.form.reset();
      this.error.set('');this.notice.set('');this.folder.set('');this.search.set('');this.project.set(project);this.page.set(0);
    },{allowSignalWrites:true});
  }
  folderLabel(id:string):string{return this.library.data().folders.find(item=>item.id===id)?.name ?? 'Library root';}
  readonly linkedProject=computed(()=>this.enterprise()?.projects.find(item=>item.id===this.item()?.project));
  open():void{
    const item=this.item();
    this.form.reset({title:item?.title ?? '',body:item?.body ?? '',folder:item?.folder ?? this.folder(),project:item?.project ?? this.project(),tags:item?.tags ?? ''});
    this.editing.set(true);
  }
  async import(file?:File):Promise<void>{
    if(!file || !this.library.planner() || this.busy()){return;}
    const identity=this.library.context()?.profile.email;
    const id=this.id(), project=this.queryParams()?.get('project');
    const generation=++this.importGeneration;
    const isCurrent=()=>!this.destroyed && generation===this.importGeneration && id===this.id() &&
      project===this.queryParams()?.get('project') && identity===this.library.context()?.profile.email;
    this.busy.set(true);this.error.set('');
    try{
      const body=await readLocalText(file);
      if(!isCurrent()){return;}
      this.open();this.form.patchValue({title:file.name.replace(/\.(txt|csv)$/i,'').slice(0,100),body});
    }catch(error){if(isCurrent()){this.error.set(error instanceof Error?error.message:'The file could not be read.');}}
    finally{if(generation===this.importGeneration && !this.destroyed){this.busy.set(false);}}
  }
  save():void{
    this.run(()=>{
      const id=this.library.saveDocument(this.form.getRawValue(),this.id() || undefined);
      this.editing.set(false);this.notice.set('Document saved.');void this.router.navigate(['/workspace/documents',id]);
    });
  }
  flag(flag:'archived'|'favorite',value:boolean):void{
    this.run(()=>{this.library.setDocumentFlag(this.id(),flag,value);this.notice.set('Document state saved.');});
  }
  download():void{
    const item=this.item();
    if(item && this.library.context()){
      const filename=item.title.replace(/[^a-z0-9-]+/gi,'-').slice(0,60).replace(/^-+|-+$/g,'') || 'nexusui-document';
      downloadText(this.document,filename+'.txt',item.body,'text/plain;charset=utf-8');
    }
  }
  editFolder(id=''):void{
    const item=this.library.data().folders.find(folder=>folder.id===id);
    this.folderId.set(id);this.folderName.set(item?.name ?? '');this.folderParent.set(item?.parent ?? this.folder());this.folderForm.set(true);
  }
  saveFolder():void{
    this.run(()=>{
      const id=this.library.saveFolder(this.folderName(),this.folderParent(),this.folderId() || undefined);
      this.folder.set(id);this.page.set(0);this.folderForm.set(false);
    });
  }
  restore(index:number):void{
    this.run(()=>{
      const item=this.item(),version=item?.versions[index];
      if(item && version){this.library.saveDocument({...item,title:version.title,body:version.body},item.id);this.notice.set('A new version was saved from history.');}
    });
  }
  remove(folder=false):void{
    const id=folder?this.folder():this.id(),identity=this.library.context()?.profile.email;
    if(!id){return;}
    this.confirm.confirm({title:folder?'Delete folder?':'Delete document?',description:'This permanently removes the selected local record.',variant:'destructive'})
      .pipe(takeUntilDestroyed(this.destroy)).subscribe(ok=>{
        if(ok && identity===this.library.context()?.profile.email){this.run(()=>{
          if(folder){this.library.removeFolder(id);this.folder.set('');}
          else{this.library.removeDocument(id);void this.router.navigateByUrl('/workspace/documents');}
        });}
      });
  }
  private run(action:()=>void):void{
    this.error.set('');
    try{action();}catch(error){this.error.set(error instanceof Error?error.message:'The change could not be saved.');}
  }
}

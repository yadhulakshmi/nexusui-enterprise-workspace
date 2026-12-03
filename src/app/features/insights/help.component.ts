import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterModule } from '@angular/router';

import { WorkspaceLibrary } from './workspace-library.service';

import { helpArticles } from './help-content';

@Component({standalone:true,selector:'nx-workspace-help',imports:[CommonModule,RouterModule],
 templateUrl:'./help.component.html',styleUrls:['./workspace-pages.component.scss'],changeDetection:ChangeDetectionStrategy.OnPush})
export class HelpComponent {
  readonly library=inject(WorkspaceLibrary);
  readonly params=toSignal(inject(ActivatedRoute).paramMap);
  readonly slug=computed(()=>this.params()?.get('articleSlug') ?? '');
  readonly query=signal('');
  readonly category=signal('');
  readonly feedback=signal('');
  readonly articles=computed(()=>helpArticles.filter(item=>(!item.planner||this.library.planner())));
  readonly article=computed(()=>this.articles().find(item=>item.id===this.slug()));
  readonly categories=computed(()=>[...new Set(this.articles().map(item=>item.category))]);
  readonly rows=computed(()=>this.articles().filter(item=>(!this.category()||item.category===this.category()) &&
    [item.title,item.category,...item.steps].join(' ').toLowerCase().includes(this.query().trim().toLowerCase())));
  submit(subject:HTMLInputElement,category:HTMLSelectElement,description:HTMLTextAreaElement):void{
    if(subject.value.trim().length<3||!category.value||description.value.trim().length<10){this.feedback.set('Enter a subject, category and at least 10 characters of description.');return;}
    try{this.library.support();this.feedback.set('Local simulation recorded. No external request was sent.');subject.value='';description.value='';}
    catch{this.feedback.set('The browser could not record the simulation.');}
  }
}

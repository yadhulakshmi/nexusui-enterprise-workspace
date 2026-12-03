import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterModule } from '@angular/router';

import { HeadingComponent } from '../../shared/components/heading/heading.component';
import { CarouselsDemoComponent } from './carousels-demo/carousels-demo.component';
import { ExplorerDemoComponent } from './explorer-demo/explorer-demo.component';
import { MotionDemoComponent } from './motion-demo/motion-demo.component';
import { WizardDemoComponent } from './wizard-demo/wizard-demo.component';

@Component({
  selector: 'app-interactions-preview',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './interactions-preview.component.html',
  styleUrls: ['./interactions-preview.component.scss'],
  imports: [RouterModule, HeadingComponent, CarouselsDemoComponent, ExplorerDemoComponent, WizardDemoComponent, MotionDemoComponent]
})
export class InteractionsPreviewComponent {}


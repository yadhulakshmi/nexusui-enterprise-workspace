import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterModule } from '@angular/router';
import { HeadingComponent } from '../../shared/components/heading/heading.component';
import { CardsDemoComponent } from './cards-demo/cards-demo.component';
import { ControlsDemoComponent } from './controls-demo/controls-demo.component';
import { FeedbackDemoComponent } from './feedback-demo/feedback-demo.component';

@Component({
  selector: 'app-component-preview',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './component-preview.component.html',
  styleUrls: ['./component-preview.component.scss'],
  imports: [RouterModule, HeadingComponent, CardsDemoComponent, ControlsDemoComponent, FeedbackDemoComponent]
})
export class ComponentPreviewComponent {}


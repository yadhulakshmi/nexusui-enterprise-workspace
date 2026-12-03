import { ChangeDetectionStrategy, Component } from '@angular/core';

import { LandingHeroComponent } from './hero/landing-hero.component';
import { LandingPlatformComponent } from './platform/landing-platform.component';
import { LandingDemoComponent } from './product-demo/landing-demo.component';
import { LandingSolutionsComponent } from './solutions/landing-solutions.component';
import { LandingResourcesComponent } from './resources/landing-resources.component';
import { EnterpriseNetworkComponent } from './network/enterprise-network.component';

@Component({
  selector: 'app-landing',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './landing.component.html',
  styleUrls: ['./landing.component.scss'],
  imports: [EnterpriseNetworkComponent, LandingHeroComponent, LandingPlatformComponent, LandingDemoComponent, LandingSolutionsComponent, LandingResourcesComponent]
})
export class LandingComponent {
  networkPaused = false;
}

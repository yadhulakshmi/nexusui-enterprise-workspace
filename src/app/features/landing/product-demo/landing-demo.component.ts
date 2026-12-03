import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';

import { ProjectCardComponent, ProjectFavoriteChange, ProjectSummary } from '../../../shared/components/project-card/project-card.component';
import { KpiCardComponent } from '../../../shared/components/kpi-card/kpi-card.component';
import { AvatarComponent, Person } from '../../../shared/ui/avatar/avatar.component';
import { AvatarGroupComponent } from '../../../shared/ui/avatar-group/avatar-group.component';
import { BadgeComponent, TaskPriority } from '../../../shared/ui/badge/badge.component';
import { ButtonComponent } from '../../../shared/ui/button/button.component';
import { ProgressComponent } from '../../../shared/ui/progress/progress.component';
import { TabsComponent } from '../../../shared/ui/tabs/tabs.component';
import { LandingReportComponent } from '../report/landing-report.component';
import { projects, team } from '../landing-data';

interface DemoTask {
  readonly title: string;
  readonly priority: TaskPriority;
  readonly assignee: Person;
  readonly due: string;
  readonly date: string;
}

interface DemoColumn {
  readonly name: string;
  readonly tasks: readonly DemoTask[];
}

@Component({
  selector: 'app-landing-demo',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './landing-demo.component.html',
  styleUrls: ['./landing-demo.component.scss'],
  imports: [CommonModule, ProjectCardComponent, KpiCardComponent, AvatarComponent, AvatarGroupComponent, BadgeComponent, ButtonComponent, ProgressComponent, TabsComponent, LandingReportComponent]
})
export class LandingDemoComponent {
  readonly team = team;
  readonly workload = [72, 48, 83, 31];
  readonly roles = ['Delivery lead', 'Operations', 'Reporting', 'Design'];
  readonly availability = ['Available', 'Away', 'Available', 'Offline'];
  readonly columns: readonly DemoColumn[] = [
    { name: 'Planned', tasks: [{ title: 'Check pilot access', priority: 'high', assignee: team[0], due: 'Feb 9', date: '2027-02-09' }] },
    { name: 'In progress', tasks: [{ title: 'Validate the rollout checklist', priority: 'urgent', assignee: team[1], due: 'Feb 11', date: '2027-02-11' }] },
    { name: 'Ready for review', tasks: [{ title: 'Share the handoff notes', priority: 'medium', assignee: team[2], due: 'Feb 13', date: '2027-02-13' }] }
  ];
  readonly activityTrend = [58, 68, 64, 81, 76, 92];
  projects = projects;
  selected = projects[0];
  selectedTab = 0;
  urgentOnly = false;
  favorite(change: ProjectFavoriteChange): void {
    this.projects = this.projects.map(project => project.id === change.id ? { ...project, favorite: change.favorite } : project);
  }
  select(project: ProjectSummary): void { this.selected = project; }
  visibleTasks(column: DemoColumn): readonly DemoTask[] {
    return this.urgentOnly ? column.tasks.filter(task => task.priority === 'urgent') : column.tasks;
  }
}

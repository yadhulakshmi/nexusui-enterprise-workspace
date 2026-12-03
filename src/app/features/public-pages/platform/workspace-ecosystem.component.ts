import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';

const nodes = [
  { name: 'Projects', x: 20, y: 20, status: 'Illustrative', description: 'Compare ownership, progress, and health in the public portfolio preview. Project editing is planned.' },
  { name: 'Tasks', x: 50, y: 12, status: 'Illustrative', description: 'Try sample priorities and board moves on the Features page. Changes stay in the example.' },
  { name: 'Planning', x: 80, y: 20, status: 'Illustrative', description: 'Follow a fictional release through milestones and calendar checkpoints.' },
  { name: 'People', x: 89, y: 50, status: 'Illustrative', description: 'Compare sample responsibilities, availability, and workload. Team messaging is planned.' },
  { name: 'Resources', x: 80, y: 80, status: 'Illustrative', description: 'The workspace overview compares allocated hours with capacity in a synthetic portfolio.' },
  { name: 'Analytics', x: 50, y: 88, status: 'Implemented', description: 'The signed-in overview displays delivery trends, project health, and workload from shared synthetic data.' },
  { name: 'Documents', x: 20, y: 80, status: 'Planned', description: 'A planned document library would keep briefs and handoff notes close to related projects.' },
  { name: 'Activity', x: 11, y: 50, status: 'Implemented', description: 'The workspace notification center shows local welcome and setup notices, with per-identity read history.' }
] as const;

@Component({
  selector: 'nx-workspace-ecosystem',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './workspace-ecosystem.component.html',
  styleUrls: ['./workspace-ecosystem.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class WorkspaceEcosystemComponent {
  readonly nodes = nodes;
  active: typeof nodes[number] = nodes[0];
}

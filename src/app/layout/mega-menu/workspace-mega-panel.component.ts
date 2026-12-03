import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { RouterModule } from '@angular/router';

import { WorkspaceMenuCategory } from '../../core/models/workspace-navigation.model';

const iconPaths: Readonly<Record<string, string>> = {
  grid: 'M3 3h6v6H3zm12 0h6v6h-6zm0 12h6v6h-6zM3 15h6v6H3z',
  check: 'm4 12 5 5L20 6',
  activity: 'M3 12h4l3-6 4 12 3-6h4',
  folder: 'M3 6h7l2 2h9v11H3z',
  board: 'M3 4h18v16H3zM9 4v16m6-16v16',
  timeline: 'M3 6h8m-5 6h12m-7 6h10',
  calendar: 'M4 5h16v15H4zM4 9h16M8 3v4m8-4v4',
  people: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8v-2a7 7 0 0 1 14 0v2',
  capacity: 'M4 19V9m8 10V5m8 14v-6',
  clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 4v5l4 2',
  chart: 'm4 17 5-5 4 2 7-8',
  report: 'M5 3h14v18H5zm4 6h6m-6 4h6m-6 4h4',
  file: 'M5 3h9l5 5v13H5zm9 0v5h5',
  help: 'M8 8a4 4 0 0 1 8 0c0 3-4 3-4 6m0 4v1',
  settings: 'M4 6h16M4 12h16M4 18h16M8 4v4m8 2v4m-6 2v4'
};

@Component({
  selector: 'app-workspace-mega-panel',
  standalone: true,
  imports: [CommonModule, RouterModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './workspace-mega-panel.component.html',
  styleUrls: ['./workspace-mega-panel.component.scss']
})
export class WorkspaceMegaPanelComponent {
  @Input({ required: true }) category!: WorkspaceMenuCategory;
  @Input() open = false;
  @Output() readonly navigated = new EventEmitter<void>();
  readonly icons = iconPaths;
  readonly currentMatch = { paths: 'exact', queryParams: 'ignored', matrixParams: 'ignored', fragment: 'ignored' } as const;

  closeNested(event: Event, details: HTMLDetailsElement): void {
    if (!details.open) { return; }
    event.preventDefault();
    event.stopPropagation();
    details.open = false;
    const summary = details.querySelector('summary');
    if (summary?.isConnected && summary.getClientRects().length > 0) {
      summary.focus();
    }
  }
}

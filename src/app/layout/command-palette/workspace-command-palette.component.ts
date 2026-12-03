import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, ElementRef, EventEmitter, Input, OnChanges, Output, QueryList, ViewChild, ViewChildren } from '@angular/core';

import { commandGroups, matchesWorkspaceCommand, WorkspaceCommand, WorkspaceHistory } from '../../core/models/workspace-controls.model';
import { ButtonComponent } from '../../shared/ui/button/button.component';

@Component({
  selector: 'app-workspace-command-palette',
  standalone: true,
  imports: [CommonModule, ButtonComponent],
  styleUrls: ['./workspace-command-palette.component.scss'],
  templateUrl: './workspace-command-palette.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class WorkspaceCommandPaletteComponent implements OnChanges {
  @Input({ required: true }) commands: readonly WorkspaceCommand[] = [];
  @Input({ required: true }) history!: WorkspaceHistory;
  @Input() configuration = '';
  @Output() readonly chosen = new EventEmitter<{ command: WorkspaceCommand; searched: boolean }>();
  @Output() readonly clearHistory = new EventEmitter<void>();
  @ViewChild('search') private search?: ElementRef<HTMLInputElement>;
  @ViewChildren('result') private results?: QueryList<ElementRef<HTMLButtonElement>>;
  groups: { name: string; results: readonly WorkspaceCommand[] }[] = [];
  recentCommands: readonly WorkspaceCommand[] = [];
  recentTerms: readonly WorkspaceCommand[] = [];
  recentDestinations: readonly WorkspaceCommand[] = [];
  query = '';

  ngOnChanges(): void {
    this.recentCommands = this.resolve(this.history.commands);
    this.recentTerms = this.resolve(this.history.terms);
    this.recentDestinations = this.resolve(this.history.destinations);
    this.filter(this.query);
  }

  filter(value: string): void {
    this.query = value;
    this.groups = commandGroups.map(name => ({
      name,
      results: this.commands.filter(command => command.group === name &&
        (value.trim() ? matchesWorkspaceCommand(command, value, this.configuration) : !!command.action && !command.searchOnly))
    })).filter(group => group.results.length);
  }

  clear(): void {
    this.filter('');
    this.search?.nativeElement.focus();
  }

  choose(command: WorkspaceCommand): void {
    if (command.action) {
      this.chosen.emit({ command, searched: !!this.query.trim() });
    }
  }

  keys(event: KeyboardEvent): void {
    const input = this.search?.nativeElement;
    const buttons = this.results?.map(result => result.nativeElement) ?? [];
    if (!input || !buttons.length || event.isComposing || event.altKey || event.ctrlKey || event.metaKey) { return; }
    if (event.target === input && event.key === 'Enter') {
      event.preventDefault();
      buttons[0].click();
      return;
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') { return; }
    const controls = [input, ...buttons];
    const index = controls.indexOf(event.target as HTMLInputElement | HTMLButtonElement);
    if (index < 0) { return; }
    event.preventDefault();
    const offset = event.key === 'ArrowDown' ? 1 : controls.length - 1;
    controls[(index + offset) % controls.length].focus();
  }

  private resolve(ids: readonly string[]): WorkspaceCommand[] {
    return ids.flatMap(id => this.commands.filter(command => command.id === id && !!command.action));
  }
}

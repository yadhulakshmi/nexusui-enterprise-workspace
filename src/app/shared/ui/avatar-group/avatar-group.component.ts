import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AvatarComponent, Person } from '../avatar/avatar.component';
import { UiSize } from '../ui-values';

@Component({
  selector: 'nx-avatar-group',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './avatar-group.component.html',
  styleUrls: ['./avatar-group.component.scss'],
  imports: [CommonModule, AvatarComponent]
})
export class AvatarGroupComponent {
  @Input({ required: true }) people: readonly Person[] = [];
  @Input() maxVisible = 4;
  @Input() size: UiSize = 'sm';

  get visibleCount(): number {
    return Number.isFinite(this.maxVisible) ? Math.max(0, Math.floor(this.maxVisible)) : 4;
  }

  get description(): string {
    return this.people.map(person => {
      const name = person.name.trim() || 'Unknown participant';
      return person.presence ? name + ' (' + person.presence + ')' : name;
    }).join(', ');
  }
}


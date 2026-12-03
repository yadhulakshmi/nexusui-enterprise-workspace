import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { UiSize } from '../ui-values';

export interface Person {
  readonly name: string;
  readonly image?: string;
  readonly presence?: 'online' | 'away' | 'offline';
}

@Component({
  selector: 'nx-avatar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './avatar.component.html',
  styleUrls: ['./avatar.component.scss'],
  imports: [CommonModule]
})
export class AvatarComponent {
  @Input({ required: true }) person!: Person;
  @Input() size: UiSize = 'md';
  @Input() decorative = false;
  failedImage?: string;

  get initials(): string {
    const parts = this.person.name.trim().split(/\s+/).filter(Boolean);
    return parts.length ? [parts[0], ...(parts.length > 1 ? [parts[parts.length - 1]] : [])]
      .map(part => Array.from(part)[0]).join('').toUpperCase() : '?';
  }

  get color(): string {
    const index = Array.from(this.person.name).reduce((sum, char) => sum + char.codePointAt(0)!, 0) % 3;
    return ['info', 'success', 'warning'][index];
  }

  get accessibleName(): string {
    const name = this.person.name.trim() || 'Unknown participant';
    return this.person.presence ? name + ', ' + this.person.presence : name;
  }
}


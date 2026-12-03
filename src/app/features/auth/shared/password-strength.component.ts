import { NgFor } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

import { ProgressComponent } from '../../../shared/ui/progress/progress.component';
import { passwordRules, passwordStrength } from './password-validation';

@Component({
  selector: 'app-password-strength',
  standalone: true,
  imports: [NgFor, ProgressComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './password-strength.component.html',
  styleUrls: ['./password-strength.component.scss']
})
export class PasswordStrengthComponent {
  @Input() password = '';
  readonly rules = passwordRules;

  get score(): number { return passwordStrength(this.password); }
  get label(): string {
    if (!this.password) { return 'Not entered'; }
    if (this.score === this.rules.length) { return 'Meets all demo requirements'; }
    return this.score >= 3 ? 'Partially meets requirements' : 'Needs work';
  }
}

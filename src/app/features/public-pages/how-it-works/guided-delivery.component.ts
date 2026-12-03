import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, ElementRef, ViewChild } from '@angular/core';

interface DeliveryPrompt {
  readonly title: string;
  readonly label: string;
  readonly options: readonly string[];
}

const prompts: readonly DeliveryPrompt[] = [
  { title: 'Choose a methodology', label: 'Methodology', options: ['Agile', 'Hybrid', 'Waterfall'] },
  { title: 'Select a fictional project', label: 'Project', options: ['Customer portal pilot', 'Support workflow update'] },
  { title: 'Prioritize the readiness task', label: 'Priority', options: ['Normal', 'High', 'Urgent'] },
  { title: 'Assign a sample owner', label: 'Owner', options: ['Noor Bell', 'Maya Chen', 'Ravi Silveira'] },
  { title: 'Move the readiness task', label: 'Task stage', options: ['In progress', 'In review', 'Completed'] },
  { title: 'Review the milestone', label: 'Checkpoint decision', options: ['Ready for delivery', 'Needs another review'] }
];

@Component({
  selector: 'nx-guided-delivery',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './guided-delivery.component.html',
  styleUrls: ['./guided-delivery.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class GuidedDeliveryComponent {
  @ViewChild('stepTitle') private stepTitle?: ElementRef<HTMLElement>;
  @ViewChild('choice') private choice?: ElementRef<HTMLSelectElement>;
  readonly prompts = prompts;
  answers = prompts.map(() => '');
  step = 0;
  error = '';

  get prompt(): DeliveryPrompt | undefined { return this.prompts[this.step]; }

  choose(value: string): void {
    this.answers[this.step] = value;
    this.error = '';
  }

  next(event: Event): void {
    event.preventDefault();
    if (!this.prompt) { return; }
    if (!this.prompt.options.some(option => option === this.answers[this.step])) {
      this.error = 'Choose an option before continuing.';
      this.choice?.nativeElement.focus({ preventScroll: true });
      return;
    }
    this.changeStep(this.step + 1);
  }

  previous(): void {
    if (this.step > 0) { this.changeStep(this.step - 1); }
  }

  reset(): void {
    this.answers = this.prompts.map(() => '');
    this.changeStep(0);
  }

  private changeStep(value: number): void {
    this.step = value;
    this.error = '';
    this.stepTitle?.nativeElement.focus({ preventScroll: true });
  }
}

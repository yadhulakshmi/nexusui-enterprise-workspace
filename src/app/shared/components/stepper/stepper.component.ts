import { ChangeDetectionStrategy, Component, EventEmitter, inject, Input, Output, TemplateRef, ViewChild } from '@angular/core';
import { BreakpointObserver } from '@angular/cdk/layout';
import { StepperSelectionEvent } from '@angular/cdk/stepper';
import { CommonModule } from '@angular/common';
import { AbstractControl, FormControlStatus } from '@angular/forms';
import { MatStepper, MatStepperModule } from '@angular/material/stepper';
import { map } from 'rxjs';

import { ButtonComponent } from '../../ui/button/button.component';
import { MotionPreference } from '../../ui/motion-preference';

export interface WorkflowStep {
  readonly id: string;
  readonly label: string;
  readonly template: TemplateRef<unknown>;
  readonly control?: AbstractControl;
  readonly optional?: boolean;
  readonly completed?: boolean;
}

@Component({
  selector: 'nx-stepper',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './stepper.component.html',
  styleUrls: ['./stepper.component.scss'],
  imports: [CommonModule, MatStepperModule, ButtonComponent]
})
export class StepperComponent {
  @Input({ required: true }) label!: string;
  @Input({ required: true }) steps: readonly WorkflowStep[] = [];
  @Input() linear = true;
  @Input() initialIndex = 0;
  @Input() showNavigation = true;
  @Input() orientation: 'horizontal' | 'vertical' | 'responsive' = 'responsive';
  @Output() readonly selectionChange = new EventEmitter<StepperSelectionEvent>();
  @ViewChild(MatStepper) private workflow!: MatStepper;

  moveTo(index: number): void {
    this.workflow.selectedIndex = index;
  }

  readonly reduced = inject(MotionPreference).changes;
  readonly horizontal = inject(BreakpointObserver).observe('(min-width: 48rem)').pipe(map(state => state.matches));
  readonly trackStep = (_: number, step: WorkflowStep): string => step.id;

  nextDisabled(step: WorkflowStep, latestStatus: FormControlStatus | null): boolean {
    const status = latestStatus ?? step.control?.status;
    return this.linear && !step.optional && (status === 'INVALID' || status === 'PENDING');
  }
}


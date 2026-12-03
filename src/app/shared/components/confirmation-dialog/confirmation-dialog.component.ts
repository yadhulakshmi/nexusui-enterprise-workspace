import { ChangeDetectionStrategy, Component, Inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { ButtonComponent } from '../../ui/button/button.component';

export interface ConfirmationOptions {
  readonly title: string;
  readonly description: string;
  readonly confirmLabel?: string;
  readonly cancelLabel?: string;
  readonly variant?: 'standard' | 'destructive';
}

@Component({
  selector: 'nx-confirmation-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './confirmation-dialog.component.html',
  styleUrls: ['./confirmation-dialog.component.scss'],
  imports: [MatDialogModule, ButtonComponent]
})
export class ConfirmationDialogComponent {
  readonly descriptionId = this.dialogRef.id + '-description';

  constructor(
    @Inject(MAT_DIALOG_DATA) readonly options: ConfirmationOptions,
    private readonly dialogRef: MatDialogRef<ConfirmationDialogComponent, boolean>
  ) {}
}


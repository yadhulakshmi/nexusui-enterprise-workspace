import { importProvidersFrom } from '@angular/core';
import { MatDialogModule } from '@angular/material/dialog';
import { MatSnackBarModule } from '@angular/material/snack-bar';
import { Routes } from '@angular/router';

import { NotificationService } from '../../core/services/notification.service';
import { ConfirmationService } from '../../shared/components/confirmation-dialog/confirmation.service';
import { ComponentPreviewComponent } from './component-preview.component';

export const componentPreviewRoutes: Routes = [
  {
    path: '',
    title: 'UI Components | NexusUI',
    component: ComponentPreviewComponent,
    providers: [
      importProvidersFrom(MatDialogModule, MatSnackBarModule),
      NotificationService,
      ConfirmationService
    ]
  }
];

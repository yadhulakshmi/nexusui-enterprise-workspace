import { Injectable } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { map, Observable } from 'rxjs';

import { ConfirmationDialogComponent, ConfirmationOptions } from './confirmation-dialog.component';

let nextDialogId = 0;

@Injectable()
export class ConfirmationService {
  constructor(private readonly dialog: MatDialog) {}

  confirm(options: ConfirmationOptions): Observable<boolean> {
    const id = 'nx-confirmation-' + nextDialogId++;
    return this.dialog.open<ConfirmationDialogComponent, ConfirmationOptions, boolean>(ConfirmationDialogComponent, {
      id,
      data: options,
      autoFocus: 'button[data-cancel]',
      ariaDescribedBy: id + '-description',
      restoreFocus: true,
      width: '32rem',
      maxWidth: 'calc(100vw - 2rem)'
    }).afterClosed().pipe(map(result => result === true));
  }
}

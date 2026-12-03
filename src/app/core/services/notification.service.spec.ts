import { MatSnackBar, MatSnackBarDismiss, MatSnackBarRef, SimpleSnackBar } from '@angular/material/snack-bar';
import { Subject } from 'rxjs';

import { NotificationService } from './notification.service';

describe('NotificationService', () => {
  it('announces errors once, keeps action notifications open, and supports dismissal', () => {
    const dismissed = new Subject<MatSnackBarDismiss>();
    const ref = jasmine.createSpyObj<MatSnackBarRef<SimpleSnackBar>>('snack ref', ['afterDismissed', 'dismiss']);
    ref.afterDismissed.and.returnValue(dismissed.asObservable());
    const snackBar = jasmine.createSpyObj<MatSnackBar>('snack', ['open']);
    snackBar.open.and.returnValue(ref);
    const service = new NotificationService(snackBar);

    expect(service.show('Report failed', { tone: 'error', action: 'Dismiss' })).toBe(ref);
    expect(service.show('Report failed', { tone: 'error', action: 'Dismiss' })).toBe(ref);
    expect(snackBar.open).toHaveBeenCalledOnceWith('Report failed', 'Dismiss', jasmine.objectContaining({
      duration: 0, politeness: 'assertive', panelClass: ['nx-notification', 'nx-notification--error']
    }));

    service.dismiss();
    expect(ref.dismiss).toHaveBeenCalledTimes(1);
    dismissed.next({ dismissedByAction: false });
    service.show('Saved', { tone: 'success', duration: 1500 });
    expect(snackBar.open).toHaveBeenCalledWith('Saved', '', jasmine.objectContaining({
      duration: 1500, politeness: 'polite'
    }));
    dismissed.next({ dismissedByAction: false });
    service.show('Saved', { tone: 'success', duration: 1500 });
    expect(snackBar.open).toHaveBeenCalledTimes(3);
  });
});

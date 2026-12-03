import { Injectable } from '@angular/core';
import { MatSnackBar, MatSnackBarRef, SimpleSnackBar } from '@angular/material/snack-bar';

export type NotificationTone = 'success' | 'error' | 'warning' | 'info';

export interface NotificationOptions {
  readonly tone?: NotificationTone;
  readonly action?: string;
  /** Milliseconds. Zero keeps the notification open. */
  readonly duration?: number;
}

@Injectable()
export class NotificationService {
  private active?: { key: string; ref: MatSnackBarRef<SimpleSnackBar> };

  constructor(private readonly snackBar: MatSnackBar) {}

  show(message: string, options: NotificationOptions = {}): MatSnackBarRef<SimpleSnackBar> {
    const { tone = 'info', action = '', duration = action ? 0 : 4500 } = options;
    const key = JSON.stringify([message, tone, action, duration]);
    if (this.active?.key === key) {
      return this.active.ref;
    }

    const ref = this.snackBar.open(message, action, {
      duration: Number.isFinite(duration) ? Math.max(0, duration) : 4500,
      politeness: tone === 'error' ? 'assertive' : 'polite',
      panelClass: ['nx-notification', 'nx-notification--' + tone]
    });
    this.active = { key, ref };
    ref.afterDismissed().subscribe(() => {
      if (this.active?.ref === ref) {
        this.active = undefined;
      }
    });
    return ref;
  }

  dismiss(): void {
    const active = this.active;
    this.active = undefined;
    active?.ref.dismiss();
  }
}

import { importProvidersFrom } from '@angular/core';
import { MatSnackBarModule } from '@angular/material/snack-bar';
import { Routes } from '@angular/router';

import { requireDemoGuest, requireDemoSession } from '../../core/guards/demo-auth.guard';
import { NotificationService } from '../../core/services/notification.service';
import { AuthFormComponent } from './shared/auth-form.component';
import { AuthLayoutComponent } from './shared/auth-layout.component';
import { AuthWelcomeComponent } from './welcome/auth-welcome.component';

export const authRoutes: Routes = [{
  path: '',
  component: AuthLayoutComponent,
  providers: [importProvidersFrom(MatSnackBarModule), NotificationService],
  children: [
    { path: '', pathMatch: 'full', redirectTo: 'login' },
    { path: 'login', title: 'Sign in | NexusUI', component: AuthFormComponent, canActivate: [requireDemoGuest], data: { mode: 'login' } },
    { path: 'register', title: 'Create a demo profile | NexusUI', component: AuthFormComponent, canActivate: [requireDemoGuest], data: { mode: 'register' } },
    { path: 'forgot-password', title: 'Password recovery | NexusUI', component: AuthFormComponent, canActivate: [requireDemoGuest], data: { mode: 'forgot' } },
    { path: 'reset-password', title: 'Reset password | NexusUI', component: AuthFormComponent, canActivate: [requireDemoGuest], data: { mode: 'reset' } },
    { path: 'welcome', title: 'Demo session | NexusUI', component: AuthWelcomeComponent, canActivate: [requireDemoSession], data: { mode: 'welcome' } }
  ]
}];

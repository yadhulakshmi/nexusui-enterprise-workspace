import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';

@Component({
  selector: 'app-brand-preview',
  standalone: true,
  imports: [CommonModule, MatButtonModule, MatFormFieldModule, MatSelectModule],
  templateUrl: './brand-preview.component.html',
  styleUrls: ['./brand-preview.component.scss']
})
export class BrandPreviewComponent {
  readonly swatches = [
    { name: 'Primary', hex: '#4F46E5' },
    { name: 'Secondary', hex: '#7C3AED' },
    { name: 'Accent', hex: '#06B6D4' },
    { name: 'Success', hex: '#10B981' },
    { name: 'Warning', hex: '#F59E0B' },
    { name: 'Danger', hex: '#EF4444' }
  ];

  readonly spacings = [2, 3, 4, 6, 8];

  density: 'comfortable' | 'compact' = 'comfortable';
}

import { ChangeDetectionStrategy, Component, ElementRef, inject, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { CommonModule, DOCUMENT, ViewportScroller } from '@angular/common';
import { RouterModule } from '@angular/router';

import { ThemeSwitcherComponent } from '../../shared/ui/theme-switcher/theme-switcher.component';

@Component({
  selector: 'app-preview-shell',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './preview-shell.component.html',
  styleUrls: ['./preview-shell.component.scss'],
  imports: [CommonModule, RouterModule, ThemeSwitcherComponent]
})
export class PreviewShellComponent implements OnInit, OnDestroy {
  @ViewChild('header', { static: true }) private header!: ElementRef<HTMLElement>;
  private readonly scroller = inject(ViewportScroller);
  private readonly browser = inject(DOCUMENT).defaultView;
  readonly links = [
    { path: '/dev/foundations', label: 'Foundations' },
    { path: '/dev/components', label: 'Components' },
    { path: '/dev/interactions', label: 'Interactions' }
  ];
  readonly match = { paths: 'exact', queryParams: 'ignored', matrixParams: 'ignored', fragment: 'ignored' } as const;

  ngOnInit(): void {
    this.scroller.setOffset(() => {
      const header = this.header.nativeElement;
      const sticky = this.browser?.getComputedStyle(header).position === 'sticky';
      return [0, sticky ? header.offsetHeight + 8 : 0];
    });
  }

  ngOnDestroy(): void {
    this.scroller.setOffset([0, 0]);
  }
}


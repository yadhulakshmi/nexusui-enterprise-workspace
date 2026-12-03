import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, DestroyRef, ElementRef, EventEmitter, inject, Input, OnChanges, Output, SimpleChanges, ViewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { EnterpriseData } from '../../../core/models/enterprise-data.model';
import { ConfirmationService } from '../../../shared/components/confirmation-dialog/confirmation.service';
import { DashboardFilter } from '../dashboard-metrics';
import { lastDays, normalizeScope, quickViews, ScopeKey, scopeKeys, scopeLabels, scopeOptions, validateDates } from './dashboard-scope';
import { DashboardViewsService } from './dashboard-views.service';
import { SavedDashboardView, validViewName, viewLimit } from './dashboard-saved-views';

@Component({
  selector: 'nx-dashboard-filter-panel', standalone: true, imports: [CommonModule], changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dashboard-filter-panel.component.html', styleUrls: ['./dashboard-filter-panel.component.scss']
})
export class DashboardFilterPanelComponent implements OnChanges {
  @Input({ required: true }) data!: EnterpriseData;
  @Input({ required: true }) scope!: DashboardFilter;
  @Input({ required: true }) identity!: string;
  @Input({ required: true }) role!: string;
  @ViewChild('viewSelect') private viewSelect?: ElementRef<HTMLSelectElement>;
  @Output() readonly scopeChange = new EventEmitter<DashboardFilter>();
  private readonly storage = inject(DashboardViewsService);
  private readonly confirmation = inject(ConfirmationService);
  private readonly destroy = inject(DestroyRef);
  private readonly changes = inject(ChangeDetectorRef);
  readonly keys = scopeKeys;
  readonly labels = scopeLabels;
  readonly quick = quickViews;
  readonly limit = viewLimit;
  options!: ReturnType<typeof scopeOptions>;
  chips: { key: ScopeKey | 'dates'; label: string }[] = [];
  views: readonly SavedDashboardView[] = [];
  selected = '';
  name = '';
  dateMode = '';
  start = '';
  end = '';
  dateError = '';
  viewError = '';
  notice = '';
  confirming = false;

  ngOnChanges(changes: SimpleChanges): void {
    this.options = scopeOptions(this.data, this.scope);
    this.chips = scopeKeys.flatMap(key => {
      const option = this.options[key].find(item => item.id === this.scope[key]);
      return option ? [{ key, label: scopeLabels[key] + ': ' + option.label }] : [];
    });
    if (this.scope.dates) { this.chips.push({ key: 'dates', label: this.scope.dates.start + ' – ' + this.scope.dates.end + ' UTC' }); }
    const previous = changes['scope']?.previousValue as DashboardFilter | undefined;
    const datesChanged = previous?.dates?.start !== this.scope.dates?.start || previous?.dates?.end !== this.scope.dates?.end;
    if (datesChanged || changes['identity'] || changes['data']) {
      this.start = this.scope.dates?.start ?? '';
      this.end = this.scope.dates?.end ?? '';
      const automatic = [7, 30, 90].find(days => this.start === lastDays(this.data.asOf, days).start && this.end === this.data.asOf);
      this.dateMode = this.scope.dates ? automatic?.toString() ?? 'custom' : '';
      this.dateError = '';
    }
    if (changes['identity'] || changes['data'] || changes['role']) {
      this.views = this.storage.read(this.identity, this.data);
      this.selected = '';
      this.name = '';
      this.viewError = '';
      this.notice = '';
    }
  }

  set(key: ScopeKey, value: string): void {
    this.apply({ ...this.scope, [key]: value || undefined });
  }

  remove(key: ScopeKey | 'dates'): void {
    const { [key]: _removed, ...scope } = this.scope;
    this.apply(scope);
  }

  reset(): void {
    this.dateMode = '';
    this.start = '';
    this.end = '';
    this.dateError = '';
    this.apply({});
  }

  selectDates(mode: string): void {
    this.dateMode = mode;
    this.dateError = '';
    if (mode === 'custom') { return; }
    this.apply({ ...this.scope, dates: mode ? lastDays(this.data.asOf, Number(mode)) : undefined });
  }

  applyCustom(): void {
    const dates = { start: this.start, end: this.end };
    if (!validateDates(dates, this.data.asOf)) {
      this.dateError = 'Choose valid dates from 1900 through the snapshot date. Start must be on or before end.';
      return;
    }
    this.apply({ ...this.scope, dates });
  }

  applyQuick(index: string): void {
    if (index !== '') { this.apply(this.quick[Number(index)]?.scope ?? {}); }
  }

  selectView(name: string): void {
    this.selected = name;
    this.name = name;
    this.viewError = '';
  }

  save(): void {
    if (this.views.length >= viewLimit) { this.viewError = 'Delete a saved view before creating another.'; return; }
    if (!this.checkName()) { return; }
    const name = this.name.trim();
    this.commit([...this.views, { name, scope: this.scope }], 'View saved.');
    this.selectView(name);
  }

  applyView(): void {
    const view = this.views.find(item => item.name === this.selected);
    if (view) { this.apply(view.scope); }
  }

  rename(): void {
    if (!this.selected || !this.checkName(this.selected)) { return; }
    const previous = this.selected;
    const name = this.name.trim();
    this.commit(this.views.map(view => view.name === previous ? { ...view, name } : view), 'View renamed.');
    this.selectView(name);
  }

  update(): void {
    if (!this.selected) { return; }
    this.commit(this.views.map(view => view.name === this.selected ? { ...view, scope: this.scope } : view), 'View updated with current filters.');
  }

  delete(): void {
    if (!this.selected || this.confirming) { return; }
    const { selected, identity } = this;
    this.confirming = true;
    this.confirmation.confirm({ title: 'Delete saved dashboard view?', description: 'This removes the saved filter configuration.',
      confirmLabel: 'Delete view', variant: 'destructive' }).pipe(takeUntilDestroyed(this.destroy)).subscribe(confirmed => {
      this.confirming = false;
      if (confirmed && this.identity === identity) {
        this.commit(this.views.filter(view => view.name !== selected), 'View deleted.');
        this.selectView('');
        this.viewSelect?.nativeElement.focus();
      }
      this.changes.markForCheck();
    });
  }

  private apply(input: DashboardFilter): void {
    const scope = normalizeScope(input, this.data);
    const removed = scopeKeys.filter(key => input[key] && !scope[key]);
    this.notice = removed.length ? 'Cleared incompatible filters: ' + removed.map(key => scopeLabels[key]).join(', ') + '.' : '';
    this.scopeChange.emit(scope);
  }

  private checkName(current?: string): boolean {
    const valid = validViewName(this.name, this.views, current);
    this.viewError = valid ? '' : 'Enter a unique view name of 1 to 40 characters.';
    return valid;
  }

  private commit(views: readonly SavedDashboardView[], message: string): void {
    this.views = views;
    this.viewError = '';
    this.notice = this.storage.write(this.identity, views) ? message : message + ' Browser storage is unavailable. This change lasts for the current app session.';
  }
}

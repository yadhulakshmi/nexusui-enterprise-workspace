import { ChangeDetectionStrategy, Component, ElementRef, Input, ViewChild } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { ReactiveFormsModule, FormControl } from '@angular/forms';
import { map, merge, Observable, startWith } from 'rxjs';
import { ButtonComponent } from '../button/button.component';
import { FieldComponent } from '../field/field.component';

@Component({
  selector: 'nx-search-field',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './search-field.component.html',
  styleUrls: ['./search-field.component.scss'],
  imports: [AsyncPipe, ReactiveFormsModule, ButtonComponent, FieldComponent]
})
export class SearchFieldComponent {
  @Input({ required: true }) controlId!: string;
  @Input() label = 'Search';
  @Input() helper = '';
  @Input() error = '';

  @ViewChild('search') search!: ElementRef<HTMLInputElement>;

  private formControl!: FormControl<string>;
  clearDisabled$!: Observable<boolean>;

  @Input({ required: true })
  set control(control: FormControl<string>) {
    this.formControl = control;
    this.clearDisabled$ = merge(control.valueChanges, control.statusChanges).pipe(
      startWith(null),
      map(() => control.disabled || !control.value)
    );
  }

  get control(): FormControl<string> {
    return this.formControl;
  }

  clear(): void {
    if (this.control.disabled || !this.control.value) {
      return;
    }
    this.control.markAsDirty();
    this.control.setValue('');
    this.search.nativeElement.focus();
  }
}


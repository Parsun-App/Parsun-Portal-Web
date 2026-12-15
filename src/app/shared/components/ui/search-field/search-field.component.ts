import { ChangeDetectionStrategy, Component, input, linkedSignal, output } from '@angular/core';

@Component({
  selector: 'app-search-field',
  standalone: true,
  templateUrl: './search-field.component.html',
  styleUrls: ['./search-field.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class SearchFieldComponent {
  readonly value = input('');
  readonly placeholder = input('Buscar...');
  readonly disabled = input(false);
  readonly search = output<string>();

  readonly draft = linkedSignal(() => this.value());

  submit(): void {
    this.search.emit(this.draft().trim());
  }

  clear(): void {
    this.draft.set('');
    this.search.emit('');
  }
}

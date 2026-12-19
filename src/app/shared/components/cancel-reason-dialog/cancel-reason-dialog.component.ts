import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  model,
  output,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { TextareaModule } from 'primeng/textarea';

@Component({
  selector: 'app-cancel-reason-dialog',
  standalone: true,
  imports: [ButtonModule, DialogModule, FormsModule, TextareaModule],
  templateUrl: './cancel-reason-dialog.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CancelReasonDialogComponent {
  readonly visible = model(false);
  readonly title = input('Cancelar registro');
  readonly message = input('Indica el motivo de la cancelación.');
  readonly reason = signal('');
  readonly trimmedReason = computed(() => this.reason().trim());
  readonly valid = computed(() => this.trimmedReason().length > 0);
  readonly confirmed = output<string>();

  submit(): void {
    if (!this.valid()) return;
    this.confirmed.emit(this.trimmedReason());
    this.visible.set(false);
  }
}

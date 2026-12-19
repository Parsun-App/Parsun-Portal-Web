import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { PopoverModule } from 'primeng/popover';
import { TooltipModule } from 'primeng/tooltip';

export interface ListAction {
  label: string;
  icon: string;
  command: () => void;
  danger?: boolean;
  disabled?: boolean;
}

@Component({
  selector: 'app-list-action-buttons',
  standalone: true,
  imports: [ButtonModule, PopoverModule, TooltipModule],
  templateUrl: './list-action-buttons.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex w-full justify-center' },
})
export class ListActionButtonsComponent {
  readonly actions = input.required<readonly ListAction[]>();
  readonly ariaLabel = input('Abrir acciones del registro');
  readonly inline = input(false);
  readonly popoverOpen = signal(false);

  readonly orderedActions = computed(() => {
    const priority = (label: string): number => {
      if (label === 'Ver detalle') return 0;
      if (label.startsWith('Ver reporte')) return 1;
      if (label === 'Editar') return 2;
      if (label === 'Eliminar' || label === 'Cancelar') return 4;
      return 3;
    };

    return this.actions()
      .map((action, index) => ({ action, index }))
      .sort(
        (left, right) =>
          priority(left.action.label) - priority(right.action.label) || left.index - right.index,
      )
      .map(({ action }) => action);
  });
}

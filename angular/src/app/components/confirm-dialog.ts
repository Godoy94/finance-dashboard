import { Component, DestroyRef, ElementRef, afterNextRender, inject, input, output, viewChild } from '@angular/core';

@Component({
  selector: 'app-confirm-dialog',
  template: `
    <dialog #dialog class="sheet" aria-labelledby="confirm-title" (close)="handleClose()" (click)="backdrop($event)">
      <div class="sheet-body">
        <h2 id="confirm-title">{{ title() }}</h2>
        <p class="confirm-copy">{{ body() }}</p>
        <div class="dialog-actions">
          <button type="button" class="btn btn-ghost" (click)="requestClose()">Cancelar</button>
          <button type="button" class="btn btn-danger" (click)="confirmed.emit()">{{ confirmLabel() }}</button>
        </div>
      </div>
    </dialog>
  `,
})
export class ConfirmDialog {
  readonly title = input.required<string>();
  readonly body = input.required<string>();
  readonly confirmLabel = input.required<string>();
  readonly closed = output<void>();
  readonly confirmed = output<void>();
  private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('dialog');
  private ignoreClose = false;

  constructor() {
    afterNextRender(() => this.dialog()?.nativeElement.showModal());
    inject(DestroyRef).onDestroy(() => {
      const element = this.dialog()?.nativeElement;
      if (element?.open) {
        this.ignoreClose = true;
        element.close();
      }
    });
  }

  protected requestClose(): void {
    this.closed.emit();
  }

  protected handleClose(): void {
    if (this.ignoreClose) {
      this.ignoreClose = false;
      return;
    }
    this.closed.emit();
  }

  protected backdrop(event: MouseEvent): void {
    if (event.target === this.dialog()?.nativeElement) this.requestClose();
  }
}

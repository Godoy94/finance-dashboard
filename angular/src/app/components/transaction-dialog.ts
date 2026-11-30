import { Component, DestroyRef, ElementRef, OnInit, afterNextRender, computed, inject, input, output, signal, viewChild } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import {
  categoriesByType,
  categoryById,
  createId,
  defaultDateForMonth,
  draftToTransaction,
  formatAmountInput,
  type FieldErrors,
  type Transaction,
  type TransactionType,
} from '../core/finance';
import { FinanceStore } from '../state/finance-store';
import { Icon } from '../icon';

@Component({
  selector: 'app-transaction-dialog',
  imports: [ReactiveFormsModule, Icon],
  templateUrl: './transaction-dialog.html',
})
export class TransactionDialog implements OnInit {
  readonly transaction = input<Transaction | null>(null);
  readonly closed = output<void>();
  private readonly store = inject(FinanceStore);
  private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('dialog');
  private ignoreClose = false;
  protected readonly errors = signal<FieldErrors>({});
  protected readonly kind = signal<TransactionType>('expense');
  protected readonly options = computed(() => categoriesByType(this.kind()));
  protected readonly form = new FormGroup({
    description: new FormControl('', { nonNullable: true }),
    amount: new FormControl('', { nonNullable: true }),
    type: new FormControl<TransactionType>('expense', { nonNullable: true }),
    categoryId: new FormControl('food', { nonNullable: true }),
    date: new FormControl('', { nonNullable: true }),
  });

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

  ngOnInit(): void {
    const transaction = this.transaction();
    const type = transaction?.type ?? 'expense';
    this.kind.set(type);
    this.form.setValue({
      description: transaction?.description ?? '',
      amount: transaction ? formatAmountInput(transaction.amount) : '',
      type,
      categoryId: transaction?.categoryId ?? categoriesByType(type)[0]?.id ?? 'food',
      date: transaction?.date ?? defaultDateForMonth(this.store.month()),
    });
  }

  protected chooseType(type: TransactionType): void {
    this.kind.set(type);
    this.form.controls.type.setValue(type);
    const current = categoryById(this.form.controls.categoryId.value);
    if (!current || current.type !== type) this.form.controls.categoryId.setValue(categoriesByType(type)[0]?.id ?? '');
  }

  protected submit(): void {
    const result = draftToTransaction(this.form.getRawValue(), this.transaction()?.id ?? createId());
    if ('errors' in result) {
      this.errors.set(result.errors);
      return;
    }
    this.store.saveTransaction(result);
    this.requestClose();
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

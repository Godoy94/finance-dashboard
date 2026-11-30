import { Component, inject, input, output, signal } from '@angular/core';
import { categoryById, formatDay, formatSigned, type Transaction } from '../core/finance';
import { FinanceStore } from '../state/finance-store';
import { Icon } from '../icon';
import { ConfirmDialog } from './confirm-dialog';

@Component({
  selector: 'app-transaction-list',
  imports: [Icon, ConfirmDialog],
  templateUrl: './transaction-list.html',
})
export class TransactionList {
  readonly transactions = input.required<Transaction[]>();
  readonly emptyLabel = input.required<string>();
  readonly edit = output<Transaction>();
  readonly create = output<void>();
  private readonly store = inject(FinanceStore);
  protected readonly pending = signal<Transaction | null>(null);
  protected readonly categoryById = categoryById;
  protected readonly formatDay = formatDay;
  protected readonly formatSigned = formatSigned;

  protected remove(): void {
    const transaction = this.pending();
    if (!transaction) return;
    this.store.deleteTransaction(transaction.id);
    this.pending.set(null);
  }
}

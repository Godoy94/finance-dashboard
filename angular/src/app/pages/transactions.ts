import { Component, computed, inject, signal } from '@angular/core';
import { TransactionDialog } from '../components/transaction-dialog';
import { TransactionList } from '../components/transaction-list';
import { filterTransactions, transactionCountLabel, type Transaction, type TypeFilter } from '../core/finance';
import { Icon } from '../icon';
import { FinanceStore } from '../state/finance-store';

@Component({
  selector: 'app-transactions',
  imports: [Icon, TransactionList, TransactionDialog],
  templateUrl: './transactions.html',
})
export class TransactionsPage {
  protected readonly store = inject(FinanceStore);
  protected readonly query = signal('');
  protected readonly type = signal<TypeFilter>('all');
  protected readonly session = signal<{ id: number; transaction: Transaction | null } | null>(null);
  protected readonly filters: Array<{ id: TypeFilter; label: string }> = [
    { id: 'all', label: 'Todos' },
    { id: 'income', label: 'Receitas' },
    { id: 'expense', label: 'Despesas' },
  ];
  protected readonly filtered = computed(() =>
    filterTransactions(this.store.monthTransactions(), { query: this.query(), type: this.type() }),
  );
  protected readonly countLabel = computed(() => transactionCountLabel(this.filtered().length));
  protected readonly emptyLabel = computed(() =>
    this.query().trim() || this.type() !== 'all'
      ? 'Nenhum lançamento encontrado.'
      : `Nenhum lançamento em ${this.store.monthLabel()}.`,
  );

  protected onQuery(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
  }

  protected openCreate(): void {
    this.session.set({ id: Date.now(), transaction: null });
  }

  protected openEdit(transaction: Transaction): void {
    this.session.set({ id: Date.now(), transaction });
  }
}

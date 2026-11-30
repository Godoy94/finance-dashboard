import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BudgetBoard } from '../components/budget-board';
import { Charts } from '../components/charts';
import { SummaryCards } from '../components/summary-cards';
import { TransactionDialog } from '../components/transaction-dialog';
import { TransactionList } from '../components/transaction-list';
import type { Transaction } from '../core/finance';
import { Icon } from '../icon';
import { FinanceStore } from '../state/finance-store';

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, Icon, SummaryCards, Charts, BudgetBoard, TransactionList, TransactionDialog],
  templateUrl: './dashboard.html',
})
export class DashboardPage {
  protected readonly store = inject(FinanceStore);
  protected readonly session = signal<{ id: number; transaction: Transaction | null } | null>(null);

  protected openCreate(): void {
    this.session.set({ id: Date.now(), transaction: null });
  }

  protected openEdit(transaction: Transaction): void {
    this.session.set({ id: Date.now(), transaction });
  }
}

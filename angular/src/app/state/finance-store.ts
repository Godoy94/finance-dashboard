import { Injectable, computed, effect, signal } from '@angular/core';
import {
  applyTheme,
  budgetSnapshot,
  currentMonth,
  evolutionSeries,
  filterByMonth,
  formatMonthLabel,
  isCurrentMonth,
  loadFinanceData,
  persistTheme,
  readTheme,
  removeTransaction,
  saveFinanceData,
  setBudgetLimit,
  shiftMonth as moveMonth,
  sortByDateDesc,
  spendingByCategory,
  summarize,
  upsertTransaction,
  type FinanceData,
  type ThemeMode,
  type Transaction,
} from '../core/finance';

@Injectable({ providedIn: 'root' })
export class FinanceStore {
  private readonly data = signal<FinanceData>(loadFinanceData(localStorage));
  readonly month = signal(currentMonth());
  readonly theme = signal<ThemeMode>(readTheme(localStorage, window.matchMedia('(prefers-color-scheme: dark)').matches));
  readonly monthTransactions = computed(() => sortByDateDesc(filterByMonth(this.data().transactions, this.month())));
  readonly summary = computed(() => summarize(this.monthTransactions()));
  readonly spending = computed(() => spendingByCategory(this.monthTransactions()));
  readonly evolution = computed(() => evolutionSeries(this.data().transactions, this.month()));
  readonly budgetRows = computed(() => budgetSnapshot(this.monthTransactions(), this.data().budgets));
  readonly monthLabel = computed(() => formatMonthLabel(this.month()));
  readonly showingCurrentMonth = computed(() => isCurrentMonth(this.month()));

  constructor() {
    effect(() => saveFinanceData(localStorage, this.data()));
    effect(() => {
      const theme = this.theme();
      applyTheme(theme);
      persistTheme(localStorage, theme);
    });
  }

  shiftMonth(delta: number): void {
    this.month.update((month) => moveMonth(month, delta));
  }

  goToCurrentMonth(): void {
    this.month.set(currentMonth());
  }

  toggleTheme(): void {
    const next = this.theme() === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    this.theme.set(next);
  }

  saveTransaction(transaction: Transaction): void {
    this.data.update((current) => ({
      ...current,
      transactions: upsertTransaction(current.transactions, transaction),
    }));
    this.month.set(transaction.date.slice(0, 7));
  }

  deleteTransaction(id: string): void {
    this.data.update((current) => ({ ...current, transactions: removeTransaction(current.transactions, id) }));
  }

  saveBudget(categoryId: string, limit: number): void {
    this.data.update((current) => ({ ...current, budgets: setBudgetLimit(current.budgets, categoryId, limit) }));
  }
}

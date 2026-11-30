import { Component, inject, input, signal } from '@angular/core';
import { barWidth, formatAmountInput, formatBRL, parseLimit, percentOf } from '../core/finance';
import { FinanceStore } from '../state/finance-store';

@Component({
  selector: 'app-budget-board',
  templateUrl: './budget-board.html',
})
export class BudgetBoard {
  readonly editable = input(false);
  protected readonly store = inject(FinanceStore);
  protected readonly formatBRL = formatBRL;
  protected readonly percentOf = percentOf;
  protected readonly barWidth = barWidth;
  protected readonly drafts = signal<Record<string, string>>(
    Object.fromEntries(this.store.budgetRows().map((row) => [row.categoryId, row.limit > 0 ? formatAmountInput(row.limit) : ''])),
  );
  protected readonly errors = signal<Record<string, string>>({});
  protected readonly savedId = signal<string | null>(null);

  protected draft(id: string): string {
    return this.drafts()[id] ?? '';
  }

  protected error(id: string): string {
    return this.errors()[id] ?? '';
  }

  protected onDraft(id: string, event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.drafts.update((current) => ({ ...current, [id]: value }));
  }

  protected save(id: string, event: Event): void {
    event.preventDefault();
    const limit = parseLimit(this.draft(id));
    if (limit === null) {
      this.errors.update((current) => ({ ...current, [id]: 'Informe uma meta válida ou deixe em branco.' }));
      return;
    }
    this.store.saveBudget(id, limit);
    this.drafts.update((current) => ({ ...current, [id]: limit > 0 ? formatAmountInput(limit) : '' }));
    this.errors.update((current) => ({ ...current, [id]: '' }));
    this.savedId.set(id);
    window.setTimeout(() => {
      if (this.savedId() === id) this.savedId.set(null);
    }, 1800);
  }
}

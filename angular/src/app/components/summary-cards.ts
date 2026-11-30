import { Component, inject } from '@angular/core';
import { formatBRL } from '../core/finance';
import { FinanceStore } from '../state/finance-store';

@Component({
  selector: 'app-summary-cards',
  template: `
    <section class="summary-grid" aria-label="Resumo do mês">
      <article class="summary-card summary-card-balance" [class.is-negative]="store.summary().balance < 0">
        <p class="kicker">Saldo do mês</p>
        <p class="metric" [class.metric-expense]="store.summary().balance < 0" [class.metric-income]="store.summary().balance >= 0" aria-live="polite">
          {{ formatBRL(store.summary().balance) }}
        </p>
        <p class="hint">{{ store.summary().balance < 0 ? 'As despesas passaram as receitas.' : 'Receitas menos despesas.' }}</p>
      </article>
      <article class="summary-card">
        <p class="kicker">Receitas</p>
        <p class="metric metric-income">{{ formatBRL(store.summary().income) }}</p>
        <p class="hint">Entradas do mês</p>
      </article>
      <article class="summary-card">
        <p class="kicker">Despesas</p>
        <p class="metric metric-expense">{{ formatBRL(store.summary().expense) }}</p>
        <p class="hint">Saídas do mês</p>
      </article>
    </section>
  `,
})
export class SummaryCards {
  protected readonly store = inject(FinanceStore);
  protected readonly formatBRL = formatBRL;
}

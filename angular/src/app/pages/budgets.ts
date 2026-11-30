import { Component, inject } from '@angular/core';
import { BudgetBoard } from '../components/budget-board';
import { FinanceStore } from '../state/finance-store';

@Component({
  selector: 'app-budgets',
  imports: [BudgetBoard],
  template: `
    <div class="stack">
      <header class="page-intro">
        <div>
          <h1>Orçamentos</h1>
          <p>Metas mensais por categoria. O progresso usa os gastos de {{ store.monthLabel() }}.</p>
        </div>
      </header>
      <app-budget-board [editable]="true" />
    </div>
  `,
})
export class BudgetsPage {
  protected readonly store = inject(FinanceStore);
}

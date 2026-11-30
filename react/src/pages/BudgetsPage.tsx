import { BudgetBoard } from '../components/BudgetBoard';
import { useFinance } from '../state/FinanceContext';

export function BudgetsPage() {
  const store = useFinance();

  return (
    <div className="stack">
      <header className="page-intro">
        <div>
          <h1>Orçamentos</h1>
          <p>Metas mensais por categoria. O progresso usa os gastos de {store.monthLabel}.</p>
        </div>
      </header>
      <BudgetBoard editable />
    </div>
  );
}

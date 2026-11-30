import { formatBRL } from '../lib/finance';
import { useFinance } from '../state/FinanceContext';

export function SummaryCards() {
  const { summary } = useFinance();
  const negative = summary.balance < 0;

  return (
    <section className="summary-grid" aria-label="Resumo do mês">
      <article className={`summary-card summary-card-balance${negative ? ' is-negative' : ''}`}>
        <p className="kicker">Saldo do mês</p>
        <p className={`metric ${negative ? 'metric-expense' : 'metric-income'}`} aria-live="polite">
          {formatBRL(summary.balance)}
        </p>
        <p className="hint">{negative ? 'As despesas passaram as receitas.' : 'Receitas menos despesas.'}</p>
      </article>
      <article className="summary-card">
        <p className="kicker">Receitas</p>
        <p className="metric metric-income">{formatBRL(summary.income)}</p>
        <p className="hint">Entradas do mês</p>
      </article>
      <article className="summary-card">
        <p className="kicker">Despesas</p>
        <p className="metric metric-expense">{formatBRL(summary.expense)}</p>
        <p className="hint">Saídas do mês</p>
      </article>
    </section>
  );
}

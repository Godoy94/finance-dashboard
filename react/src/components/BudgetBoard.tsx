import { useState, type FormEvent } from 'react';
import { barWidth, formatAmountInput, formatBRL, parseLimit, percentOf } from '../lib/finance';
import { useFinance } from '../state/FinanceContext';

export function BudgetBoard({ editable }: { editable: boolean }) {
  const store = useFinance();
  const [drafts, setDrafts] = useState<Record<string, string>>(() =>
    Object.fromEntries(store.budgetRows.map((row) => [row.categoryId, row.limit > 0 ? formatAmountInput(row.limit) : ''])),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [savedId, setSavedId] = useState<string | null>(null);

  function save(categoryId: string, event: FormEvent) {
    event.preventDefault();
    const limit = parseLimit(drafts[categoryId] ?? '');
    if (limit === null) {
      setErrors((current) => ({ ...current, [categoryId]: 'Informe uma meta válida ou deixe em branco.' }));
      return;
    }
    store.saveBudget(categoryId, limit);
    setDrafts((current) => ({ ...current, [categoryId]: limit > 0 ? formatAmountInput(limit) : '' }));
    setErrors((current) => ({ ...current, [categoryId]: '' }));
    setSavedId(categoryId);
    window.setTimeout(() => setSavedId((current) => (current === categoryId ? null : current)), 1800);
  }

  if (!editable) {
    return (
      <ul className="budget-compact">
        {store.budgetRows.map((row) => (
          <li key={row.categoryId}>
            <div className="compact-label">
              <span className="inline-meta">
                <span className="dot" style={{ background: row.color }} />
                {row.name}
              </span>
              <span>{row.limit > 0 ? `${percentOf(row.ratio)}%` : 'Sem meta'}</span>
            </div>
            <div
              className="bar"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={barWidth(row.ratio)}
              aria-label={`Progresso de ${row.name}`}
            >
              <span className="bar-fill" style={{ width: `${barWidth(row.ratio)}%`, background: row.over ? 'var(--danger)' : row.color }} />
            </div>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <ul className="budget-grid">
      {store.budgetRows.map((row) => (
        <li key={row.categoryId} className="card budget-card">
          <div className="budget-top">
            <span className="inline-meta">
              <span className="dot" style={{ background: row.color }} />
              <h3>{row.name}</h3>
            </span>
            {row.over ? <span className="pill">Acima da meta</span> : null}
          </div>
          <p className="budget-values">
            <strong>{formatBRL(row.spent)}</strong>
            <span>{row.limit > 0 ? `de ${formatBRL(row.limit)}` : 'sem meta definida'}</span>
          </p>
          <div
            className="bar"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={barWidth(row.ratio)}
            aria-label={`Progresso de ${row.name}`}
          >
            <span className="bar-fill" style={{ width: `${barWidth(row.ratio)}%`, background: row.over ? 'var(--danger)' : row.color }} />
          </div>
          <p className="budget-percent">{row.limit > 0 ? `${percentOf(row.ratio)}% da meta` : 'Defina um limite mensal.'}</p>
          <form onSubmit={(event) => save(row.categoryId, event)}>
            <label className="field-label" htmlFor={`meta-${row.categoryId}`}>
              Meta mensal
            </label>
            <div className="budget-form">
              <div className="money">
                <span>R$</span>
                <input
                  id={`meta-${row.categoryId}`}
                  className="field-input"
                  inputMode="decimal"
                  value={drafts[row.categoryId] ?? ''}
                  aria-invalid={Boolean(errors[row.categoryId])}
                  onChange={(event) => setDrafts((current) => ({ ...current, [row.categoryId]: event.target.value }))}
                />
              </div>
              <div className="budget-actions">
                <button className="btn btn-secondary" type="submit">
                  Salvar
                </button>
                {savedId === row.categoryId ? (
                  <p className="saved-note" aria-live="polite">
                    Meta salva
                  </p>
                ) : null}
              </div>
            </div>
            {errors[row.categoryId] ? <p className="field-error">{errors[row.categoryId]}</p> : null}
          </form>
        </li>
      ))}
    </ul>
  );
}

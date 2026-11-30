import { useMemo, useState } from 'react';
import { EditorHost } from '../components/Dialogs';
import { Icon } from '../components/Icon';
import { TransactionList } from '../components/TransactionList';
import { filterTransactions, transactionCountLabel, type Transaction, type TypeFilter } from '../lib/finance';
import { useFinance } from '../state/FinanceContext';

const filters: Array<{ id: TypeFilter; label: string }> = [
  { id: 'all', label: 'Todos' },
  { id: 'income', label: 'Receitas' },
  { id: 'expense', label: 'Despesas' },
];

export function TransactionsPage() {
  const store = useFinance();
  const [query, setQuery] = useState('');
  const [type, setType] = useState<TypeFilter>('all');
  const [session, setSession] = useState<{ id: number; transaction?: Transaction } | null>(null);
  const filtered = useMemo(
    () => filterTransactions(store.monthTransactions, { query, type }),
    [store.monthTransactions, query, type],
  );
  const openCreate = () => setSession({ id: Date.now() });
  const emptyLabel = query.trim() || type !== 'all' ? 'Nenhum lançamento encontrado.' : `Nenhum lançamento em ${store.monthLabel}.`;

  return (
    <div className="stack">
      <header className="page-intro">
        <div>
          <h1>Lançamentos</h1>
          <p className="count-label">{transactionCountLabel(filtered.length)} em {store.monthLabel}.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreate}>
          <Icon name="plus" /> Novo lançamento
        </button>
      </header>
      <div className="filters">
        <div className="segmented" role="tablist" aria-label="Filtrar por tipo">
          {filters.map((filter) => (
            <button
              key={filter.id}
              type="button"
              role="tab"
              aria-selected={type === filter.id}
              className={`segmented-btn${type === filter.id ? ' segmented-btn-active' : ''}`}
              onClick={() => setType(filter.id)}
            >
              {filter.label}
            </button>
          ))}
        </div>
        <input
          className="field-input search"
          type="search"
          value={query}
          placeholder="Buscar por descrição ou categoria"
          aria-label="Buscar por descrição ou categoria"
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>
      <TransactionList
        transactions={filtered}
        emptyLabel={emptyLabel}
        onCreate={openCreate}
        onEdit={(transaction) => setSession({ id: Date.now(), transaction })}
      />
      <EditorHost session={session} onClose={() => setSession(null)} />
    </div>
  );
}

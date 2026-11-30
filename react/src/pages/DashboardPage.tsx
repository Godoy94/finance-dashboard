import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BudgetBoard } from '../components/BudgetBoard';
import { EvolutionChart, SpendingChart } from '../components/Charts';
import { EditorHost } from '../components/Dialogs';
import { Icon } from '../components/Icon';
import { SummaryCards } from '../components/SummaryCards';
import { TransactionList } from '../components/TransactionList';
import type { Transaction } from '../lib/finance';
import { useFinance } from '../state/FinanceContext';

export function DashboardPage() {
  const store = useFinance();
  const [session, setSession] = useState<{ id: number; transaction?: Transaction } | null>(null);
  const openCreate = () => setSession({ id: Date.now() });

  return (
    <div className="stack">
      <header className="page-intro">
        <div>
          <h1>Painel</h1>
          <p>Um retrato de {store.monthLabel}.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreate}>
          <Icon name="plus" /> Novo lançamento
        </button>
      </header>
      <SummaryCards />
      <section className="charts-grid">
        <SpendingChart rows={store.spending} theme={store.theme} />
        <EvolutionChart points={store.evolution} theme={store.theme} />
      </section>
      <section>
        <div className="section-head">
          <h2>Metas do mês</h2>
          <Link className="link" to="/orcamentos">
            Ajustar metas
          </Link>
        </div>
        <BudgetBoard editable={false} />
      </section>
      <section>
        <div className="section-head">
          <h2>Lançamentos recentes</h2>
          <Link className="link" to="/lancamentos">
            Ver todos
          </Link>
        </div>
        <TransactionList
          transactions={store.monthTransactions.slice(0, 5)}
          emptyLabel={`Nenhum lançamento em ${store.monthLabel}.`}
          onCreate={openCreate}
          onEdit={(transaction) => setSession({ id: Date.now(), transaction })}
        />
      </section>
      <EditorHost session={session} onClose={() => setSession(null)} />
    </div>
  );
}

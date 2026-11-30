import { useState } from 'react';
import { categoryById, formatDay, formatSigned, type Transaction } from '../lib/finance';
import { useFinance } from '../state/FinanceContext';
import { ConfirmDialog } from './Dialogs';
import { Icon } from './Icon';

export function TransactionList({
  transactions,
  onEdit,
  onCreate,
  emptyLabel,
}: {
  transactions: Transaction[];
  onEdit: (transaction: Transaction) => void;
  onCreate?: () => void;
  emptyLabel: string;
}) {
  const store = useFinance();
  const [pending, setPending] = useState<Transaction | null>(null);

  if (transactions.length === 0) {
    return (
      <div className="card empty">
        <h2>Nada por aqui</h2>
        <p>{emptyLabel}</p>
        {onCreate ? (
          <button type="button" className="btn btn-primary" onClick={onCreate}>
            <Icon name="plus" /> Novo lançamento
          </button>
        ) : null}
      </div>
    );
  }

  return (
    <>
      <div className="tx-card">
        {transactions.map((transaction) => {
          const category = categoryById(transaction.categoryId);
          return (
            <article key={transaction.id} className="tx-row">
              <div className="tx-main">
                <span className="dot" style={{ background: category?.color ?? '#8a8178' }} />
                <span className="tx-copy">
                  <span className="tx-title">{transaction.description}</span>
                  <span className="tx-meta">
                    {category?.name ?? 'Categoria'} · {formatDay(transaction.date)}
                  </span>
                </span>
              </div>
              <div className="tx-side">
                <strong className={`amount ${transaction.type === 'income' ? 'amount-income' : 'amount-expense'}`}>
                  {formatSigned(transaction.type, transaction.amount)}
                </strong>
                <div className="icon-actions">
                  <button type="button" className="icon-btn" aria-label={`Editar ${transaction.description}`} onClick={() => onEdit(transaction)}>
                    <Icon name="pencil" />
                  </button>
                  <button type="button" className="icon-btn" aria-label={`Excluir ${transaction.description}`} onClick={() => setPending(transaction)}>
                    <Icon name="trash" />
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
      {pending ? (
        <ConfirmDialog
          title={`Excluir “${pending.description}”?`}
          body="Essa ação não pode ser desfeita."
          confirmLabel="Excluir"
          onConfirm={() => {
            store.deleteTransaction(pending.id);
            setPending(null);
          }}
          onClose={() => setPending(null)}
        />
      ) : null}
    </>
  );
}

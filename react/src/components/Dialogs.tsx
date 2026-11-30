import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import {
  categoriesByType,
  categoryById,
  createId,
  defaultDateForMonth,
  draftToTransaction,
  formatAmountInput,
  type FieldErrors,
  type Transaction,
  type TransactionType,
} from '../lib/finance';
import { useFinance } from '../state/FinanceContext';
import { Icon } from './Icon';

function useDialog(onClose: () => void) {
  const ref = useRef<HTMLDialogElement>(null);
  const ignoreClose = useRef(false);

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => {
      if (dialog?.open) {
        ignoreClose.current = true;
        dialog.close();
      }
    };
  }, []);

  function requestClose() {
    onClose();
  }

  function handleClose() {
    if (ignoreClose.current) {
      ignoreClose.current = false;
      return;
    }
    onClose();
  }

  return { ref, requestClose, handleClose };
}

export function TransactionDialog({ transaction, onClose }: { transaction?: Transaction; onClose: () => void }) {
  const store = useFinance();
  const { ref, requestClose, handleClose } = useDialog(onClose);
  const titleId = useId();
  const [type, setType] = useState<TransactionType>(transaction?.type ?? 'expense');
  const [description, setDescription] = useState(transaction?.description ?? '');
  const [amount, setAmount] = useState(transaction ? formatAmountInput(transaction.amount) : '');
  const [categoryId, setCategoryId] = useState(transaction?.categoryId ?? 'food');
  const [date, setDate] = useState(transaction?.date ?? defaultDateForMonth(store.month));
  const [errors, setErrors] = useState<FieldErrors>({});
  const options = categoriesByType(type);

  function chooseType(next: TransactionType) {
    setType(next);
    const current = categoryById(categoryId);
    if (!current || current.type !== next) setCategoryId(categoriesByType(next)[0]?.id ?? '');
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const result = draftToTransaction({ description, amount, type, categoryId, date }, transaction?.id ?? createId());
    if ('errors' in result) {
      setErrors(result.errors);
      return;
    }
    store.saveTransaction(result);
    requestClose();
  }

  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-labelledby={titleId}
      onClose={handleClose}
      onClick={(event) => {
        if (event.target === ref.current) requestClose();
      }}
    >
      <form className="sheet-body" onSubmit={onSubmit} noValidate>
        <div className="sheet-head">
          <div>
            <h2 id={titleId}>{transaction ? 'Editar lançamento' : 'Novo lançamento'}</h2>
            <p>O lançamento aparece no mês da data escolhida.</p>
          </div>
          <button type="button" className="icon-btn" aria-label="Fechar" onClick={requestClose}>
            <Icon name="close" />
          </button>
        </div>
        <div className="form-grid">
          <div className="field span-2">
            <span className="field-label">Tipo</span>
            <div className="segmented" role="group" aria-label="Tipo de lançamento">
              <button type="button" className={`segmented-btn${type === 'income' ? ' segmented-btn-active' : ''}`} onClick={() => chooseType('income')}>
                Receita
              </button>
              <button type="button" className={`segmented-btn${type === 'expense' ? ' segmented-btn-active' : ''}`} onClick={() => chooseType('expense')}>
                Despesa
              </button>
            </div>
          </div>
          <div className="field span-2">
            <label className="field-label" htmlFor="descricao">
              Descrição
            </label>
            <input
              id="descricao"
              className="field-input"
              value={description}
              maxLength={80}
              autoFocus
              aria-invalid={Boolean(errors.description)}
              onChange={(event) => setDescription(event.target.value)}
            />
            {errors.description ? <p className="field-error">{errors.description}</p> : null}
          </div>
          <div className="field">
            <label className="field-label" htmlFor="valor">
              Valor
            </label>
            <div className="money">
              <span>R$</span>
              <input
                id="valor"
                className="field-input"
                inputMode="decimal"
                placeholder="0,00"
                value={amount}
                aria-invalid={Boolean(errors.amount)}
                onChange={(event) => setAmount(event.target.value)}
              />
            </div>
            {errors.amount ? <p className="field-error">{errors.amount}</p> : null}
          </div>
          <div className="field">
            <label className="field-label" htmlFor="data">
              Data
            </label>
            <input id="data" className="field-input" type="date" value={date} aria-invalid={Boolean(errors.date)} onChange={(event) => setDate(event.target.value)} />
            {errors.date ? <p className="field-error">{errors.date}</p> : null}
          </div>
          <div className="field span-2">
            <label className="field-label" htmlFor="categoria">
              Categoria
            </label>
            <select
              id="categoria"
              className="field-input"
              value={categoryId}
              aria-invalid={Boolean(errors.categoryId)}
              onChange={(event) => setCategoryId(event.target.value)}
            >
              {options.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
            {errors.categoryId ? <p className="field-error">{errors.categoryId}</p> : null}
          </div>
        </div>
        <div className="dialog-actions">
          <button type="button" className="btn btn-ghost" onClick={requestClose}>
            Cancelar
          </button>
          <button type="submit" className="btn btn-primary">
            Salvar
          </button>
        </div>
      </form>
    </dialog>
  );
}

export function ConfirmDialog({
  title,
  body,
  confirmLabel,
  onConfirm,
  onClose,
}: {
  title: string;
  body: string;
  confirmLabel: string;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const { ref, requestClose, handleClose } = useDialog(onClose);
  const titleId = useId();

  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-labelledby={titleId}
      onClose={handleClose}
      onClick={(event) => {
        if (event.target === ref.current) requestClose();
      }}
    >
      <div className="sheet-body">
        <h2 id={titleId}>{title}</h2>
        <p className="confirm-copy">{body}</p>
        <div className="dialog-actions">
          <button type="button" className="btn btn-ghost" onClick={requestClose}>
            Cancelar
          </button>
          <button type="button" className="btn btn-danger" onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}

export function EditorHost({
  session,
  onClose,
}: {
  session: { id: number; transaction?: Transaction } | null;
  onClose: () => void;
}) {
  if (!session) return null;
  return <TransactionDialog key={session.id} transaction={session.transaction} onClose={onClose} />;
}

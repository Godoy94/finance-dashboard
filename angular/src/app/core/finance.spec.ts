import { describe, expect, it } from 'vitest';
import {
  FINANCE_STORAGE_KEY,
  budgetSnapshot,
  buildSeed,
  draftToTransaction,
  evolutionSeries,
  filterByMonth,
  filterTransactions,
  formatBRL,
  formatMonthLabel,
  isValidDate,
  loadFinanceData,
  parseAmount,
  parseLimit,
  removeTransaction,
  setBudgetLimit,
  shiftMonth,
  spendingByCategory,
  summarize,
  transactionCountLabel,
  upsertTransaction,
  type StorageLike,
  type Transaction,
} from './finance';

function memoryStorage(initial?: Record<string, string>): StorageLike & { dump: () => Record<string, string> } {
  const data = new Map(Object.entries(initial ?? {}));
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value);
    },
    dump: () => Object.fromEntries(data),
  };
}

const sample: Transaction[] = [
  { id: '1', description: 'Salário', amount: 1000.1, type: 'income', categoryId: 'salary', date: '2026-11-05' },
  { id: '2', description: 'Aluguel', amount: 400.2, type: 'expense', categoryId: 'housing', date: '2026-11-06' },
  { id: '3', description: 'Mercado', amount: 100, type: 'expense', categoryId: 'food', date: '2026-10-04' },
  { id: '4', description: 'Freelance', amount: 50, type: 'income', categoryId: 'freelance', date: '2026-11-02' },
];

describe('valores e datas', () => {
  it('interpreta valores em real', () => {
    expect(parseAmount('1.234,56')).toBe(1234.56);
    expect(parseAmount('R$ 10,00')).toBe(10);
    expect(parseAmount('1234.56')).toBe(1234.56);
    expect(parseAmount('1.234')).toBe(1234);
    expect(parseAmount('0')).toBeNull();
    expect(parseAmount('')).toBeNull();
    expect(parseAmount('abc')).toBeNull();
    expect(parseLimit('')).toBe(0);
    expect(parseLimit('1.200,00')).toBe(1200);
  });

  it('valida datas e atravessa a virada do ano', () => {
    expect(isValidDate('2026-02-31')).toBe(false);
    expect(isValidDate('2026-11-15')).toBe(true);
    expect(shiftMonth('2026-01', -1)).toBe('2025-12');
    expect(shiftMonth('2026-12', 1)).toBe('2027-01');
    expect(formatMonthLabel('2026-11')).toBe('Novembro de 2026');
  });

  it('formata moeda em BRL', () => {
    expect(formatBRL(1234.5)).toContain('1.234,50');
    expect(formatBRL(1234.5)).toContain('R$');
  });
});

describe('resumo, filtros e orçamento', () => {
  it('calcula saldo sem erro de centavos', () => {
    const november = filterByMonth(sample, '2026-11');
    expect(summarize(november)).toEqual({ income: 1050.1, expense: 400.2, balance: 649.9 });
  });

  it('agrupa despesas e ignora receitas', () => {
    const rows = spendingByCategory(filterByMonth(sample, '2026-11'));
    expect(rows).toEqual([{ categoryId: 'housing', name: 'Moradia', color: '#d97745', total: 400.2 }]);
  });

  it('monta a série dos últimos meses na ordem cronológica', () => {
    const series = evolutionSeries(sample, '2026-11', 3);
    expect(series.map((point) => point.month)).toEqual(['2026-09', '2026-10', '2026-11']);
    expect(series[2]?.income).toBe(1050.1);
    expect(series[1]?.expense).toBe(100);
  });

  it('filtra por texto, categoria e tipo', () => {
    const found = filterTransactions(sample, { query: 'moradia', type: 'expense' });
    expect(found.map((item) => item.id)).toEqual(['2']);
    expect(filterTransactions(sample, { type: 'income' })).toHaveLength(2);
  });

  it('marca a meta estourada e atualiza o limite', () => {
    const rows = budgetSnapshot(filterByMonth(sample, '2026-11'), [{ categoryId: 'housing', limit: 300 }]);
    const housing = rows.find((row) => row.categoryId === 'housing');
    expect(housing?.over).toBe(true);
    expect(housing?.spent).toBe(400.2);
    const next = setBudgetLimit([{ categoryId: 'housing', limit: 300 }], 'food', 800);
    expect(next).toContainEqual({ categoryId: 'food', limit: 800 });
  });

  it('valida o formulário em português e grava o lançamento', () => {
    const invalid = draftToTransaction(
      { description: '  ', amount: '0', type: 'expense', categoryId: 'salary', date: '2026-02-31' },
      'x',
    );
    expect(invalid).toEqual({
      errors: {
        description: 'Informe uma descrição.',
        amount: 'Informe um valor maior que zero.',
        categoryId: 'Escolha uma categoria.',
        date: 'Informe uma data válida.',
      },
    });

    const created = draftToTransaction(
      { description: '  Café ', amount: '12,5', type: 'expense', categoryId: 'food', date: '2026-11-01' },
      'cafe',
    );
    expect(created).toMatchObject({ id: 'cafe', description: 'Café', amount: 12.5, categoryId: 'food' });
  });

  it('inclui, edita e remove lançamentos', () => {
    const created = upsertTransaction(sample, {
      id: '9',
      description: 'Livro',
      amount: 40,
      type: 'expense',
      categoryId: 'education',
      date: '2026-11-01',
    });
    expect(created[0]?.id).toBe('9');
    const edited = upsertTransaction(created, {
      id: '9',
      description: 'Livraria',
      amount: 42,
      type: 'expense',
      categoryId: 'education',
      date: '2026-11-01',
    });
    expect(edited.find((item) => item.id === '9')?.description).toBe('Livraria');
    expect(removeTransaction(edited, '9').some((item) => item.id === '9')).toBe(false);
  });

  it('pluraliza a contagem', () => {
    expect(transactionCountLabel(0)).toBe('Nenhum lançamento');
    expect(transactionCountLabel(1)).toBe('1 lançamento');
    expect(transactionCountLabel(2)).toBe('2 lançamentos');
  });
});

describe('persistência e dados de exemplo', () => {
  const now = new Date(2026, 10, 15);

  it('semeia o mês corrente quando o armazenamento está vazio', () => {
    const storage = memoryStorage();
    const data = loadFinanceData(storage, now);
    expect(data.transactions.some((item) => item.date.startsWith('2026-11') && item.categoryId === 'salary')).toBe(true);
    expect(storage.dump()[FINANCE_STORAGE_KEY]).toContain('Salário');
    const food = budgetSnapshot(filterByMonth(data.transactions, '2026-11'), data.budgets).find((row) => row.categoryId === 'food');
    expect(food?.over).toBe(true);
    expect(new Set(data.transactions.map((item) => item.date.slice(0, 7))).size).toBe(6);
  });

  it('reaproveita dados válidos e recria o exemplo quando o JSON é inválido', () => {
    const kept = memoryStorage({ [FINANCE_STORAGE_KEY]: JSON.stringify({ transactions: [], budgets: [] }) });
    expect(loadFinanceData(kept, now)).toEqual({ transactions: [], budgets: [] });

    const broken = memoryStorage({ [FINANCE_STORAGE_KEY]: '{nao' });
    expect(loadFinanceData(broken, now).transactions.length).toBeGreaterThan(0);

    const shaped = buildSeed(now);
    expect(shaped.budgets).toHaveLength(8);
  });
});

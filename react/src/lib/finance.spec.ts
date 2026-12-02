import { describe, expect, it } from 'vitest';
import {
  FINANCE_STORAGE_KEY,
  THEME_STORAGE_KEY,
  applyTheme,
  barWidth,
  budgetSnapshot,
  buildSeed,
  categoriesByType,
  categoryById,
  defaultDateForMonth,
  draftToTransaction,
  evolutionSeries,
  filterByMonth,
  filterTransactions,
  formatAmountInput,
  formatBRL,
  formatCompactBRL,
  formatDay,
  formatMonthLabel,
  formatSigned,
  isCurrentMonth,
  isValidDate,
  loadFinanceData,
  parseAmount,
  parseLimit,
  percentOf,
  persistTheme,
  readTheme,
  removeTransaction,
  saveFinanceData,
  setBudgetLimit,
  shiftMonth,
  shortMonthLabel,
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

describe('bordas de valor, data e texto', () => {
  const now = new Date(2026, 10, 15);

  it('rejeita valor mal formado e aceita milhar com cifrão', () => {
    expect(parseAmount('10.5')).toBe(10.5);
    expect(parseAmount('  12,00  ')).toBe(12);
    expect(parseAmount('R$1.000,00')).toBe(1000);
    expect(parseAmount('1.234.567')).toBe(1234567);
    expect(parseAmount('1,234')).toBeNull();
    expect(parseAmount('1.234.56')).toBeNull();
    expect(parseAmount('-5')).toBeNull();
    expect(parseAmount('R$ 0,00')).toBeNull();
    expect(parseLimit('0,00')).toBe(0);
    expect(parseLimit('-1')).toBeNull();
    expect(parseLimit('abc')).toBeNull();
  });

  it('recusa dia inexistente e escolhe a data padrão do mês', () => {
    expect(isValidDate('2024-02-29')).toBe(true);
    expect(isValidDate('2026-02-29')).toBe(false);
    expect(isValidDate('2026-13-01')).toBe(false);
    expect(isValidDate('2026-00-10')).toBe(false);
    expect(isValidDate('')).toBe(false);
    expect(defaultDateForMonth('2026-11', now)).toBe('2026-11-15');
    expect(defaultDateForMonth('2026-10', now)).toBe('2026-10-15');
    expect(isCurrentMonth('2026-11', now)).toBe(true);
    expect(isCurrentMonth('2026-10', now)).toBe(false);
  });

  it('formata dia, mês curto, valor com sinal e moeda compacta', () => {
    expect(formatDay('2026-11-05')).toBe('05 de nov');
    expect(shortMonthLabel('2026-11')).toBe('nov');
    expect(formatAmountInput(1200.5)).toBe('1.200,50');
    expect(formatSigned('expense', 10).startsWith('− ')).toBe(true);
    expect(formatSigned('income', 10).startsWith('+ ')).toBe(true);
    expect(formatSigned('expense', 10)).toContain(formatBRL(10));
    expect(formatCompactBRL(1500).replace(/\s+/g, ' ')).toContain('1,5 mil');
  });

  it('lista as categorias fixas', () => {
    expect(categoriesByType('income').map((item) => item.id)).toEqual([
      'salary',
      'freelance',
      'investments',
      'other-income',
    ]);
    expect(categoriesByType('expense')).toHaveLength(8);
    expect(categoryById('food')?.name).toBe('Alimentação');
    expect(categoryById('nope')).toBeUndefined();
  });

  it('limita a descrição a 80 caracteres', () => {
    const long = draftToTransaction(
      { description: 'a'.repeat(81), amount: '10', type: 'expense', categoryId: 'food', date: '2026-11-01' },
      'id-1',
    );
    expect(long).toEqual({ errors: { description: 'Use no máximo 80 caracteres.' } });

    const exact = draftToTransaction(
      { description: 'a'.repeat(80), amount: '10,00', type: 'income', categoryId: 'salary', date: '2026-11-01' },
      'id-2',
    );
    expect(exact).toMatchObject({ id: 'id-2', description: 'a'.repeat(80), amount: 10, type: 'income' });
  });
});

describe('bordas de filtro, gasto e meta', () => {
  it('ordena por data e desempata pela descrição', () => {
    const items: Transaction[] = [
      { id: 'b', description: 'Banana', amount: 1, type: 'expense', categoryId: 'food', date: '2026-11-02' },
      { id: 'a', description: 'Abacate', amount: 1, type: 'expense', categoryId: 'food', date: '2026-11-02' },
      { id: 'c', description: 'Café', amount: 1, type: 'expense', categoryId: 'food', date: '2026-11-03' },
    ];
    expect(filterTransactions(items).map((item) => item.id)).toEqual(['c', 'a', 'b']);
    expect(items.map((item) => item.id)).toEqual(['b', 'a', 'c']);
    expect(filterTransactions(items, { query: '   ' })).toHaveLength(3);
    expect(filterTransactions(items, { query: 'zzz' })).toHaveLength(0);
    expect(filterByMonth(sample, '2026-1')).toHaveLength(0);
  });

  it('agrupa categoria desconhecida e ignora receita', () => {
    const rows = spendingByCategory([
      { id: '1', description: 'Pão', amount: 10, type: 'expense', categoryId: 'food', date: '2026-11-01' },
      { id: '2', description: 'Ônibus', amount: 30, type: 'expense', categoryId: 'transport', date: '2026-11-01' },
      { id: '3', description: 'Extra', amount: 5, type: 'expense', categoryId: 'desconhecida', date: '2026-11-01' },
      { id: '4', description: 'Salário', amount: 100, type: 'income', categoryId: 'salary', date: '2026-11-01' },
    ]);
    expect(rows.map((row) => row.categoryId)).toEqual(['transport', 'food', 'desconhecida']);
    expect(rows[2]).toMatchObject({ name: 'Outros', color: '#8a8178', total: 5 });
  });

  it('trata meta ausente ou zerada como sem estouro', () => {
    const rows = budgetSnapshot(
      [{ id: '1', description: 'Pão', amount: 10, type: 'expense', categoryId: 'food', date: '2026-11-01' }],
      [],
    );
    expect(rows).toHaveLength(8);
    expect(rows.find((row) => row.categoryId === 'food')).toMatchObject({ spent: 10, limit: 0, ratio: 0, over: false });
    expect(rows.find((row) => row.categoryId === 'housing')).toMatchObject({ spent: 0, limit: 0, over: false });
    expect(percentOf(1.205)).toBe(121);
    expect(percentOf(0)).toBe(0);
    expect(percentOf(-3)).toBe(0);
    expect(percentOf(Number.NaN)).toBe(0);
    expect(percentOf(Number.POSITIVE_INFINITY)).toBe(0);
    expect(barWidth(1.205)).toBe(100);
    expect(barWidth(0.8)).toBe(80);
  });

  it('substitui a meta da mesma categoria e arredonda o limite', () => {
    const next = setBudgetLimit(
      [
        { categoryId: 'food', limit: 10 },
        { categoryId: 'food', limit: 20 },
        { categoryId: 'housing', limit: 5 },
      ],
      'food',
      30.456,
    );
    expect(next.filter((item) => item.categoryId === 'food')).toEqual([{ categoryId: 'food', limit: 30.46 }]);
    expect(next).toContainEqual({ categoryId: 'housing', limit: 5 });
  });

  it('edita sem mudar a posição e ignora exclusão de id ausente', () => {
    const edited = upsertTransaction(sample, { ...sample[1]!, description: 'Novo aluguel' });
    expect(edited.map((item) => item.id)).toEqual(sample.map((item) => item.id));
    expect(edited[1]?.description).toBe('Novo aluguel');
    expect(removeTransaction(sample, 'ausente')).toHaveLength(sample.length);
  });
});

describe('armazenamento inválido e tema', () => {
  const now = new Date(2026, 10, 15);

  it('não deixa o exemplo do mês corrente cair num dia futuro', () => {
    const today = new Date(2026, 11, 2);
    const seed = buildSeed(today);
    const salary = seed.transactions.find((item) => item.date.startsWith('2026-12') && item.categoryId === 'salary');
    expect(salary?.date).toBe('2026-12-02');
    expect(seed.transactions.filter((item) => item.date.startsWith('2026-12')).every((item) => item.date <= '2026-12-02')).toBe(true);
    expect(seed.transactions.some((item) => item.date === '2026-11-05' && item.categoryId === 'salary')).toBe(true);
    expect(seed.transactions.some((item) => item.date === '2026-11-18' && item.description === 'Consultoria')).toBe(true);
    expect(seed.transactions.some((item) => item.date === '2026-10-23' && item.categoryId === 'shopping')).toBe(true);
  });

  it('descarta JSON que não parece um painel', () => {
    const broken = [
      'null',
      '[]',
      JSON.stringify({ transactions: 'x', budgets: [] }),
      JSON.stringify({
        transactions: [{ id: '', description: 'Quebrado', amount: 10, type: 'income', categoryId: 'salary', date: '2026-11-01' }],
        budgets: [],
      }),
      JSON.stringify({
        transactions: [{ id: 'ok', description: 'Zero', amount: 0, type: 'income', categoryId: 'salary', date: '2026-11-01' }],
        budgets: [],
      }),
      JSON.stringify({ transactions: [], budgets: [{ categoryId: 'food', limit: -5 }] }),
      JSON.stringify({
        transactions: [{ id: 'ok', description: 'Data', amount: 10, type: 'income', categoryId: 'salary', date: '2026-02-31' }],
        budgets: [],
      }),
    ];

    for (const raw of broken) {
      const data = loadFinanceData(memoryStorage({ [FINANCE_STORAGE_KEY]: raw }), now);
      expect(data.transactions.some((item) => item.id.startsWith('seed-'))).toBe(true);
    }
  });

  it('grava o painel e ignora falha do navegador', () => {
    const storage = memoryStorage();
    saveFinanceData(storage, { transactions: [], budgets: [] });
    expect(storage.dump()[FINANCE_STORAGE_KEY]).toBe(JSON.stringify({ transactions: [], budgets: [] }));

    const failing: StorageLike = {
      getItem: () => {
        throw new Error('bloqueado');
      },
      setItem: () => {
        throw new Error('cheio');
      },
    };
    expect(loadFinanceData(failing, now).transactions.length).toBeGreaterThan(0);
    expect(() => saveFinanceData(failing, { transactions: [], budgets: [] })).not.toThrow();
    expect(() => persistTheme(failing, 'dark')).not.toThrow();
  });

  it('lembra o tema e usa o esquema do sistema quando não há escolha', () => {
    expect(readTheme(memoryStorage(), true)).toBe('dark');
    expect(readTheme(memoryStorage(), false)).toBe('light');
    expect(readTheme(memoryStorage({ [THEME_STORAGE_KEY]: 'sepia' }), true)).toBe('dark');
    expect(readTheme(memoryStorage({ [THEME_STORAGE_KEY]: 'sepia' }), false)).toBe('light');

    const saved = memoryStorage({ [THEME_STORAGE_KEY]: 'light' });
    expect(readTheme(saved, true)).toBe('light');
    persistTheme(saved, 'dark');
    expect(readTheme(saved, false)).toBe('dark');

    document.documentElement.classList.remove('dark');
    applyTheme('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(document.documentElement.style.colorScheme).toBe('dark');
    applyTheme('light');
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(document.documentElement.style.colorScheme).toBe('light');
  });
});

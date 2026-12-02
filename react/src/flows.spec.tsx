import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import {
  FINANCE_STORAGE_KEY,
  THEME_STORAGE_KEY,
  currentMonth,
  formatBRL,
  formatDay,
  formatMonthLabel,
  formatSigned,
  shiftMonth,
  transactionCountLabel,
  type FinanceData,
  type Transaction,
} from './lib/finance';
import { routes } from './router';
import { useFinance } from './state/FinanceContext';

vi.mock('chart.js', async () => {
  const actual = await vi.importActual<typeof import('chart.js')>('chart.js');

  class Chart {
    static register(): void {}
    static defaults = actual.Chart.defaults;
    destroy(): void {}
    constructor() {}
  }

  return { ...actual, Chart: Chart as unknown as typeof actual.Chart };
});

const month = currentMonth();
const previous = shiftMonth(month, -1);
const next = shiftMonth(month, 1);

function money(value: number): string {
  return formatBRL(value).replace(/\s+/g, ' ');
}

function signed(type: Transaction['type'], amount: number): string {
  return formatSigned(type, amount).replace(/\s+/g, ' ');
}

function sampleData(extra: Transaction[] = []): FinanceData {
  return {
    transactions: [
      { id: 'sal', description: 'Salário', amount: 5000, type: 'income', categoryId: 'salary', date: `${month}-05` },
      { id: 'rent', description: 'Aluguel', amount: 2000, type: 'expense', categoryId: 'housing', date: `${month}-06` },
      { id: 'market', description: 'Feira', amount: 120.5, type: 'expense', categoryId: 'food', date: `${month}-10` },
      ...extra,
    ],
    budgets: [
      { categoryId: 'housing', limit: 2500 },
      { categoryId: 'food', limit: 100 },
    ],
  };
}

function manyExpenses(): FinanceData {
  return {
    transactions: Array.from({ length: 6 }, (_, index) => ({
      id: `item-${index}`,
      description: `Item ${index}`,
      amount: 10 + index,
      type: 'expense' as const,
      categoryId: 'food',
      date: `${month}-${String(index + 1).padStart(2, '0')}`,
    })),
    budgets: [],
  };
}

function mount(options?: { data?: FinanceData | 'seed' | 'corrupt'; path?: string }) {
  localStorage.clear();
  const data = options?.data ?? sampleData();
  if (data === 'corrupt') localStorage.setItem(FINANCE_STORAGE_KEY, '{nao');
  else if (data !== 'seed') localStorage.setItem(FINANCE_STORAGE_KEY, JSON.stringify(data));
  localStorage.setItem(THEME_STORAGE_KEY, 'light');
  const memory = createMemoryRouter(routes, { initialEntries: [options?.path ?? '/'] });
  render(<App router={memory} />);
  return memory;
}

function stored(): FinanceData {
  return JSON.parse(localStorage.getItem(FINANCE_STORAGE_KEY) ?? '{}') as FinanceData;
}

function card(name: string): HTMLElement {
  const heading = screen.getByRole('heading', { name, level: 3 });
  const item = heading.closest('li');
  if (!item) throw new Error(`Sem o card ${name}`);
  return item;
}

function newTransactionButton(): HTMLElement {
  const button = screen.getAllByRole('button', { name: 'Novo lançamento' })[0];
  if (!button) throw new Error('Sem botão de novo lançamento');
  return button;
}

beforeEach(() => {
  localStorage.clear();
  document.documentElement.classList.remove('dark');
  document.documentElement.style.colorScheme = 'light';
});

afterEach(() => {
  cleanup();
});

describe('painel', () => {
  it('mostra saldo, gastos e os lançamentos do mês', () => {
    mount();

    expect(screen.getByRole('heading', { name: 'Painel' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ir para o conteúdo' })).toHaveAttribute('href', '#conteudo');
    expect(screen.getByRole('group', { name: 'Mês exibido' })).toBeInTheDocument();
    expect(screen.getByText(`Um retrato de ${formatMonthLabel(month)}.`)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Mês atual' })).not.toBeInTheDocument();
    const summary = screen.getByRole('region', { name: 'Resumo do mês' });
    expect(within(summary).getByText(money(2879.5))).toBeInTheDocument();
    expect(within(summary).getByText(money(5000))).toBeInTheDocument();
    expect(within(summary).getByText(money(2120.5))).toBeInTheDocument();
    expect(screen.getByText('Receitas menos despesas.')).toBeInTheDocument();
    expect(screen.getByText('Salário')).toBeInTheDocument();
    expect(screen.getByText('Aluguel')).toBeInTheDocument();
    expect(screen.getByText('Feira')).toBeInTheDocument();
    expect(screen.getByText(signed('income', 5000))).toBeInTheDocument();
    expect(screen.getByText(signed('expense', 2000))).toBeInTheDocument();
    expect(screen.getByText(`Moradia · ${formatDay(`${month}-06`)}`)).toBeInTheDocument();
    expect(screen.getByText('121%')).toBeInTheDocument();
    expect(screen.getByText('80%')).toBeInTheDocument();
    expect(screen.getAllByText('Sem meta')).toHaveLength(6);
    expect(screen.getByRole('progressbar', { name: 'Progresso de Alimentação' })).toHaveAttribute('aria-valuenow', '100');
    expect(screen.getByRole('progressbar', { name: 'Progresso de Moradia' })).toHaveAttribute('aria-valuenow', '80');

    const category = screen.getByRole('heading', { name: 'Por categoria' }).closest('article');
    if (!category) throw new Error('Sem o card de categorias');
    expect(within(category).getByText(money(2000))).toBeInTheDocument();
    expect(within(category).getByText(money(120.5))).toBeInTheDocument();
    expect(screen.getByRole('table', { name: 'Evolução de receitas e despesas' })).toBeInTheDocument();
    expect(within(screen.getByRole('table', { name: 'Evolução de receitas e despesas' })).getAllByRole('row')).toHaveLength(7);
    expect(document.querySelector('canvas[aria-label="Gráfico de despesas por categoria"]')).toBeTruthy();
    expect(document.querySelector('canvas[aria-label="Gráfico de evolução de receitas e despesas"]')).toBeTruthy();
  });

  it('esconde o lançamento mais antigo no painel e mostra todos na lista', async () => {
    const user = userEvent.setup();
    mount({ data: manyExpenses() });

    expect(screen.getByText('Item 5')).toBeInTheDocument();
    expect(screen.queryByText('Item 0')).not.toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'Ver todos' }));

    expect(screen.getByRole('heading', { name: 'Lançamentos' })).toBeInTheDocument();
    expect(screen.getByText('Item 0')).toBeInTheDocument();
    expect(screen.getByText(`${transactionCountLabel(6)} em ${formatMonthLabel(month)}.`)).toBeInTheDocument();
  });

  it('avança para um mês vazio e volta ao mês atual', async () => {
    const user = userEvent.setup();
    mount();

    await user.click(screen.getByRole('button', { name: 'Próximo mês' }));

    expect(screen.getByText(`Um retrato de ${formatMonthLabel(next)}.`)).toBeInTheDocument();
    expect(screen.getByText('Sem despesas neste mês.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Nada por aqui' })).toBeInTheDocument();
    expect(screen.getByText(`Nenhum lançamento em ${formatMonthLabel(next)}.`)).toBeInTheDocument();
    expect(screen.queryByText('Salário')).not.toBeInTheDocument();
    expect(document.querySelector('canvas[aria-label="Gráfico de despesas por categoria"]')).toBeNull();

    await user.click(newTransactionButton());
    expect(await screen.findByRole('heading', { name: 'Novo lançamento' })).toBeInTheDocument();
    expect(screen.getByLabelText('Data')).toHaveValue(`${next}-15`);
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    await user.click(screen.getByRole('button', { name: 'Mês atual' }));
    expect(screen.getByText('Salário')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Mês atual' })).not.toBeInTheDocument();
  });

  it('abre o mês anterior quando existe lançamento', async () => {
    const user = userEvent.setup();
    mount({
      data: sampleData([
        { id: 'bonus', description: 'Bônus', amount: 300, type: 'income', categoryId: 'freelance', date: `${previous}-12` },
      ]),
    });

    expect(screen.queryByText('Bônus')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Mês anterior' }));

    expect(screen.getByText(`Um retrato de ${formatMonthLabel(previous)}.`)).toBeInTheDocument();
    expect(screen.getByText('Bônus')).toBeInTheDocument();
    expect(screen.queryByText('Salário')).not.toBeInTheDocument();
    expect(screen.getAllByText(money(300)).length).toBeGreaterThan(0);
    expect(screen.getByText('Receitas menos despesas.')).toBeInTheDocument();
  });

  it('recusa descrição, valor e data inválidos', async () => {
    const user = userEvent.setup();
    mount();

    await user.click(newTransactionButton());
    expect(await screen.findByRole('heading', { name: 'Novo lançamento' })).toBeInTheDocument();
    expect(screen.getByText('O lançamento aparece no mês da data escolhida.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    expect(screen.getByText('Informe uma descrição.')).toBeInTheDocument();
    expect(screen.getByText('Informe um valor maior que zero.')).toBeInTheDocument();
    expect(screen.queryByText('Informe uma data válida.')).not.toBeInTheDocument();
    expect(screen.queryByText('Escolha uma categoria.')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Descrição')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText('Valor')).toHaveAttribute('aria-invalid', 'true');

    await user.type(screen.getByLabelText('Descrição'), '   ');
    await user.type(screen.getByLabelText('Valor'), '0');
    fireEvent.change(screen.getByLabelText('Data'), { target: { value: '' } });
    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    expect(screen.getByText('Informe uma descrição.')).toBeInTheDocument();
    expect(screen.getByText('Informe um valor maior que zero.')).toBeInTheDocument();
    expect(screen.getByText('Informe uma data válida.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Novo lançamento' })).toBeInTheDocument();
    expect(stored().transactions.some((item) => item.description.trim() === '')).toBe(false);
  });

  it('troca o tipo, ajusta a categoria e grava uma receita', async () => {
    const user = userEvent.setup();
    mount();

    await user.click(newTransactionButton());
    const select = (await screen.findByLabelText('Categoria')) as HTMLSelectElement;
    expect(select.value).toBe('food');

    await user.click(screen.getByRole('button', { name: 'Receita' }));
    expect(select.value).toBe('salary');
    expect([...select.options].map((option) => option.text)).toEqual([
      'Salário',
      'Freelance',
      'Investimentos',
      'Outras receitas',
    ]);
    expect([...select.options].map((option) => option.text)).not.toContain('Moradia');

    await user.click(screen.getByRole('button', { name: 'Despesa' }));
    expect(select.value).toBe('housing');
    expect([...select.options].map((option) => option.text)).toContain('Alimentação');
    expect([...select.options].map((option) => option.text)).not.toContain('Salário');

    await user.click(screen.getByRole('button', { name: 'Receita' }));
    await user.type(screen.getByLabelText('Descrição'), 'Freelance extra');
    await user.type(screen.getByLabelText('Valor'), '800');
    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    expect(screen.queryByRole('heading', { name: 'Novo lançamento' })).not.toBeInTheDocument();
    expect(screen.getByText('Freelance extra')).toBeInTheDocument();
    expect(screen.getByText(signed('income', 800))).toBeInTheDocument();
    const summary = screen.getByRole('region', { name: 'Resumo do mês' });
    expect(within(summary).getByText(money(5800))).toBeInTheDocument();
    expect(within(summary).getByText(money(3679.5))).toBeInTheDocument();
    expect(stored().transactions).toContainEqual(
      expect.objectContaining({ description: 'Freelance extra', amount: 800, type: 'income', categoryId: 'salary' }),
    );
  });

  it('lança uma despesa em outro mês e grava no navegador', async () => {
    const user = userEvent.setup();
    mount();

    await user.click(newTransactionButton());
    await screen.findByRole('heading', { name: 'Novo lançamento' });
    await user.type(screen.getByLabelText('Descrição'), 'Café');
    await user.type(screen.getByLabelText('Valor'), '15,50');
    fireEvent.change(screen.getByLabelText('Data'), { target: { value: `${previous}-20` } });
    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    expect(screen.getByText(`Um retrato de ${formatMonthLabel(previous)}.`)).toBeInTheDocument();
    expect(screen.getByText('Café')).toBeInTheDocument();
    expect(screen.getByText(signed('expense', 15.5))).toBeInTheDocument();
    expect(screen.queryByText('Salário')).not.toBeInTheDocument();
    expect(screen.getByText('As despesas passaram as receitas.')).toBeInTheDocument();
    expect(screen.getByText(money(-15.5))).toBeInTheDocument();
    expect(stored().transactions).toContainEqual(
      expect.objectContaining({
        description: 'Café',
        amount: 15.5,
        type: 'expense',
        categoryId: 'food',
        date: `${previous}-20`,
      }),
    );
  });

  it('descarta o rascunho ao fechar ou cancelar', async () => {
    const user = userEvent.setup();
    mount();

    await user.click(newTransactionButton());
    await user.type(await screen.findByLabelText('Descrição'), 'Rascunho');
    await user.click(screen.getByRole('button', { name: 'Fechar' }));
    expect(screen.queryByText('Rascunho')).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Novo lançamento' })).not.toBeInTheDocument();

    await user.click(newTransactionButton());
    await user.type(await screen.findByLabelText('Descrição'), 'Outro rascunho');
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByText('Outro rascunho')).not.toBeInTheDocument();
    expect(screen.getByText('Salário')).toBeInTheDocument();
    expect(stored().transactions.map((item) => item.description)).toEqual(['Salário', 'Aluguel', 'Feira']);
  });

  it('edita a descrição e mantém o valor', async () => {
    const user = userEvent.setup();
    mount();

    await user.click(screen.getByRole('button', { name: 'Editar Aluguel' }));
    expect(await screen.findByRole('heading', { name: 'Editar lançamento' })).toBeInTheDocument();
    expect(screen.getByLabelText('Descrição')).toHaveValue('Aluguel');
    expect(screen.getByLabelText('Valor')).toHaveValue('2.000,00');
    expect(screen.getByLabelText('Data')).toHaveValue(`${month}-06`);
    const select = screen.getByLabelText('Categoria') as HTMLSelectElement;
    expect(select.value).toBe('housing');

    await user.clear(screen.getByLabelText('Descrição'));
    await user.type(screen.getByLabelText('Descrição'), 'Aluguel atualizado');
    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    expect(screen.getByText('Aluguel atualizado')).toBeInTheDocument();
    expect(screen.queryByText('Aluguel')).not.toBeInTheDocument();
    expect(screen.getByText(signed('expense', 2000))).toBeInTheDocument();
    expect(stored().transactions).toContainEqual(
      expect.objectContaining({ id: 'rent', description: 'Aluguel atualizado', amount: 2000 }),
    );
  });

  it('pede confirmação e deixa o lançamento se a pessoa desistir', async () => {
    const user = userEvent.setup();
    mount();

    await user.click(screen.getByRole('button', { name: 'Excluir Aluguel' }));
    expect(await screen.findByRole('heading', { name: 'Excluir “Aluguel”?' })).toBeInTheDocument();
    expect(screen.getByText('Essa ação não pode ser desfeita.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(screen.queryByRole('heading', { name: 'Excluir “Aluguel”?' })).not.toBeInTheDocument();
    expect(screen.getByText('Aluguel')).toBeInTheDocument();
    expect(stored().transactions.some((item) => item.id === 'rent')).toBe(true);
  });

  it('exclui o lançamento depois da confirmação', async () => {
    const user = userEvent.setup();
    mount();

    await user.click(screen.getByRole('button', { name: 'Excluir Feira' }));
    await screen.findByRole('heading', { name: 'Excluir “Feira”?' });
    await user.click(screen.getByRole('button', { name: 'Excluir' }));

    expect(screen.queryByText('Feira')).not.toBeInTheDocument();
    expect(screen.getByText('Aluguel')).toBeInTheDocument();
    const summary = screen.getByRole('region', { name: 'Resumo do mês' });
    expect(within(summary).getByText(money(3000))).toBeInTheDocument();
    expect(within(summary).getByText(money(2000))).toBeInTheDocument();
    expect(screen.queryByText('121%')).not.toBeInTheDocument();
    expect(stored().transactions.some((item) => item.id === 'market')).toBe(false);
  });

  it('mostra saldo negativo quando as despesas passam as receitas', () => {
    mount({
      data: {
        transactions: [
          { id: 'sal', description: 'Salário', amount: 100, type: 'income', categoryId: 'salary', date: `${month}-02` },
          { id: 'rent', description: 'Aluguel', amount: 250, type: 'expense', categoryId: 'housing', date: `${month}-03` },
        ],
        budgets: [{ categoryId: 'housing', limit: 200 }],
      },
    });

    const balance = screen.getByText('Saldo do mês').closest('article');
    expect(balance).toHaveClass('is-negative');
    expect(screen.getByText('As despesas passaram as receitas.')).toBeInTheDocument();
    expect(screen.getByText(money(-150))).toBeInTheDocument();
    expect(screen.getByText('125%')).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: 'Progresso de Moradia' })).toHaveAttribute('aria-valuenow', '100');
  });

  it('mostra categoria desconhecida como outros', () => {
    mount({
      data: {
        transactions: [
          { id: 'x', description: 'Mistério', amount: 40, type: 'expense', categoryId: 'desconhecida', date: `${month}-04` },
        ],
        budgets: [],
      },
    });

    expect(screen.getByText('Mistério')).toBeInTheDocument();
    expect(screen.getByText(`Categoria · ${formatDay(`${month}-04`)}`)).toBeInTheDocument();
    expect(screen.getAllByText('Outros').length).toBeGreaterThan(0);
    expect(within(screen.getByRole('region', { name: 'Resumo do mês' })).getByText(money(40))).toBeInTheDocument();
    expect(screen.getAllByText('Sem meta')).toHaveLength(8);
  });
});

describe('lançamentos', () => {
  it('busca por descrição e categoria e mostra a busca vazia', async () => {
    const user = userEvent.setup();
    mount();
    await user.click(screen.getAllByRole('link', { name: 'Lançamentos' })[0]!);

    expect(screen.getByRole('heading', { name: 'Lançamentos' })).toBeInTheDocument();
    expect(screen.getByText(`${transactionCountLabel(3)} em ${formatMonthLabel(month)}.`)).toBeInTheDocument();

    const search = screen.getByRole('searchbox', { name: 'Buscar por descrição ou categoria' });
    await user.type(search, 'feira');
    expect(screen.getByText('Feira')).toBeInTheDocument();
    expect(screen.queryByText('Aluguel')).not.toBeInTheDocument();
    expect(screen.getByText(`${transactionCountLabel(1)} em ${formatMonthLabel(month)}.`)).toBeInTheDocument();

    await user.clear(search);
    await user.type(search, 'MORADIA');
    expect(screen.getByText('Aluguel')).toBeInTheDocument();
    expect(screen.queryByText('Feira')).not.toBeInTheDocument();
    expect(screen.queryByText('Salário')).not.toBeInTheDocument();

    await user.clear(search);
    await user.type(search, '   ');
    expect(screen.getByText('Salário')).toBeInTheDocument();
    expect(screen.getByText('Feira')).toBeInTheDocument();

    await user.clear(search);
    await user.type(search, 'nada-a-ver');
    expect(screen.getByRole('heading', { name: 'Nada por aqui' })).toBeInTheDocument();
    expect(screen.getByText('Nenhum lançamento encontrado.')).toBeInTheDocument();
    expect(screen.queryByText('Salário')).not.toBeInTheDocument();
  });

  it('filtra receitas e despesas', async () => {
    const user = userEvent.setup();
    mount();
    await user.click(screen.getAllByRole('link', { name: 'Lançamentos' })[0]!);

    await user.click(screen.getByRole('tab', { name: 'Receitas' }));
    expect(screen.getByRole('tab', { name: 'Receitas' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'Todos' })).toHaveAttribute('aria-selected', 'false');
    expect(screen.getByText('Salário')).toBeInTheDocument();
    expect(screen.queryByText('Aluguel')).not.toBeInTheDocument();
    expect(screen.getByText(`${transactionCountLabel(1)} em ${formatMonthLabel(month)}.`)).toBeInTheDocument();

    await user.type(screen.getByRole('searchbox', { name: 'Buscar por descrição ou categoria' }), 'feira');
    expect(screen.getByText('Nenhum lançamento encontrado.')).toBeInTheDocument();

    await user.clear(screen.getByRole('searchbox', { name: 'Buscar por descrição ou categoria' }));
    await user.click(screen.getByRole('tab', { name: 'Despesas' }));
    expect(screen.getByText('Aluguel')).toBeInTheDocument();
    expect(screen.getByText('Feira')).toBeInTheDocument();
    expect(screen.queryByText('Salário')).not.toBeInTheDocument();
    expect(screen.getByText(`${transactionCountLabel(2)} em ${formatMonthLabel(month)}.`)).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Todos' }));
    expect(screen.getByText('Salário')).toBeInTheDocument();
    expect(screen.getByText(`${transactionCountLabel(3)} em ${formatMonthLabel(month)}.`)).toBeInTheDocument();
  });
});

describe('orçamentos', () => {
  it('avisa meta inválida, salva o limite e aceita deixar em branco', async () => {
    const user = userEvent.setup();
    mount();
    await user.click(screen.getByRole('link', { name: 'Ajustar metas' }));

    expect(screen.getByRole('heading', { name: 'Orçamentos' })).toBeInTheDocument();
    expect(screen.getByText(`Metas mensais por categoria. O progresso usa os gastos de ${formatMonthLabel(month)}.`)).toBeInTheDocument();
    expect(within(card('Alimentação')).getByText('Acima da meta')).toBeInTheDocument();
    expect(within(card('Moradia')).queryByText('Acima da meta')).not.toBeInTheDocument();
    expect(within(card('Alimentação')).getByText(money(120.5))).toBeInTheDocument();

    const food = card('Alimentação');
    const input = within(food).getByLabelText('Meta mensal');
    await user.clear(input);
    await user.type(input, '1,234');
    await user.click(within(food).getByRole('button', { name: 'Salvar' }));
    expect(within(card('Alimentação')).getByText('Informe uma meta válida ou deixe em branco.')).toBeInTheDocument();
    expect(within(card('Alimentação')).getByText('Acima da meta')).toBeInTheDocument();
    expect(stored().budgets).toContainEqual({ categoryId: 'food', limit: 100 });

    await user.clear(within(card('Alimentação')).getByLabelText('Meta mensal'));
    await user.type(within(card('Alimentação')).getByLabelText('Meta mensal'), '200,00');
    await user.click(within(card('Alimentação')).getByRole('button', { name: 'Salvar' }));
    expect(within(card('Alimentação')).getByText('Meta salva')).toBeInTheDocument();
    expect(within(card('Alimentação')).queryByText('Acima da meta')).not.toBeInTheDocument();
    expect(within(card('Alimentação')).getByText('60% da meta')).toBeInTheDocument();
    expect(within(card('Alimentação')).getByLabelText('Meta mensal')).toHaveValue('200,00');
    expect(stored().budgets).toContainEqual({ categoryId: 'food', limit: 200 });

    await user.clear(within(card('Alimentação')).getByLabelText('Meta mensal'));
    await user.click(within(card('Alimentação')).getByRole('button', { name: 'Salvar' }));
    expect(within(card('Alimentação')).getByText('sem meta definida')).toBeInTheDocument();
    expect(within(card('Alimentação')).getByText('Defina um limite mensal.')).toBeInTheDocument();
    expect(stored().budgets).toContainEqual({ categoryId: 'food', limit: 0 });
    expect(stored().budgets).toContainEqual({ categoryId: 'housing', limit: 2500 });
  });
});

describe('casca da aplicação', () => {
  it('alterna o tema e lembra a escolha', async () => {
    const user = userEvent.setup();
    mount();

    expect(screen.getByRole('button', { name: 'Ativar modo escuro' })).toHaveAttribute('aria-pressed', 'false');
    await user.click(screen.getByRole('button', { name: 'Ativar modo escuro' }));
    expect(document.documentElement).toHaveClass('dark');
    expect(document.documentElement).toHaveStyle({ colorScheme: 'dark' });
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
    expect(screen.getByRole('button', { name: 'Ativar modo claro' })).toHaveAttribute('aria-pressed', 'true');

    await user.click(screen.getByRole('button', { name: 'Ativar modo claro' }));
    expect(document.documentElement).not.toHaveClass('dark');
    expect(document.documentElement).toHaveStyle({ colorScheme: 'light' });
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
  });

  it('entra com o exemplo quando ainda não há dados', async () => {
    const user = userEvent.setup();
    mount({ data: 'seed' });

    expect(screen.queryByRole('heading', { name: 'Nada por aqui' })).not.toBeInTheDocument();
    expect(within(screen.getByRole('table', { name: 'Evolução de receitas e despesas' })).getAllByRole('row')).toHaveLength(7);
    expect(localStorage.getItem(FINANCE_STORAGE_KEY)).toContain('Pedido de comida');
    await user.click(screen.getAllByRole('link', { name: 'Lançamentos' })[0]!);
    expect(screen.getByText('Pedido de comida')).toBeInTheDocument();
    expect(screen.getByText('Salário')).toBeInTheDocument();
    expect(screen.getByText('Aluguel')).toBeInTheDocument();
  });

  it('recria o exemplo se o armazenamento está corrompido', async () => {
    const user = userEvent.setup();
    mount({ data: 'corrupt' });

    const raw = localStorage.getItem(FINANCE_STORAGE_KEY);
    expect(raw).toContain('Salário');
    expect(() => JSON.parse(raw ?? '')).not.toThrow();
    await user.click(screen.getAllByRole('link', { name: 'Lançamentos' })[0]!);
    expect(screen.getByText('Pedido de comida')).toBeInTheDocument();
  });

  it('manda rota desconhecida de volta ao painel', async () => {
    const memory = mount({ path: '/relatorio-inexistente' });
    expect(await screen.findByRole('heading', { name: 'Painel' })).toBeInTheDocument();
    expect(memory.state.location.pathname).toBe('/');
  });

  it('reclama se o estado é usado fora do provider', () => {
    function Orphan() {
      useFinance();
      return null;
    }

    expect(() => render(<Orphan />)).toThrow('useFinance precisa do FinanceProvider');
  });
});

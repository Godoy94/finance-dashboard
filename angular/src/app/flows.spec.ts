import { provideLocationMocks } from '@angular/common/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './app';
import { routes } from './app.routes';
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
} from './core/finance';

vi.mock('chart.js', () => {
  class Chart {
    static register(): void {}
    static defaults = { font: { family: '' } };
    destroy(): void {}
    constructor() {}
  }

  return {
    Chart,
    ArcElement: class ArcElement {},
    CategoryScale: class CategoryScale {},
    DoughnutController: class DoughnutController {},
    Filler: class Filler {},
    Legend: class Legend {},
    LinearScale: class LinearScale {},
    LineController: class LineController {},
    LineElement: class LineElement {},
    PointElement: class PointElement {},
    Tooltip: class Tooltip {},
  };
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

function root(fixture: ComponentFixture<App>): HTMLElement {
  return fixture.nativeElement as HTMLElement;
}

function plain(value: string | null | undefined): string {
  return (value ?? '').replace(/\s+/g, ' ').trim();
}

function textOf(fixture: ComponentFixture<App>): string {
  return plain(root(fixture).textContent);
}

function exactCount(fixture: ComponentFixture<App>, text: string, scope?: ParentNode): number {
  const walker = document.createTreeWalker(scope ?? root(fixture), NodeFilter.SHOW_TEXT);
  let count = 0;
  let node = walker.nextNode();
  while (node) {
    if (plain(node.textContent) === text) count += 1;
    node = walker.nextNode();
  }
  return count;
}

function hasExact(fixture: ComponentFixture<App>, text: string): boolean {
  return exactCount(fixture, text) > 0;
}

function regionText(fixture: ComponentFixture<App>, label: string): string {
  const region = root(fixture).querySelector(`[aria-label="${label}"]`);
  if (!region) throw new Error(`Sem a região ${label}`);
  return plain(region.textContent);
}

function card(fixture: ComponentFixture<App>, title: string): HTMLElement {
  const heading = [...root(fixture).querySelectorAll('h3')].find((node) => plain(node.textContent) === title);
  const item = heading?.closest('li');
  if (!item) throw new Error(`Sem o card ${title}`);
  return item as HTMLElement;
}

function findControl(scope: ParentNode, name: string): HTMLElement | undefined {
  return [...scope.querySelectorAll('button, a')].find((element) => {
    const label = element.getAttribute('aria-label') ?? '';
    return label === name || plain(element.textContent) === name;
  }) as HTMLElement | undefined;
}

async function press(fixture: ComponentFixture<App>, name: string, scope?: ParentNode): Promise<void> {
  const target = findControl(scope ?? root(fixture), name);
  if (!target) throw new Error(`Não achei "${name}"`);
  target.click();
  await fixture.whenStable();
}

function setField(input: Element | null, value: string): void {
  if (!(input instanceof HTMLInputElement) && !(input instanceof HTMLSelectElement)) throw new Error('Campo ausente');
  input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

function field(fixture: ComponentFixture<App>, id: string): HTMLInputElement {
  const input = root(fixture).querySelector(`#${id}`);
  if (!(input instanceof HTMLInputElement)) throw new Error(`Sem o campo ${id}`);
  return input;
}

function stored(): FinanceData {
  return JSON.parse(localStorage.getItem(FINANCE_STORAGE_KEY) ?? '{}') as FinanceData;
}

async function mount(options?: { data?: FinanceData | 'seed' | 'corrupt' }): Promise<ComponentFixture<App>> {
  localStorage.clear();
  document.documentElement.classList.remove('dark');
  document.documentElement.style.colorScheme = 'light';
  const data = options?.data ?? sampleData();
  if (data === 'corrupt') localStorage.setItem(FINANCE_STORAGE_KEY, '{nao');
  else if (data !== 'seed') localStorage.setItem(FINANCE_STORAGE_KEY, JSON.stringify(data));
  localStorage.setItem(THEME_STORAGE_KEY, 'light');

  const fixture = TestBed.createComponent(App);
  await TestBed.inject(Router).navigateByUrl('/');
  await fixture.whenStable();
  return fixture;
}

beforeEach(async () => {
  await TestBed.configureTestingModule({
    imports: [App],
    providers: [provideRouter(routes), provideLocationMocks()],
  }).compileComponents();
});

afterEach(() => {
  document.documentElement.classList.remove('dark');
});

describe('painel', () => {
  it('mostra saldo, gastos e os lançamentos do mês', async () => {
    const fixture = await mount();

    expect(textOf(fixture)).toContain('Painel');
    expect(textOf(fixture)).toContain(`Um retrato de ${formatMonthLabel(month)}.`);
    expect(findControl(root(fixture), 'Mês atual')).toBeUndefined();
    expect(root(fixture).querySelector('a[href="#conteudo"]')).toBeTruthy();
    expect(root(fixture).querySelector('[aria-label="Mês exibido"]')).toBeTruthy();
    expect(regionText(fixture, 'Resumo do mês')).toContain(money(2879.5));
    expect(regionText(fixture, 'Resumo do mês')).toContain(money(5000));
    expect(regionText(fixture, 'Resumo do mês')).toContain(money(2120.5));
    expect(textOf(fixture)).toContain('Receitas menos despesas.');
    expect(hasExact(fixture, 'Salário')).toBe(true);
    expect(hasExact(fixture, 'Aluguel')).toBe(true);
    expect(hasExact(fixture, 'Feira')).toBe(true);
    expect(textOf(fixture)).toContain(signed('income', 5000));
    expect(textOf(fixture)).toContain(signed('expense', 2000));
    expect(hasExact(fixture, `Moradia · ${formatDay(`${month}-06`)}`)).toBe(true);
    expect(hasExact(fixture, '121%')).toBe(true);
    expect(hasExact(fixture, '80%')).toBe(true);
    expect(exactCount(fixture, 'Sem meta')).toBe(6);
    expect(root(fixture).querySelector('[aria-label="Progresso de Alimentação"]')?.getAttribute('aria-valuenow')).toBe('100');
    expect(root(fixture).querySelector('[aria-label="Progresso de Moradia"]')?.getAttribute('aria-valuenow')).toBe('80');
    expect(root(fixture).querySelector('canvas[aria-label="Gráfico de despesas por categoria"]')).toBeTruthy();
    expect(root(fixture).querySelector('canvas[aria-label="Gráfico de evolução de receitas e despesas"]')).toBeTruthy();
    expect(root(fixture).querySelectorAll('table tr').length).toBe(7);
  });

  it('esconde o lançamento mais antigo no painel e mostra todos na lista', async () => {
    const fixture = await mount({ data: manyExpenses() });

    expect(hasExact(fixture, 'Item 5')).toBe(true);
    expect(hasExact(fixture, 'Item 0')).toBe(false);
    await press(fixture, 'Ver todos');

    expect(textOf(fixture)).toContain('Lançamentos');
    expect(hasExact(fixture, 'Item 0')).toBe(true);
    expect(textOf(fixture)).toContain(`${transactionCountLabel(6)} em ${formatMonthLabel(month)}.`);
  });

  it('avança para um mês vazio e volta ao mês atual', async () => {
    const fixture = await mount();
    await press(fixture, 'Próximo mês');

    expect(textOf(fixture)).toContain(`Um retrato de ${formatMonthLabel(next)}.`);
    expect(textOf(fixture)).toContain('Sem despesas neste mês.');
    expect(textOf(fixture)).toContain('Nada por aqui');
    expect(textOf(fixture)).toContain(`Nenhum lançamento em ${formatMonthLabel(next)}.`);
    expect(hasExact(fixture, 'Salário')).toBe(false);
    expect(root(fixture).querySelector('canvas[aria-label="Gráfico de despesas por categoria"]')).toBeNull();

    await press(fixture, 'Novo lançamento');
    expect(textOf(fixture)).toContain('Novo lançamento');
    expect(field(fixture, 'data').value).toBe(`${next}-15`);
    await press(fixture, 'Cancelar');
    await press(fixture, 'Mês atual');

    expect(hasExact(fixture, 'Salário')).toBe(true);
    expect(findControl(root(fixture), 'Mês atual')).toBeUndefined();
  });

  it('abre o mês anterior quando existe lançamento', async () => {
    const fixture = await mount({
      data: sampleData([
        { id: 'bonus', description: 'Bônus', amount: 300, type: 'income', categoryId: 'freelance', date: `${previous}-12` },
      ]),
    });

    expect(hasExact(fixture, 'Bônus')).toBe(false);
    await press(fixture, 'Mês anterior');
    expect(textOf(fixture)).toContain(`Um retrato de ${formatMonthLabel(previous)}.`);
    expect(hasExact(fixture, 'Bônus')).toBe(true);
    expect(hasExact(fixture, 'Salário')).toBe(false);
    expect(regionText(fixture, 'Resumo do mês')).toContain(money(300));
    expect(textOf(fixture)).toContain('Receitas menos despesas.');
  });

  it('recusa descrição, valor e data inválidos', async () => {
    const fixture = await mount();
    await press(fixture, 'Novo lançamento');
    expect(textOf(fixture)).toContain('O lançamento aparece no mês da data escolhida.');
    await press(fixture, 'Salvar');

    expect(textOf(fixture)).toContain('Informe uma descrição.');
    expect(textOf(fixture)).toContain('Informe um valor maior que zero.');
    expect(textOf(fixture)).not.toContain('Informe uma data válida.');
    expect(textOf(fixture)).not.toContain('Escolha uma categoria.');
    expect(field(fixture, 'descricao').getAttribute('aria-invalid')).toBe('true');
    expect(field(fixture, 'valor').getAttribute('aria-invalid')).toBe('true');

    setField(field(fixture, 'descricao'), '   ');
    setField(field(fixture, 'valor'), '0');
    setField(field(fixture, 'data'), '');
    await press(fixture, 'Salvar');

    expect(textOf(fixture)).toContain('Informe uma descrição.');
    expect(textOf(fixture)).toContain('Informe um valor maior que zero.');
    expect(textOf(fixture)).toContain('Informe uma data válida.');
    expect(textOf(fixture)).toContain('Novo lançamento');
    expect(stored().transactions.some((item) => item.description.trim() === '')).toBe(false);
  });

  it('troca o tipo, ajusta a categoria e grava uma receita', async () => {
    const fixture = await mount();
    await press(fixture, 'Novo lançamento');
    const select = root(fixture).querySelector('#categoria');
    if (!(select instanceof HTMLSelectElement)) throw new Error('Sem a categoria');
    expect(select.value).toBe('housing');

    await press(fixture, 'Receita');
    expect(select.value).toBe('salary');
    expect([...select.options].map((option) => option.text.trim())).toEqual([
      'Salário',
      'Freelance',
      'Investimentos',
      'Outras receitas',
    ]);

    await press(fixture, 'Despesa');
    expect(select.value).toBe('housing');
    expect([...select.options].map((option) => option.text.trim())).toContain('Alimentação');
    expect([...select.options].map((option) => option.text.trim())).not.toContain('Salário');

    await press(fixture, 'Receita');
    setField(field(fixture, 'descricao'), 'Freelance extra');
    setField(field(fixture, 'valor'), '800');
    await press(fixture, 'Salvar');

    expect(textOf(fixture)).not.toContain('O lançamento aparece no mês da data escolhida.');
    expect(hasExact(fixture, 'Freelance extra')).toBe(true);
    expect(textOf(fixture)).toContain(signed('income', 800));
    expect(regionText(fixture, 'Resumo do mês')).toContain(money(5800));
    expect(regionText(fixture, 'Resumo do mês')).toContain(money(3679.5));
    expect(stored().transactions).toContainEqual(
      expect.objectContaining({ description: 'Freelance extra', amount: 800, type: 'income', categoryId: 'salary' }),
    );
  });

  it('lança uma despesa em outro mês e grava no navegador', async () => {
    const fixture = await mount();
    await press(fixture, 'Novo lançamento');
    setField(field(fixture, 'descricao'), 'Café');
    setField(field(fixture, 'valor'), '15,50');
    setField(field(fixture, 'data'), `${previous}-20`);
    await press(fixture, 'Salvar');

    expect(textOf(fixture)).toContain(`Um retrato de ${formatMonthLabel(previous)}.`);
    expect(hasExact(fixture, 'Café')).toBe(true);
    expect(textOf(fixture)).toContain(signed('expense', 15.5));
    expect(hasExact(fixture, 'Salário')).toBe(false);
    expect(textOf(fixture)).toContain('As despesas passaram as receitas.');
    expect(regionText(fixture, 'Resumo do mês')).toContain(money(-15.5));
    expect(stored().transactions).toContainEqual(
      expect.objectContaining({
        description: 'Café',
        amount: 15.5,
        type: 'expense',
        categoryId: 'housing',
        date: `${previous}-20`,
      }),
    );
  });

  it('descarta o rascunho ao fechar ou cancelar', async () => {
    const fixture = await mount();
    await press(fixture, 'Novo lançamento');
    setField(field(fixture, 'descricao'), 'Rascunho');
    await press(fixture, 'Fechar');
    expect(textOf(fixture)).not.toContain('Rascunho');

    await press(fixture, 'Novo lançamento');
    setField(field(fixture, 'descricao'), 'Outro rascunho');
    await press(fixture, 'Cancelar');
    expect(textOf(fixture)).not.toContain('Outro rascunho');
    expect(hasExact(fixture, 'Salário')).toBe(true);
    expect(stored().transactions.map((item) => item.description)).toEqual(['Salário', 'Aluguel', 'Feira']);
  });

  it('edita a descrição e mantém o valor', async () => {
    const fixture = await mount();
    await press(fixture, 'Editar Aluguel');

    expect(textOf(fixture)).toContain('Editar lançamento');
    expect(field(fixture, 'descricao').value).toBe('Aluguel');
    expect(field(fixture, 'valor').value).toBe('2.000,00');
    expect(field(fixture, 'data').value).toBe(`${month}-06`);
    const select = root(fixture).querySelector('#categoria');
    if (!(select instanceof HTMLSelectElement)) throw new Error('Sem a categoria');
    expect(select.value).toBe('housing');

    setField(field(fixture, 'descricao'), 'Aluguel atualizado');
    await press(fixture, 'Salvar');

    expect(hasExact(fixture, 'Aluguel atualizado')).toBe(true);
    expect(hasExact(fixture, 'Aluguel')).toBe(false);
    expect(textOf(fixture)).toContain(signed('expense', 2000));
    expect(stored().transactions).toContainEqual(
      expect.objectContaining({ id: 'rent', description: 'Aluguel atualizado', amount: 2000 }),
    );
  });

  it('pede confirmação e deixa o lançamento se a pessoa desistir', async () => {
    const fixture = await mount();
    await press(fixture, 'Excluir Aluguel');

    expect(textOf(fixture)).toContain('Excluir “Aluguel”?');
    expect(textOf(fixture)).toContain('Essa ação não pode ser desfeita.');
    await press(fixture, 'Cancelar');

    expect(textOf(fixture)).not.toContain('Excluir “Aluguel”?');
    expect(hasExact(fixture, 'Aluguel')).toBe(true);
    expect(stored().transactions.some((item) => item.id === 'rent')).toBe(true);
  });

  it('exclui o lançamento depois da confirmação', async () => {
    const fixture = await mount();
    await press(fixture, 'Excluir Feira');
    await press(fixture, 'Excluir');

    expect(hasExact(fixture, 'Feira')).toBe(false);
    expect(hasExact(fixture, 'Aluguel')).toBe(true);
    expect(regionText(fixture, 'Resumo do mês')).toContain(money(3000));
    expect(regionText(fixture, 'Resumo do mês')).toContain(money(2000));
    expect(hasExact(fixture, '121%')).toBe(false);
    expect(stored().transactions.some((item) => item.id === 'market')).toBe(false);
  });

  it('mostra saldo negativo quando as despesas passam as receitas', async () => {
    const fixture = await mount({
      data: {
        transactions: [
          { id: 'sal', description: 'Salário', amount: 100, type: 'income', categoryId: 'salary', date: `${month}-02` },
          { id: 'rent', description: 'Aluguel', amount: 250, type: 'expense', categoryId: 'housing', date: `${month}-03` },
        ],
        budgets: [{ categoryId: 'housing', limit: 200 }],
      },
    });

    const article = [...root(fixture).querySelectorAll('article')].find((node) => node.textContent?.includes('Saldo do mês'));
    expect(article?.classList.contains('is-negative')).toBe(true);
    expect(textOf(fixture)).toContain('As despesas passaram as receitas.');
    expect(regionText(fixture, 'Resumo do mês')).toContain(money(-150));
    expect(hasExact(fixture, '125%')).toBe(true);
    expect(root(fixture).querySelector('[aria-label="Progresso de Moradia"]')?.getAttribute('aria-valuenow')).toBe('100');
  });

  it('mostra categoria desconhecida como outros', async () => {
    const fixture = await mount({
      data: {
        transactions: [
          { id: 'x', description: 'Mistério', amount: 40, type: 'expense', categoryId: 'desconhecida', date: `${month}-04` },
        ],
        budgets: [],
      },
    });

    expect(hasExact(fixture, 'Mistério')).toBe(true);
    expect(hasExact(fixture, `Categoria · ${formatDay(`${month}-04`)}`)).toBe(true);
    expect(hasExact(fixture, 'Outros')).toBe(true);
    expect(regionText(fixture, 'Resumo do mês')).toContain(money(40));
    expect(exactCount(fixture, 'Sem meta')).toBe(8);
  });
});

describe('lançamentos', () => {
  it('busca por descrição e categoria e mostra a busca vazia', async () => {
    const fixture = await mount();
    await press(fixture, 'Lançamentos');

    expect(textOf(fixture)).toContain(`${transactionCountLabel(3)} em ${formatMonthLabel(month)}.`);
    const search = root(fixture).querySelector('input[type="search"]');
    setField(search, 'feira');
    await fixture.whenStable();
    expect(hasExact(fixture, 'Feira')).toBe(true);
    expect(hasExact(fixture, 'Aluguel')).toBe(false);
    expect(textOf(fixture)).toContain(`${transactionCountLabel(1)} em ${formatMonthLabel(month)}.`);

    setField(search, 'MORADIA');
    await fixture.whenStable();
    expect(hasExact(fixture, 'Aluguel')).toBe(true);
    expect(hasExact(fixture, 'Feira')).toBe(false);
    expect(hasExact(fixture, 'Salário')).toBe(false);

    setField(search, '   ');
    await fixture.whenStable();
    expect(hasExact(fixture, 'Salário')).toBe(true);
    expect(hasExact(fixture, 'Feira')).toBe(true);

    setField(search, 'nada-a-ver');
    await fixture.whenStable();
    expect(textOf(fixture)).toContain('Nada por aqui');
    expect(textOf(fixture)).toContain('Nenhum lançamento encontrado.');
    expect(hasExact(fixture, 'Salário')).toBe(false);
  });

  it('filtra receitas e despesas', async () => {
    const fixture = await mount();
    await press(fixture, 'Lançamentos');

    await press(fixture, 'Receitas');
    const receitas = findControl(root(fixture), 'Receitas');
    const todos = findControl(root(fixture), 'Todos');
    expect(receitas?.getAttribute('aria-selected')).toBe('true');
    expect(todos?.getAttribute('aria-selected')).toBe('false');
    expect(hasExact(fixture, 'Salário')).toBe(true);
    expect(hasExact(fixture, 'Aluguel')).toBe(false);

    setField(root(fixture).querySelector('input[type="search"]'), 'feira');
    await fixture.whenStable();
    expect(textOf(fixture)).toContain('Nenhum lançamento encontrado.');

    setField(root(fixture).querySelector('input[type="search"]'), '');
    await fixture.whenStable();
    await press(fixture, 'Despesas');
    expect(hasExact(fixture, 'Aluguel')).toBe(true);
    expect(hasExact(fixture, 'Feira')).toBe(true);
    expect(hasExact(fixture, 'Salário')).toBe(false);
    expect(textOf(fixture)).toContain(`${transactionCountLabel(2)} em ${formatMonthLabel(month)}.`);

    await press(fixture, 'Todos');
    expect(hasExact(fixture, 'Salário')).toBe(true);
    expect(textOf(fixture)).toContain(`${transactionCountLabel(3)} em ${formatMonthLabel(month)}.`);
  });
});

describe('orçamentos', () => {
  it('avisa meta inválida, salva o limite e aceita deixar em branco', async () => {
    const fixture = await mount();
    await press(fixture, 'Ajustar metas');

    expect(textOf(fixture)).toContain('Orçamentos');
    expect(textOf(fixture)).toContain(`Metas mensais por categoria. O progresso usa os gastos de ${formatMonthLabel(month)}.`);
    expect(plain(card(fixture, 'Alimentação').textContent)).toContain('Acima da meta');
    expect(plain(card(fixture, 'Moradia').textContent)).not.toContain('Acima da meta');

    const input = root(fixture).querySelector('#meta-food');
    setField(input, '1,234');
    await press(fixture, 'Salvar', card(fixture, 'Alimentação'));
    expect(plain(card(fixture, 'Alimentação').textContent)).toContain('Informe uma meta válida ou deixe em branco.');
    expect(stored().budgets).toContainEqual({ categoryId: 'food', limit: 100 });

    setField(root(fixture).querySelector('#meta-food'), '200,00');
    await press(fixture, 'Salvar', card(fixture, 'Alimentação'));
    expect(plain(card(fixture, 'Alimentação').textContent)).toContain('Meta salva');
    expect(plain(card(fixture, 'Alimentação').textContent)).not.toContain('Acima da meta');
    expect(plain(card(fixture, 'Alimentação').textContent)).toContain('60% da meta');
    expect((root(fixture).querySelector('#meta-food') as HTMLInputElement).value).toBe('200,00');
    expect(stored().budgets).toContainEqual({ categoryId: 'food', limit: 200 });

    setField(root(fixture).querySelector('#meta-food'), '');
    await press(fixture, 'Salvar', card(fixture, 'Alimentação'));
    expect(plain(card(fixture, 'Alimentação').textContent)).toContain('sem meta definida');
    expect(plain(card(fixture, 'Alimentação').textContent)).toContain('Defina um limite mensal.');
    expect(stored().budgets).toContainEqual({ categoryId: 'food', limit: 0 });
    expect(stored().budgets).toContainEqual({ categoryId: 'housing', limit: 2500 });
  });
});

describe('casca da aplicação', () => {
  it('alterna o tema e lembra a escolha', async () => {
    const fixture = await mount();

    expect(findControl(root(fixture), 'Ativar modo escuro')?.getAttribute('aria-pressed')).toBe('false');
    await press(fixture, 'Ativar modo escuro');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(document.documentElement.style.colorScheme).toBe('dark');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
    expect(findControl(root(fixture), 'Ativar modo claro')?.getAttribute('aria-pressed')).toBe('true');

    await press(fixture, 'Ativar modo claro');
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
  });

  it('entra com o exemplo quando ainda não há dados', async () => {
    const fixture = await mount({ data: 'seed' });

    expect(textOf(fixture)).not.toContain('Nada por aqui');
    expect(root(fixture).querySelectorAll('table tr').length).toBe(7);
    expect(localStorage.getItem(FINANCE_STORAGE_KEY)).toContain('Pedido de comida');
    await press(fixture, 'Lançamentos');
    expect(hasExact(fixture, 'Pedido de comida')).toBe(true);
    expect(hasExact(fixture, 'Salário')).toBe(true);
    expect(hasExact(fixture, 'Aluguel')).toBe(true);
  });

  it('recria o exemplo se o armazenamento está corrompido', async () => {
    const fixture = await mount({ data: 'corrupt' });

    const raw = localStorage.getItem(FINANCE_STORAGE_KEY);
    expect(raw).toContain('Salário');
    expect(() => JSON.parse(raw ?? '')).not.toThrow();
    await press(fixture, 'Lançamentos');
    expect(hasExact(fixture, 'Pedido de comida')).toBe(true);
  });

  it('manda rota desconhecida de volta ao painel', async () => {
    const fixture = await mount();
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/relatorio-inexistente');
    await fixture.whenStable();

    expect(textOf(fixture)).toContain('Painel');
    expect(router.url).toBe('/');
  });
});

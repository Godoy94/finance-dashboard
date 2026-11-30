export type TransactionType = 'income' | 'expense';
export type TypeFilter = 'all' | TransactionType;
export type ThemeMode = 'light' | 'dark';

export interface Category {
  id: string;
  name: string;
  type: TransactionType;
  color: string;
}

export interface Transaction {
  id: string;
  description: string;
  amount: number;
  type: TransactionType;
  categoryId: string;
  date: string;
}

export interface Budget {
  categoryId: string;
  limit: number;
}

export interface FinanceData {
  transactions: Transaction[];
  budgets: Budget[];
}

export interface TransactionDraft {
  description: string;
  amount: string;
  type: TransactionType;
  categoryId: string;
  date: string;
}

export interface FieldErrors {
  description?: string;
  amount?: string;
  categoryId?: string;
  date?: string;
}

export interface MonthSummary {
  income: number;
  expense: number;
  balance: number;
}

export interface CategoryTotal {
  categoryId: string;
  name: string;
  color: string;
  total: number;
}

export interface MonthPoint {
  month: string;
  label: string;
  income: number;
  expense: number;
}

export interface BudgetRow {
  categoryId: string;
  name: string;
  color: string;
  spent: number;
  limit: number;
  ratio: number;
  over: boolean;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export const FINANCE_STORAGE_KEY = 'aurum-finance-v1';
export const THEME_STORAGE_KEY = 'aurum-theme';

export const CATEGORIES: readonly Category[] = [
  { id: 'salary', name: 'Salário', type: 'income', color: '#0e6b52' },
  { id: 'freelance', name: 'Freelance', type: 'income', color: '#2f9d78' },
  { id: 'investments', name: 'Investimentos', type: 'income', color: '#67b99a' },
  { id: 'other-income', name: 'Outras receitas', type: 'income', color: '#8aa876' },
  { id: 'housing', name: 'Moradia', type: 'expense', color: '#d97745' },
  { id: 'food', name: 'Alimentação', type: 'expense', color: '#e0a15a' },
  { id: 'transport', name: 'Transporte', type: 'expense', color: '#4c86b0' },
  { id: 'health', name: 'Saúde', type: 'expense', color: '#c46b8a' },
  { id: 'leisure', name: 'Lazer', type: 'expense', color: '#d36b6b' },
  { id: 'education', name: 'Educação', type: 'expense', color: '#7d9a4e' },
  { id: 'bills', name: 'Contas', type: 'expense', color: '#c4964a' },
  { id: 'shopping', name: 'Compras', type: 'expense', color: '#8b73b5' },
];

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const compactCurrency = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  notation: 'compact',
  maximumFractionDigits: 1,
});

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function categoriesByType(type: TransactionType): Category[] {
  return CATEGORIES.filter((category) => category.type === type);
}

export function categoryById(id: string): Category | undefined {
  return CATEGORIES.find((category) => category.id === id);
}

export function toIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function currentMonth(now = new Date()): string {
  return toIsoDate(now).slice(0, 7);
}

export function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

export function shiftMonth(month: string, delta: number): string {
  const [year, monthNumber] = month.split('-').map(Number);
  const date = new Date(year, monthNumber - 1 + delta, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function recentMonths(endMonth: string, count = 6): string[] {
  const months: string[] = [];
  for (let index = count - 1; index >= 0; index -= 1) months.push(shiftMonth(endMonth, -index));
  return months;
}

export function isCurrentMonth(month: string, now = new Date()): boolean {
  return month === currentMonth(now);
}

export function defaultDateForMonth(month: string, now = new Date()): string {
  if (month === currentMonth(now)) return toIsoDate(now);
  const [year, monthNumber] = month.split('-').map(Number);
  return toIsoDate(new Date(year, monthNumber - 1, 15));
}

export function formatBRL(value: number): string {
  return currency.format(value);
}

export function formatCompactBRL(value: number): string {
  return compactCurrency.format(value);
}

export function formatSigned(type: TransactionType, amount: number): string {
  const prefix = type === 'expense' ? '− ' : '+ ';
  return `${prefix}${formatBRL(amount)}`;
}

export function formatMonthLabel(month: string): string {
  const [year, monthNumber] = month.split('-').map(Number);
  const label = new Intl.DateTimeFormat('pt-BR', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(year, monthNumber - 1, 1)));
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export function shortMonthLabel(month: string): string {
  const [year, monthNumber] = month.split('-').map(Number);
  return new Intl.DateTimeFormat('pt-BR', { month: 'short', timeZone: 'UTC' })
    .format(new Date(Date.UTC(year, monthNumber - 1, 1)))
    .replace('.', '');
}

export function formatDay(date: string): string {
  const [year, month, day] = date.split('-').map(Number);
  return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', timeZone: 'UTC' })
    .format(new Date(Date.UTC(year, month - 1, day)))
    .replace('.', '');
}

export function formatAmountInput(value: number): string {
  return value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function transactionCountLabel(count: number): string {
  if (count === 0) return 'Nenhum lançamento';
  if (count === 1) return '1 lançamento';
  return `${count} lançamentos`;
}

export function parseMoney(input: string, allowZero: boolean): number | null {
  const cleaned = input.trim().replace(/\s/g, '').replace(/^R\$/i, '');
  if (!cleaned) return allowZero ? 0 : null;

  let normalized = cleaned;
  if (cleaned.includes(',')) normalized = cleaned.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(cleaned)) normalized = cleaned.replace(/\./g, '');

  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null;
  const value = Number(normalized);
  if (!Number.isFinite(value)) return null;
  if (value < 0 || (!allowZero && value === 0)) return null;
  return roundMoney(value);
}

export function parseAmount(input: string): number | null {
  return parseMoney(input, false);
}

export function parseLimit(input: string): number | null {
  return parseMoney(input, true);
}

export function validateDraft(draft: TransactionDraft): FieldErrors {
  const errors: FieldErrors = {};
  const description = draft.description.trim();
  if (!description) errors.description = 'Informe uma descrição.';
  else if (description.length > 80) errors.description = 'Use no máximo 80 caracteres.';

  if (parseAmount(draft.amount) === null) errors.amount = 'Informe um valor maior que zero.';

  const category = categoryById(draft.categoryId);
  if (!category || category.type !== draft.type) errors.categoryId = 'Escolha uma categoria.';

  if (!isValidDate(draft.date)) errors.date = 'Informe uma data válida.';
  return errors;
}

export function draftToTransaction(
  draft: TransactionDraft,
  id: string,
): Transaction | { errors: FieldErrors } {
  const errors = validateDraft(draft);
  if (Object.keys(errors).length > 0) return { errors };
  const amount = parseAmount(draft.amount);
  if (amount === null) return { errors: { amount: 'Informe um valor maior que zero.' } };
  return {
    id,
    description: draft.description.trim(),
    amount,
    type: draft.type,
    categoryId: draft.categoryId,
    date: draft.date,
  };
}

export function createId(): string {
  return crypto.randomUUID();
}

export function summarize(transactions: Transaction[]): MonthSummary {
  const income = sumByType(transactions, 'income');
  const expense = sumByType(transactions, 'expense');
  return { income, expense, balance: roundMoney(income - expense) };
}

export function sumByType(transactions: Transaction[], type: TransactionType): number {
  return roundMoney(
    transactions.filter((transaction) => transaction.type === type).reduce((total, transaction) => total + transaction.amount, 0),
  );
}

export function filterByMonth(transactions: Transaction[], month: string): Transaction[] {
  return transactions.filter((transaction) => transaction.date.startsWith(`${month}-`));
}

export function sortByDateDesc(transactions: Transaction[]): Transaction[] {
  return [...transactions].sort((a, b) => b.date.localeCompare(a.date) || a.description.localeCompare(b.description, 'pt-BR'));
}

export function filterTransactions(
  transactions: Transaction[],
  options: { query?: string; type?: TypeFilter } = {},
): Transaction[] {
  const query = options.query?.trim().toLowerCase() ?? '';
  const type = options.type ?? 'all';
  return sortByDateDesc(transactions).filter((transaction) => {
    if (type !== 'all' && transaction.type !== type) return false;
    if (!query) return true;
    const category = categoryById(transaction.categoryId)?.name.toLowerCase() ?? '';
    return transaction.description.toLowerCase().includes(query) || category.includes(query);
  });
}

export function spendingByCategory(transactions: Transaction[]): CategoryTotal[] {
  const totals = new Map<string, number>();
  for (const transaction of transactions) {
    if (transaction.type !== 'expense') continue;
    totals.set(transaction.categoryId, (totals.get(transaction.categoryId) ?? 0) + transaction.amount);
  }

  const rows: CategoryTotal[] = [];
  for (const [categoryId, total] of totals) {
    const category = categoryById(categoryId);
    rows.push({
      categoryId,
      name: category?.name ?? 'Outros',
      color: category?.color ?? '#8a8178',
      total: roundMoney(total),
    });
  }
  return rows.sort((a, b) => b.total - a.total);
}

export function evolutionSeries(transactions: Transaction[], endMonth: string, count = 6): MonthPoint[] {
  return recentMonths(endMonth, count).map((month) => {
    const summary = summarize(filterByMonth(transactions, month));
    return { month, label: shortMonthLabel(month), income: summary.income, expense: summary.expense };
  });
}

export function budgetSnapshot(transactions: Transaction[], budgets: Budget[]): BudgetRow[] {
  return CATEGORIES.filter((category) => category.type === 'expense').map((category) => {
    const spent = roundMoney(
      transactions
        .filter((transaction) => transaction.type === 'expense' && transaction.categoryId === category.id)
        .reduce((total, transaction) => total + transaction.amount, 0),
    );
    const limit = budgets.find((budget) => budget.categoryId === category.id)?.limit ?? 0;
    const ratio = limit > 0 ? spent / limit : 0;
    return {
      categoryId: category.id,
      name: category.name,
      color: category.color,
      spent,
      limit,
      ratio,
      over: limit > 0 && spent > limit,
    };
  });
}

export function percentOf(ratio: number): number {
  if (!Number.isFinite(ratio) || ratio <= 0) return 0;
  return Math.round(ratio * 100);
}

export function barWidth(ratio: number): number {
  return Math.min(100, percentOf(ratio));
}

export function upsertTransaction(transactions: Transaction[], transaction: Transaction): Transaction[] {
  const exists = transactions.some((item) => item.id === transaction.id);
  if (!exists) return [transaction, ...transactions];
  return transactions.map((item) => (item.id === transaction.id ? transaction : item));
}

export function removeTransaction(transactions: Transaction[], id: string): Transaction[] {
  return transactions.filter((transaction) => transaction.id !== id);
}

export function setBudgetLimit(budgets: Budget[], categoryId: string, limit: number): Budget[] {
  return [...budgets.filter((budget) => budget.categoryId !== categoryId), { categoryId, limit: roundMoney(limit) }];
}

function dateInMonth(year: number, monthIndex: number, day: number, now?: Date): string {
  const last = new Date(year, monthIndex + 1, 0).getDate();
  let safeDay = Math.min(day, last);
  if (now) safeDay = Math.min(safeDay, now.getDate());
  return toIsoDate(new Date(year, monthIndex, Math.max(1, safeDay)));
}

export function buildSeed(now = new Date()): FinanceData {
  const transactions: Transaction[] = [];
  const waves = [1, 0.94, 1.06, 0.9, 1.12, 0.98];

  for (let offset = 0; offset < 6; offset += 1) {
    const cursor = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    const year = cursor.getFullYear();
    const monthIndex = cursor.getMonth();
    const wave = waves[offset] ?? 1;
    const stamp = (day: number) => dateInMonth(year, monthIndex, day, offset === 0 ? now : undefined);
    const add = (
      suffix: string,
      description: string,
      amount: number,
      type: TransactionType,
      categoryId: string,
      day: number,
    ) => {
      transactions.push({
        id: `seed-${year}${String(monthIndex + 1).padStart(2, '0')}-${suffix}`,
        description,
        amount: roundMoney(amount),
        type,
        categoryId,
        date: stamp(day),
      });
    };

    add('salary', 'Salário', 8500, 'income', 'salary', 5);
    add(
      'freelance',
      offset % 2 === 0 ? 'Projeto de interface' : 'Consultoria',
      offset % 2 === 0 ? 2200 : 1500,
      'income',
      'freelance',
      18,
    );
    if (offset % 3 === 0) add('dividends', 'Dividendos', 420, 'income', 'investments', 12);

    add('rent', 'Aluguel', 2400, 'expense', 'housing', 6);
    add('market', 'Supermercado', 860 * wave, 'expense', 'food', 4);
    add('restaurant', 'Restaurante', 240 * wave, 'expense', 'food', 14);
    if (offset === 0) add('delivery', 'Pedido de comida', 180, 'expense', 'food', 21);
    add('ride', 'Transporte por app', 150 * wave, 'expense', 'transport', 9);
    add('pharmacy', 'Farmácia', 96, 'expense', 'health', 19);
    add('cinema', 'Cinema', 72 * wave, 'expense', 'leisure', 16);
    add('course', 'Curso online', 149, 'expense', 'education', 3);
    add('power', 'Conta de luz', 210 * wave, 'expense', 'bills', 8);
    add('internet', 'Internet', 139, 'expense', 'bills', 8);
    if (offset % 2 === 0) add('clothes', 'Roupas', 280, 'expense', 'shopping', 23);
  }

  return {
    transactions,
    budgets: [
      { categoryId: 'housing', limit: 2500 },
      { categoryId: 'food', limit: 1200 },
      { categoryId: 'transport', limit: 400 },
      { categoryId: 'health', limit: 300 },
      { categoryId: 'leisure', limit: 350 },
      { categoryId: 'education', limit: 250 },
      { categoryId: 'bills', limit: 450 },
      { categoryId: 'shopping', limit: 400 },
    ],
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isTransaction(value: unknown): value is Transaction {
  if (!isRecord(value)) return false;
  return (
    typeof value['id'] === 'string' &&
    value['id'].length > 0 &&
    typeof value['description'] === 'string' &&
    typeof value['amount'] === 'number' &&
    Number.isFinite(value['amount']) &&
    value['amount'] > 0 &&
    (value['type'] === 'income' || value['type'] === 'expense') &&
    typeof value['categoryId'] === 'string' &&
    typeof value['date'] === 'string' &&
    isValidDate(value['date'])
  );
}

function isBudget(value: unknown): value is Budget {
  if (!isRecord(value)) return false;
  return (
    typeof value['categoryId'] === 'string' &&
    typeof value['limit'] === 'number' &&
    Number.isFinite(value['limit']) &&
    value['limit'] >= 0
  );
}

export function isFinanceData(value: unknown): value is FinanceData {
  if (!isRecord(value) || !Array.isArray(value['transactions']) || !Array.isArray(value['budgets'])) return false;
  return value['transactions'].every(isTransaction) && value['budgets'].every(isBudget);
}

export function loadFinanceData(storage: StorageLike, now = new Date()): FinanceData {
  try {
    const raw = storage.getItem(FINANCE_STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (isFinanceData(parsed)) return parsed;
    }
  } catch {
    // Dados inválidos voltam para o exemplo inicial.
  }

  const seed = buildSeed(now);
  saveFinanceData(storage, seed);
  return seed;
}

export function saveFinanceData(storage: StorageLike, data: FinanceData): void {
  try {
    storage.setItem(FINANCE_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Navegadores em modo privado podem recusar o localStorage.
  }
}

export function readTheme(storage: StorageLike, prefersDark: boolean): ThemeMode {
  const saved = storage.getItem(THEME_STORAGE_KEY);
  if (saved === 'light' || saved === 'dark') return saved;
  return prefersDark ? 'dark' : 'light';
}

export function persistTheme(storage: StorageLike, theme: ThemeMode): void {
  try {
    storage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignora falha de persistência do tema.
  }
}

export function applyTheme(theme: ThemeMode): void {
  document.documentElement.classList.toggle('dark', theme === 'dark');
  document.documentElement.style.colorScheme = theme;
}

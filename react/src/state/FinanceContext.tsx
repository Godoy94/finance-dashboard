import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  applyTheme,
  budgetSnapshot,
  currentMonth,
  evolutionSeries,
  filterByMonth,
  formatMonthLabel,
  isCurrentMonth,
  loadFinanceData,
  persistTheme,
  readTheme,
  removeTransaction,
  saveFinanceData,
  setBudgetLimit,
  shiftMonth as moveMonth,
  sortByDateDesc,
  spendingByCategory,
  summarize,
  upsertTransaction,
  type BudgetRow,
  type CategoryTotal,
  type FinanceData,
  type MonthPoint,
  type MonthSummary,
  type ThemeMode,
  type Transaction,
} from '../lib/finance';

interface FinanceContextValue {
  month: string;
  monthLabel: string;
  theme: ThemeMode;
  showingCurrentMonth: boolean;
  summary: MonthSummary;
  spending: CategoryTotal[];
  evolution: MonthPoint[];
  budgetRows: BudgetRow[];
  monthTransactions: Transaction[];
  shiftMonth: (delta: number) => void;
  goToCurrentMonth: () => void;
  toggleTheme: () => void;
  saveTransaction: (transaction: Transaction) => void;
  deleteTransaction: (id: string) => void;
  saveBudget: (categoryId: string, limit: number) => void;
}

const FinanceContext = createContext<FinanceContextValue | null>(null);

export function FinanceProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<FinanceData>(() => loadFinanceData(localStorage));
  const [month, setMonth] = useState(() => currentMonth());
  const [theme, setTheme] = useState<ThemeMode>(() =>
    readTheme(localStorage, window.matchMedia('(prefers-color-scheme: dark)').matches),
  );

  useEffect(() => {
    saveFinanceData(localStorage, data);
  }, [data]);

  useEffect(() => {
    applyTheme(theme);
    persistTheme(localStorage, theme);
  }, [theme]);

  const value = useMemo<FinanceContextValue>(() => {
    const monthTransactions = sortByDateDesc(filterByMonth(data.transactions, month));
    return {
      month,
      monthLabel: formatMonthLabel(month),
      theme,
      showingCurrentMonth: isCurrentMonth(month),
      summary: summarize(monthTransactions),
      spending: spendingByCategory(monthTransactions),
      evolution: evolutionSeries(data.transactions, month),
      budgetRows: budgetSnapshot(monthTransactions, data.budgets),
      monthTransactions,
      shiftMonth: (delta) => setMonth((current) => moveMonth(current, delta)),
      goToCurrentMonth: () => setMonth(currentMonth()),
      toggleTheme: () => setTheme((current) => (current === 'dark' ? 'light' : 'dark')),
      saveTransaction: (transaction) => {
        setData((current) => ({
          ...current,
          transactions: upsertTransaction(current.transactions, transaction),
        }));
        setMonth(transaction.date.slice(0, 7));
      },
      deleteTransaction: (id) => {
        setData((current) => ({ ...current, transactions: removeTransaction(current.transactions, id) }));
      },
      saveBudget: (categoryId, limit) => {
        setData((current) => ({ ...current, budgets: setBudgetLimit(current.budgets, categoryId, limit) }));
      },
    };
  }, [data, month, theme]);

  return <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>;
}

export function useFinance(): FinanceContextValue {
  const value = useContext(FinanceContext);
  if (!value) throw new Error('useFinance precisa do FinanceProvider');
  return value;
}

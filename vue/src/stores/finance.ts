import { defineStore } from 'pinia';
import { computed, ref, watch } from 'vue';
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
  type FinanceData,
  type ThemeMode,
  type Transaction,
} from '../lib/finance';

export const useFinanceStore = defineStore('finance', () => {
  const data = ref<FinanceData>(loadFinanceData(localStorage));
  const month = ref(currentMonth());
  const theme = ref<ThemeMode>(readTheme(localStorage, window.matchMedia('(prefers-color-scheme: dark)').matches));

  watch(data, (value) => saveFinanceData(localStorage, value), { deep: true });
  watch(
    theme,
    (value) => {
      applyTheme(value);
      persistTheme(localStorage, value);
    },
    { immediate: true },
  );

  const monthTransactions = computed(() => sortByDateDesc(filterByMonth(data.value.transactions, month.value)));
  const summary = computed(() => summarize(monthTransactions.value));
  const spending = computed(() => spendingByCategory(monthTransactions.value));
  const evolution = computed(() => evolutionSeries(data.value.transactions, month.value));
  const budgetRows = computed(() => budgetSnapshot(monthTransactions.value, data.value.budgets));
  const monthLabel = computed(() => formatMonthLabel(month.value));
  const showingCurrentMonth = computed(() => isCurrentMonth(month.value));

  function shiftMonth(delta: number) {
    month.value = moveMonth(month.value, delta);
  }

  function goToCurrentMonth() {
    month.value = currentMonth();
  }

  function toggleTheme() {
    theme.value = theme.value === 'dark' ? 'light' : 'dark';
    applyTheme(theme.value);
  }

  function saveTransaction(transaction: Transaction) {
    data.value = { ...data.value, transactions: upsertTransaction(data.value.transactions, transaction) };
    month.value = transaction.date.slice(0, 7);
  }

  function deleteTransaction(id: string) {
    data.value = { ...data.value, transactions: removeTransaction(data.value.transactions, id) };
  }

  function saveBudget(categoryId: string, limit: number) {
    data.value = { ...data.value, budgets: setBudgetLimit(data.value.budgets, categoryId, limit) };
  }

  return {
    month,
    theme,
    monthTransactions,
    summary,
    spending,
    evolution,
    budgetRows,
    monthLabel,
    showingCurrentMonth,
    shiftMonth,
    goToCurrentMonth,
    toggleTheme,
    saveTransaction,
    deleteTransaction,
    saveBudget,
  };
});

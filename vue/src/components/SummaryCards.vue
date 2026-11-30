<script setup lang="ts">
import { formatBRL } from '../lib/finance';
import { useFinanceStore } from '../stores/finance';

const store = useFinanceStore();
</script>

<template>
  <section class="summary-grid" aria-label="Resumo do mês">
    <article class="summary-card summary-card-balance" :class="{ 'is-negative': store.summary.balance < 0 }">
      <p class="kicker">Saldo do mês</p>
      <p class="metric" :class="store.summary.balance < 0 ? 'metric-expense' : 'metric-income'" aria-live="polite">
        {{ formatBRL(store.summary.balance) }}
      </p>
      <p class="hint">{{ store.summary.balance < 0 ? 'As despesas passaram as receitas.' : 'Receitas menos despesas.' }}</p>
    </article>
    <article class="summary-card">
      <p class="kicker">Receitas</p>
      <p class="metric metric-income">{{ formatBRL(store.summary.income) }}</p>
      <p class="hint">Entradas do mês</p>
    </article>
    <article class="summary-card">
      <p class="kicker">Despesas</p>
      <p class="metric metric-expense">{{ formatBRL(store.summary.expense) }}</p>
      <p class="hint">Saídas do mês</p>
    </article>
  </section>
</template>

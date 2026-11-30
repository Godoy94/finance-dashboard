<script setup lang="ts">
import { ref } from 'vue';
import { RouterLink } from 'vue-router';
import BudgetBoard from '../components/BudgetBoard.vue';
import Charts from '../components/Charts.vue';
import Icon from '../components/Icon.vue';
import SummaryCards from '../components/SummaryCards.vue';
import TransactionDialog from '../components/TransactionDialog.vue';
import TransactionList from '../components/TransactionList.vue';
import type { Transaction } from '../lib/finance';
import { useFinanceStore } from '../stores/finance';

const store = useFinanceStore();
const session = ref<{ id: number; transaction?: Transaction } | null>(null);

function openCreate() {
  session.value = { id: Date.now() };
}
</script>

<template>
  <div class="stack">
    <header class="page-intro">
      <div>
        <h1>Painel</h1>
        <p>Um retrato de {{ store.monthLabel }}.</p>
      </div>
      <button type="button" class="btn btn-primary" @click="openCreate"><Icon name="plus" /> Novo lançamento</button>
    </header>
    <SummaryCards />
    <Charts :rows="store.spending" :points="store.evolution" :theme="store.theme" />
    <section>
      <div class="section-head">
        <h2>Metas do mês</h2>
        <RouterLink class="link" to="/orcamentos">Ajustar metas</RouterLink>
      </div>
      <BudgetBoard />
    </section>
    <section>
      <div class="section-head">
        <h2>Lançamentos recentes</h2>
        <RouterLink class="link" to="/lancamentos">Ver todos</RouterLink>
      </div>
      <TransactionList
        :transactions="store.monthTransactions.slice(0, 5)"
        :empty-label="`Nenhum lançamento em ${store.monthLabel}.`"
        @create="openCreate"
        @edit="(transaction) => (session = { id: Date.now(), transaction })"
      />
    </section>
    <TransactionDialog v-if="session" :key="session.id" :transaction="session.transaction" @close="session = null" />
  </div>
</template>

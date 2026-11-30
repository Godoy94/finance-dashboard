<script setup lang="ts">
import { computed, ref } from 'vue';
import Icon from '../components/Icon.vue';
import TransactionDialog from '../components/TransactionDialog.vue';
import TransactionList from '../components/TransactionList.vue';
import { filterTransactions, transactionCountLabel, type Transaction, type TypeFilter } from '../lib/finance';
import { useFinanceStore } from '../stores/finance';

const store = useFinanceStore();
const query = ref('');
const type = ref<TypeFilter>('all');
const session = ref<{ id: number; transaction?: Transaction } | null>(null);
const filters: Array<{ id: TypeFilter; label: string }> = [
  { id: 'all', label: 'Todos' },
  { id: 'income', label: 'Receitas' },
  { id: 'expense', label: 'Despesas' },
];
const filtered = computed(() => filterTransactions(store.monthTransactions, { query: query.value, type: type.value }));
const emptyLabel = computed(() =>
  query.value.trim() || type.value !== 'all' ? 'Nenhum lançamento encontrado.' : `Nenhum lançamento em ${store.monthLabel}.`,
);

function openCreate() {
  session.value = { id: Date.now() };
}
</script>

<template>
  <div class="stack">
    <header class="page-intro">
      <div>
        <h1>Lançamentos</h1>
        <p class="count-label">{{ transactionCountLabel(filtered.length) }} em {{ store.monthLabel }}.</p>
      </div>
      <button type="button" class="btn btn-primary" @click="openCreate"><Icon name="plus" /> Novo lançamento</button>
    </header>
    <div class="filters">
      <div class="segmented" role="tablist" aria-label="Filtrar por tipo">
        <button
          v-for="filter in filters"
          :key="filter.id"
          type="button"
          role="tab"
          class="segmented-btn"
          :class="{ 'segmented-btn-active': type === filter.id }"
          :aria-selected="type === filter.id"
          @click="type = filter.id"
        >
          {{ filter.label }}
        </button>
      </div>
      <input v-model="query" class="field-input search" type="search" placeholder="Buscar por descrição ou categoria" aria-label="Buscar por descrição ou categoria" />
    </div>
    <TransactionList :transactions="filtered" :empty-label="emptyLabel" @create="openCreate" @edit="(transaction) => (session = { id: Date.now(), transaction })" />
    <TransactionDialog v-if="session" :key="session.id" :transaction="session.transaction" @close="session = null" />
  </div>
</template>

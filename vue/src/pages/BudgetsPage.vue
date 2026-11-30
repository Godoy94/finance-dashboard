<script setup lang="ts">
import BudgetBoard from '../components/BudgetBoard.vue';
import { useFinanceStore } from '../stores/finance';

const store = useFinanceStore();
</script>

<template>
  <div class="stack">
    <header class="page-intro">
      <div>
        <h1>Orçamentos</h1>
        <p>Metas mensais por categoria. O progresso usa os gastos de {{ store.monthLabel }}.</p>
      </div>
    </header>
    <BudgetBoard editable />
  </div>
</template>

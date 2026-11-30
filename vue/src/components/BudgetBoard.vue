<script setup lang="ts">
import { reactive, ref } from 'vue';
import { barWidth, formatAmountInput, formatBRL, parseLimit, percentOf } from '../lib/finance';
import { useFinanceStore } from '../stores/finance';

defineProps<{ editable?: boolean }>();
const store = useFinanceStore();
const drafts = reactive<Record<string, string>>(
  Object.fromEntries(store.budgetRows.map((row) => [row.categoryId, row.limit > 0 ? formatAmountInput(row.limit) : ''])),
);
const errors = reactive<Record<string, string>>({});
const savedId = ref<string | null>(null);

function save(categoryId: string) {
  const limit = parseLimit(drafts[categoryId] ?? '');
  if (limit === null) {
    errors[categoryId] = 'Informe uma meta válida ou deixe em branco.';
    return;
  }
  store.saveBudget(categoryId, limit);
  drafts[categoryId] = limit > 0 ? formatAmountInput(limit) : '';
  errors[categoryId] = '';
  savedId.value = categoryId;
  window.setTimeout(() => {
    if (savedId.value === categoryId) savedId.value = null;
  }, 1800);
}
</script>

<template>
  <ul v-if="!editable" class="budget-compact">
    <li v-for="row in store.budgetRows" :key="row.categoryId">
      <div class="compact-label">
        <span class="inline-meta">
          <span class="dot" :style="{ background: row.color }" />
          {{ row.name }}
        </span>
        <span>{{ row.limit > 0 ? `${percentOf(row.ratio)}%` : 'Sem meta' }}</span>
      </div>
      <div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" :aria-valuenow="barWidth(row.ratio)" :aria-label="`Progresso de ${row.name}`">
        <span class="bar-fill" :style="{ width: `${barWidth(row.ratio)}%`, background: row.over ? 'var(--danger)' : row.color }" />
      </div>
    </li>
  </ul>
  <ul v-else class="budget-grid">
    <li v-for="row in store.budgetRows" :key="row.categoryId" class="card budget-card">
      <div class="budget-top">
        <span class="inline-meta">
          <span class="dot" :style="{ background: row.color }" />
          <h3>{{ row.name }}</h3>
        </span>
        <span v-if="row.over" class="pill">Acima da meta</span>
      </div>
      <p class="budget-values">
        <strong>{{ formatBRL(row.spent) }}</strong>
        <span>{{ row.limit > 0 ? `de ${formatBRL(row.limit)}` : 'sem meta definida' }}</span>
      </p>
      <div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" :aria-valuenow="barWidth(row.ratio)" :aria-label="`Progresso de ${row.name}`">
        <span class="bar-fill" :style="{ width: `${barWidth(row.ratio)}%`, background: row.over ? 'var(--danger)' : row.color }" />
      </div>
      <p class="budget-percent">{{ row.limit > 0 ? `${percentOf(row.ratio)}% da meta` : 'Defina um limite mensal.' }}</p>
      <form @submit.prevent="save(row.categoryId)">
        <label class="field-label" :for="`meta-${row.categoryId}`">Meta mensal</label>
        <div class="budget-form">
          <div class="money">
            <span>R$</span>
            <input :id="`meta-${row.categoryId}`" v-model="drafts[row.categoryId]" class="field-input" inputmode="decimal" :aria-invalid="Boolean(errors[row.categoryId])" />
          </div>
          <div class="budget-actions">
            <button class="btn btn-secondary" type="submit">Salvar</button>
            <p v-if="savedId === row.categoryId" class="saved-note" aria-live="polite">Meta salva</p>
          </div>
        </div>
        <p v-if="errors[row.categoryId]" class="field-error">{{ errors[row.categoryId] }}</p>
      </form>
    </li>
  </ul>
</template>

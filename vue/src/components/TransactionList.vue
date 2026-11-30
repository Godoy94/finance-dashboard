<script setup lang="ts">
import { ref } from 'vue';
import { categoryById, formatDay, formatSigned, type Transaction } from '../lib/finance';
import { useFinanceStore } from '../stores/finance';
import ConfirmDialog from './ConfirmDialog.vue';
import Icon from './Icon.vue';

defineProps<{ transactions: Transaction[]; emptyLabel: string }>();
const emit = defineEmits<{ edit: [transaction: Transaction]; create: [] }>();
const store = useFinanceStore();
const pending = ref<Transaction | null>(null);

function remove() {
  if (!pending.value) return;
  store.deleteTransaction(pending.value.id);
  pending.value = null;
}
</script>

<template>
  <div v-if="transactions.length === 0" class="card empty">
    <h2>Nada por aqui</h2>
    <p>{{ emptyLabel }}</p>
    <button type="button" class="btn btn-primary" @click="emit('create')">
      <Icon name="plus" /> Novo lançamento
    </button>
  </div>
  <template v-else>
    <div class="tx-card">
      <article v-for="transaction in transactions" :key="transaction.id" class="tx-row">
        <div class="tx-main">
          <span class="dot" :style="{ background: categoryById(transaction.categoryId)?.color ?? '#8a8178' }" />
          <span class="tx-copy">
            <span class="tx-title">{{ transaction.description }}</span>
            <span class="tx-meta">{{ categoryById(transaction.categoryId)?.name ?? 'Categoria' }} · {{ formatDay(transaction.date) }}</span>
          </span>
        </div>
        <div class="tx-side">
          <strong class="amount" :class="transaction.type === 'income' ? 'amount-income' : 'amount-expense'">
            {{ formatSigned(transaction.type, transaction.amount) }}
          </strong>
          <div class="icon-actions">
            <button type="button" class="icon-btn" :aria-label="`Editar ${transaction.description}`" @click="emit('edit', transaction)">
              <Icon name="pencil" />
            </button>
            <button type="button" class="icon-btn" :aria-label="`Excluir ${transaction.description}`" @click="pending = transaction">
              <Icon name="trash" />
            </button>
          </div>
        </div>
      </article>
    </div>
    <ConfirmDialog
      v-if="pending"
      :title="`Excluir “${pending.description}”?`"
      body="Essa ação não pode ser desfeita."
      confirm-label="Excluir"
      @confirm="remove"
      @close="pending = null"
    />
  </template>
</template>

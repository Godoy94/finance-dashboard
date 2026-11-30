<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import {
  categoriesByType,
  categoryById,
  createId,
  defaultDateForMonth,
  draftToTransaction,
  formatAmountInput,
  type FieldErrors,
  type Transaction,
  type TransactionType,
} from '../lib/finance';
import { useFinanceStore } from '../stores/finance';
import Icon from './Icon.vue';

const props = defineProps<{ transaction?: Transaction }>();
const emit = defineEmits<{ close: [] }>();
const store = useFinanceStore();
const dialog = ref<HTMLDialogElement | null>(null);
const ignoreClose = ref(false);
const type = ref<TransactionType>(props.transaction?.type ?? 'expense');
const description = ref(props.transaction?.description ?? '');
const amount = ref(props.transaction ? formatAmountInput(props.transaction.amount) : '');
const categoryId = ref(props.transaction?.categoryId ?? 'food');
const date = ref(props.transaction?.date ?? defaultDateForMonth(store.month));
const errors = ref<FieldErrors>({});
const options = computed(() => categoriesByType(type.value));

function chooseType(next: TransactionType) {
  type.value = next;
  const current = categoryById(categoryId.value);
  if (!current || current.type !== next) categoryId.value = categoriesByType(next)[0]?.id ?? '';
}

function requestClose() {
  emit('close');
}

function handleClose() {
  if (ignoreClose.value) {
    ignoreClose.value = false;
    return;
  }
  emit('close');
}

function onSubmit() {
  const result = draftToTransaction(
    { description: description.value, amount: amount.value, type: type.value, categoryId: categoryId.value, date: date.value },
    props.transaction?.id ?? createId(),
  );
  if ('errors' in result) {
    errors.value = result.errors;
    return;
  }
  store.saveTransaction(result);
  requestClose();
}

function onBackdrop(event: MouseEvent) {
  if (event.target === dialog.value) requestClose();
}

onMounted(() => dialog.value?.showModal());
onBeforeUnmount(() => {
  if (dialog.value?.open) {
    ignoreClose.value = true;
    dialog.value.close();
  }
});
</script>

<template>
  <dialog ref="dialog" class="sheet" aria-labelledby="dialog-title" @close="handleClose" @click="onBackdrop">
    <form class="sheet-body" novalidate @submit.prevent="onSubmit">
      <div class="sheet-head">
        <div>
          <h2 id="dialog-title">{{ transaction ? 'Editar lançamento' : 'Novo lançamento' }}</h2>
          <p>O lançamento aparece no mês da data escolhida.</p>
        </div>
        <button type="button" class="icon-btn" aria-label="Fechar" @click="requestClose"><Icon name="close" /></button>
      </div>
      <div class="form-grid">
        <div class="field span-2">
          <span class="field-label">Tipo</span>
          <div class="segmented" role="group" aria-label="Tipo de lançamento">
            <button type="button" class="segmented-btn" :class="{ 'segmented-btn-active': type === 'income' }" @click="chooseType('income')">Receita</button>
            <button type="button" class="segmented-btn" :class="{ 'segmented-btn-active': type === 'expense' }" @click="chooseType('expense')">Despesa</button>
          </div>
        </div>
        <div class="field span-2">
          <label class="field-label" for="descricao">Descrição</label>
          <input id="descricao" v-model="description" class="field-input" maxlength="80" autofocus :aria-invalid="Boolean(errors.description)" />
          <p v-if="errors.description" class="field-error">{{ errors.description }}</p>
        </div>
        <div class="field">
          <label class="field-label" for="valor">Valor</label>
          <div class="money">
            <span>R$</span>
            <input id="valor" v-model="amount" class="field-input" inputmode="decimal" placeholder="0,00" :aria-invalid="Boolean(errors.amount)" />
          </div>
          <p v-if="errors.amount" class="field-error">{{ errors.amount }}</p>
        </div>
        <div class="field">
          <label class="field-label" for="data">Data</label>
          <input id="data" v-model="date" class="field-input" type="date" :aria-invalid="Boolean(errors.date)" />
          <p v-if="errors.date" class="field-error">{{ errors.date }}</p>
        </div>
        <div class="field span-2">
          <label class="field-label" for="categoria">Categoria</label>
          <select id="categoria" v-model="categoryId" class="field-input" :aria-invalid="Boolean(errors.categoryId)">
            <option v-for="category in options" :key="category.id" :value="category.id">{{ category.name }}</option>
          </select>
          <p v-if="errors.categoryId" class="field-error">{{ errors.categoryId }}</p>
        </div>
      </div>
      <div class="dialog-actions">
        <button type="button" class="btn btn-ghost" @click="requestClose">Cancelar</button>
        <button type="submit" class="btn btn-primary">Salvar</button>
      </div>
    </form>
  </dialog>
</template>

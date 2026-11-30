<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';

defineProps<{ title: string; body: string; confirmLabel: string }>();
const emit = defineEmits<{ close: []; confirm: [] }>();
const dialog = ref<HTMLDialogElement | null>(null);
const ignoreClose = ref(false);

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

onMounted(() => dialog.value?.showModal());
onBeforeUnmount(() => {
  if (dialog.value?.open) {
    ignoreClose.value = true;
    dialog.value.close();
  }
});
</script>

<template>
  <dialog ref="dialog" class="sheet" aria-labelledby="confirm-title" @close="handleClose" @click="(event) => event.target === dialog && requestClose()">
    <div class="sheet-body">
      <h2 id="confirm-title">{{ title }}</h2>
      <p class="confirm-copy">{{ body }}</p>
      <div class="dialog-actions">
        <button type="button" class="btn btn-ghost" @click="requestClose">Cancelar</button>
        <button type="button" class="btn btn-danger" @click="emit('confirm')">{{ confirmLabel }}</button>
      </div>
    </div>
  </dialog>
</template>

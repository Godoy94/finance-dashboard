<script setup lang="ts">
import { Chart } from 'chart.js';
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { ensureCharts, evolutionConfig, spendingConfig } from '../lib/charts';
import { formatBRL, type CategoryTotal, type MonthPoint, type ThemeMode } from '../lib/finance';

const spendingProps = defineProps<{ rows: CategoryTotal[]; points: MonthPoint[]; theme: ThemeMode }>();
const spendingCanvas = ref<HTMLCanvasElement | null>(null);
const evolutionCanvas = ref<HTMLCanvasElement | null>(null);
let spendingChart: Chart | null = null;
let evolutionChart: Chart | null = null;

async function draw() {
  await nextTick();
  spendingChart?.destroy();
  evolutionChart?.destroy();
  ensureCharts();
  if (spendingCanvas.value && spendingProps.rows.length > 0) {
    spendingChart = new Chart(spendingCanvas.value, spendingConfig(spendingProps.rows));
  } else spendingChart = null;
  if (evolutionCanvas.value) evolutionChart = new Chart(evolutionCanvas.value, evolutionConfig(spendingProps.points));
}

onMounted(draw);
watch(() => [spendingProps.rows, spendingProps.points, spendingProps.theme], draw, { deep: true });
onBeforeUnmount(() => {
  spendingChart?.destroy();
  evolutionChart?.destroy();
});
</script>

<template>
  <section class="charts-grid">
    <article class="card">
      <div class="card-head">
        <div>
          <h2>Por categoria</h2>
          <p>Despesas do mês selecionado.</p>
        </div>
      </div>
      <div v-if="rows.length === 0" class="empty"><p>Sem despesas neste mês.</p></div>
      <template v-else>
        <div class="chart-frame">
          <canvas ref="spendingCanvas" aria-label="Gráfico de despesas por categoria" />
        </div>
        <ul class="legend">
          <li v-for="row in rows" :key="row.categoryId" class="legend-item">
            <span class="inline-meta">
              <span class="dot" :style="{ background: row.color }" />
              {{ row.name }}
            </span>
            <strong>{{ formatBRL(row.total) }}</strong>
          </li>
        </ul>
      </template>
    </article>
    <article class="card">
      <div class="card-head">
        <div>
          <h2>Evolução</h2>
          <p>Receitas e despesas nos últimos 6 meses.</p>
        </div>
        <div class="chart-key" aria-hidden="true">
          <span><i class="swatch" style="background: var(--accent)" /> Receitas</span>
          <span><i class="swatch" style="background: var(--copper)" /> Despesas</span>
        </div>
      </div>
      <div class="chart-frame">
        <canvas ref="evolutionCanvas" aria-label="Gráfico de evolução de receitas e despesas" />
      </div>
      <table class="sr-only">
        <caption>Evolução de receitas e despesas</caption>
        <thead>
          <tr>
            <th>Mês</th>
            <th>Receitas</th>
            <th>Despesas</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="point in points" :key="point.month">
            <td>{{ point.label }}</td>
            <td>{{ formatBRL(point.income) }}</td>
            <td>{{ formatBRL(point.expense) }}</td>
          </tr>
        </tbody>
      </table>
    </article>
  </section>
</template>

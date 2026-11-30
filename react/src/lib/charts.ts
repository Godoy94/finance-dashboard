import {
  ArcElement,
  CategoryScale,
  Chart,
  DoughnutController,
  Filler,
  Legend,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip,
  type ChartConfiguration,
  type ChartDataset,
} from 'chart.js';
import { formatBRL, formatCompactBRL, type CategoryTotal, type MonthPoint } from './finance';

let registered = false;

export function ensureCharts(): void {
  if (registered) return;
  Chart.register(
    DoughnutController,
    ArcElement,
    LineController,
    LineElement,
    PointElement,
    CategoryScale,
    LinearScale,
    Filler,
    Tooltip,
    Legend,
  );
  Chart.defaults.font.family = 'Figtree, ui-sans-serif, sans-serif';
  registered = true;
}

function cssVar(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

function motionOff(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function tooltipValue(parsed: unknown): number {
  if (typeof parsed === 'number') return parsed;
  if (parsed && typeof parsed === 'object' && 'y' in parsed && typeof parsed.y === 'number') return parsed.y;
  return 0;
}

export function spendingConfig(rows: CategoryTotal[]): ChartConfiguration<'doughnut'> {
  const surface = cssVar('--surface');
  return {
    type: 'doughnut',
    data: {
      labels: rows.map((row) => row.name),
      datasets: [
        {
          data: rows.map((row) => row.total),
          backgroundColor: rows.map((row) => row.color),
          borderColor: surface,
          borderWidth: 3,
          hoverOffset: 6,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '68%',
      animation: motionOff() ? false : { duration: 450 },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: cssVar('--ink'),
          titleColor: cssVar('--canvas'),
          bodyColor: cssVar('--canvas'),
          callbacks: {
            label: (item) => ` ${formatBRL(tooltipValue(item.parsed))}`,
          },
        },
      },
    },
  };
}

export function evolutionConfig(points: MonthPoint[]): ChartConfiguration<'line'> {
  const accent = cssVar('--accent');
  const copper = cssVar('--copper');
  const tick = cssVar('--chart-tick');
  const grid = cssVar('--chart-grid');
  const income: ChartDataset<'line', number[]> = {
    label: 'Receitas',
    data: points.map((point) => point.income),
    borderColor: accent,
    backgroundColor: 'transparent',
    pointBackgroundColor: accent,
    pointRadius: 3,
    pointHoverRadius: 5,
    tension: 0.35,
    fill: false,
    borderWidth: 2.5,
  };
  const expense: ChartDataset<'line', number[]> = {
    label: 'Despesas',
    data: points.map((point) => point.expense),
    borderColor: copper,
    backgroundColor: 'transparent',
    pointBackgroundColor: copper,
    pointRadius: 3,
    pointHoverRadius: 5,
    tension: 0.35,
    fill: false,
    borderWidth: 2.5,
  };

  return {
    type: 'line',
    data: { labels: points.map((point) => point.label), datasets: [income, expense] },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: motionOff() ? false : { duration: 450 },
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: cssVar('--ink'),
          titleColor: cssVar('--canvas'),
          bodyColor: cssVar('--canvas'),
          callbacks: {
            label: (item) => ` ${item.dataset.label ?? ''}: ${formatBRL(tooltipValue(item.parsed))}`,
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: tick },
          border: { display: false },
        },
        y: {
          beginAtZero: true,
          grid: { color: grid },
          ticks: {
            color: tick,
            maxTicksLimit: 5,
            callback: (value) => formatCompactBRL(Number(value)),
          },
          border: { display: false },
        },
      },
    },
  };
}

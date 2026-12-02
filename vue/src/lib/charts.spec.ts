import type { ChartConfiguration } from 'chart.js';
import { describe, expect, it, vi } from 'vitest';
import { ensureCharts, evolutionConfig, spendingConfig } from './charts';
import { formatBRL, formatCompactBRL, type CategoryTotal, type MonthPoint } from './finance';

const rows: CategoryTotal[] = [
  { categoryId: 'food', name: 'Alimentação', color: '#e0a15a', total: 120.5 },
  { categoryId: 'housing', name: 'Moradia', color: '#d97745', total: 80 },
];

const points: MonthPoint[] = [
  { month: '2026-10', label: 'out', income: 1000, expense: 400 },
  { month: '2026-11', label: 'nov', income: 0, expense: 0 },
];

function tooltipLabel(config: ChartConfiguration, item: { parsed: unknown; dataset?: { label?: string } }): string {
  const callback = config.options?.plugins?.tooltip?.callbacks?.label;
  if (typeof callback !== 'function') throw new Error('Tooltip sem rótulo');
  return String(callback.call({} as never, item as never));
}

describe('gráficos', () => {
  it('registra o Chart.js uma vez e monta o doughnut das despesas', () => {
    expect(() => {
      ensureCharts();
      ensureCharts();
    }).not.toThrow();

    const config = spendingConfig(rows);
    expect(config.type).toBe('doughnut');
    expect(config.data.labels).toEqual(['Alimentação', 'Moradia']);
    expect(config.data.datasets[0]).toMatchObject({
      data: [120.5, 80],
      backgroundColor: ['#e0a15a', '#d97745'],
    });
    expect(config.options?.cutout).toBe('68%');
    expect(tooltipLabel(config, { parsed: 120.5 })).toContain(formatBRL(120.5));
    expect(tooltipLabel(config, { parsed: { y: 12 } })).toContain(formatBRL(12));
    expect(tooltipLabel(config, { parsed: 'nada' })).toContain(formatBRL(0));
  });

  it('aceita um mês sem despesas', () => {
    const config = spendingConfig([]);
    expect(config.data.labels).toEqual([]);
    expect(config.data.datasets[0]?.data).toEqual([]);
  });

  it('monta a linha de receitas e despesas começando em zero', () => {
    const config = evolutionConfig(points);
    expect(config.type).toBe('line');
    expect(config.data.labels).toEqual(['out', 'nov']);
    expect(config.data.datasets.map((dataset) => dataset.label)).toEqual(['Receitas', 'Despesas']);
    expect(config.data.datasets.map((dataset) => dataset.data)).toEqual([
      [1000, 0],
      [400, 0],
    ]);
    expect(config.options?.scales?.['y']).toMatchObject({ beginAtZero: true });
    expect(tooltipLabel(config, { parsed: 80, dataset: { label: 'Despesas' } })).toContain('Despesas');
    expect(tooltipLabel(config, { parsed: 80, dataset: { label: 'Despesas' } })).toContain(formatBRL(80));

    const ticks = config.options?.scales?.['y']?.ticks;
    if (!ticks || typeof ticks.callback !== 'function') throw new Error('Eixo sem escala');
    expect(String(ticks.callback.call({} as never, 1500, 0, []))).toBe(formatCompactBRL(1500));
  });

  it('anima por padrão e desliga quando o usuário prefere menos movimento', () => {
    expect(spendingConfig(rows).options?.animation).toEqual({ duration: 450 });
    expect(evolutionConfig(points).options?.animation).toEqual({ duration: 450 });

    const spy = vi.spyOn(window, 'matchMedia').mockImplementation(
      (query: string) =>
        ({
          matches: query.includes('reduce'),
          media: query,
          onchange: null,
          addEventListener() {},
          removeEventListener() {},
          dispatchEvent() {
            return false;
          },
          addListener() {},
          removeListener() {},
        }) as MediaQueryList,
    );

    expect(spendingConfig(rows).options?.animation).toBe(false);
    expect(evolutionConfig(points).options?.animation).toBe(false);
    spy.mockRestore();
  });
});

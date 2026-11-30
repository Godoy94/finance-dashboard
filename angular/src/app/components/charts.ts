import { Component, DestroyRef, ElementRef, effect, inject, input, viewChild } from '@angular/core';
import { Chart } from 'chart.js';
import { ensureCharts, evolutionConfig, spendingConfig } from '../core/charts';
import { formatBRL, type CategoryTotal, type MonthPoint, type ThemeMode } from '../core/finance';

@Component({
  selector: 'app-charts',
  templateUrl: './charts.html',
})
export class Charts {
  readonly rows = input.required<CategoryTotal[]>();
  readonly points = input.required<MonthPoint[]>();
  readonly theme = input.required<ThemeMode>();
  protected readonly formatBRL = formatBRL;
  private readonly spendingCanvas = viewChild<ElementRef<HTMLCanvasElement>>('spending');
  private readonly evolutionCanvas = viewChild<ElementRef<HTMLCanvasElement>>('evolution');
  private spendingChart: Chart | null = null;
  private evolutionChart: Chart | null = null;

  constructor() {
    effect(() => {
      const rows = this.rows();
      const points = this.points();
      const theme = this.theme();
      const spending = this.spendingCanvas();
      const evolution = this.evolutionCanvas();
      ensureCharts();
      this.spendingChart?.destroy();
      this.evolutionChart?.destroy();
      this.spendingChart = spending && rows.length > 0 ? new Chart(spending.nativeElement, spendingConfig(rows)) : null;
      this.evolutionChart = evolution ? new Chart(evolution.nativeElement, evolutionConfig(points)) : null;
      void theme;
    });
    inject(DestroyRef).onDestroy(() => {
      this.spendingChart?.destroy();
      this.evolutionChart?.destroy();
    });
  }
}

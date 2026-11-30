import { Chart } from 'chart.js';
import { useEffect, useRef } from 'react';
import { ensureCharts, evolutionConfig, spendingConfig } from '../lib/charts';
import { formatBRL, type CategoryTotal, type MonthPoint, type ThemeMode } from '../lib/finance';

export function SpendingChart({ rows, theme }: { rows: CategoryTotal[]; theme: ThemeMode }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    ensureCharts();
    const chart = new Chart(canvas, spendingConfig(rows));
    return () => chart.destroy();
  }, [rows, theme]);

  return (
    <article className="card">
      <div className="card-head">
        <div>
          <h2>Por categoria</h2>
          <p>Despesas do mês selecionado.</p>
        </div>
      </div>
      {rows.length === 0 ? (
        <div className="empty">
          <p>Sem despesas neste mês.</p>
        </div>
      ) : (
        <>
          <div className="chart-frame">
            <canvas ref={canvasRef} aria-label="Gráfico de despesas por categoria" />
          </div>
          <ul className="legend">
            {rows.map((row) => (
              <li key={row.categoryId} className="legend-item">
                <span className="inline-meta">
                  <span className="dot" style={{ background: row.color }} />
                  {row.name}
                </span>
                <strong>{formatBRL(row.total)}</strong>
              </li>
            ))}
          </ul>
        </>
      )}
    </article>
  );
}

export function EvolutionChart({ points, theme }: { points: MonthPoint[]; theme: ThemeMode }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    ensureCharts();
    const chart = new Chart(canvas, evolutionConfig(points));
    return () => chart.destroy();
  }, [points, theme]);

  return (
    <article className="card">
      <div className="card-head">
        <div>
          <h2>Evolução</h2>
          <p>Receitas e despesas nos últimos 6 meses.</p>
        </div>
        <div className="chart-key" aria-hidden="true">
          <span>
            <i className="swatch" style={{ background: 'var(--accent)' }} /> Receitas
          </span>
          <span>
            <i className="swatch" style={{ background: 'var(--copper)' }} /> Despesas
          </span>
        </div>
      </div>
      <div className="chart-frame">
        <canvas ref={canvasRef} aria-label="Gráfico de evolução de receitas e despesas" />
      </div>
      <table className="sr-only">
        <caption>Evolução de receitas e despesas</caption>
        <thead>
          <tr>
            <th>Mês</th>
            <th>Receitas</th>
            <th>Despesas</th>
          </tr>
        </thead>
        <tbody>
          {points.map((point) => (
            <tr key={point.month}>
              <td>{point.label}</td>
              <td>{formatBRL(point.income)}</td>
              <td>{formatBRL(point.expense)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </article>
  );
}

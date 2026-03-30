import { useState, useEffect, useCallback } from 'react';
import { BarChart3, Play, RefreshCw } from 'lucide-react';
import { api } from '../api/client';
import type { EvaluationResults, MetricSet } from '../types';

function MetricBar({ value, max, color }: { value: number; max: number; color: string }) {
  const width = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div className="flex items-center gap-2 flex-1">
      <div className="flex-1 h-2 bg-surface-100 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full ${color}`}
          style={{ width: `${width}%` }}
        />
      </div>
      <span className="text-[11px] font-mono text-surface-600 w-12 text-right">
        {value.toFixed(3)}
      </span>
    </div>
  );
}

function SummaryCard({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <div className="card px-4 py-3">
      <p className="text-xs text-surface-500 mb-0.5">{label}</p>
      <p className="text-xl font-semibold text-surface-900">
        {value}
        {unit && <span className="text-sm text-surface-500 ml-1">{unit}</span>}
      </p>
    </div>
  );
}

function formatMetricValue(val: number | undefined): string {
  if (val === undefined || val === null) return '-';
  return (val > 0 ? '+' : '') + (val * 100).toFixed(1) + '%';
}

export function MetricsView() {
  const [data, setData] = useState<EvaluationResults | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [runMessage, setRunMessage] = useState<string | null>(null);

  const loadResults = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const results = await api.getEvaluationResults();
      setData(results);
    } catch {
      setError('Результаты оценки пока недоступны');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadResults();
  }, [loadResults]);

  async function handleRunEvaluation() {
    setRunning(true);
    setRunMessage(null);
    try {
      const result = await api.runEvaluation();
      setRunMessage(`Оценка запущена: ${result.status}`);
      // Reload results after a delay
      setTimeout(loadResults, 2000);
    } catch (err) {
      setRunMessage(err instanceof Error ? err.message : 'Ошибка запуска оценки');
    } finally {
      setRunning(false);
    }
  }

  function getMetricLabel(key: keyof MetricSet): string {
    const labels: Record<string, string> = {
      ndcg_10: 'nDCG@10',
      mrr: 'MRR',
      precision_5: 'P@5',
      recall_10: 'R@10',
    };
    return labels[key] || key;
  }

  const metricKeys: (keyof MetricSet)[] = ['ndcg_10', 'mrr', 'precision_5', 'recall_10'];

  // Compute summary
  const avgNdcgLift =
    data && data.scenarios.length > 0
      ? data.scenarios.reduce((sum, s) => {
          const base = s.metrics.baseline.ndcg_10;
          const pers = s.metrics.personalized.ndcg_10;
          return sum + (base > 0 ? (pers - base) / base : 0);
        }, 0) / data.scenarios.length
      : null;

  const avgMrrLift =
    data && data.scenarios.length > 0
      ? data.scenarios.reduce((sum, s) => {
          const base = s.metrics.baseline.mrr;
          const pers = s.metrics.personalized.mrr;
          return sum + (base > 0 ? (pers - base) / base : 0);
        }, 0) / data.scenarios.length
      : null;

  return (
    <div className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-surface-900">Метрики оценки</h2>
        <div className="flex items-center gap-2">
          <button onClick={loadResults} disabled={loading} className="btn-secondary px-3 py-1.5">
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          </button>
          <button
            onClick={handleRunEvaluation}
            disabled={running}
            className="btn-primary flex items-center gap-1.5 px-4 py-1.5"
          >
            <Play size={14} />
            {running ? 'Запуск...' : 'Запустить оценку'}
          </button>
        </div>
      </div>

      {runMessage && (
        <div className="card px-4 py-2 text-sm text-accent-700 bg-accent-50 border-accent-200">
          {runMessage}
        </div>
      )}

      {error && (
        <div className="card px-6 py-10 text-center">
          <BarChart3 size={32} className="mx-auto text-surface-300 mb-3" />
          <p className="text-sm text-surface-500">{error}</p>
          <p className="text-xs text-surface-400 mt-1">
            Запустите оценку для получения результатов
          </p>
        </div>
      )}

      {loading && !data && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            {[1, 2].map((i) => (
              <div key={i} className="card px-4 py-3 space-y-2">
                <div className="h-3 bg-surface-100 rounded w-24 animate-pulse" />
                <div className="h-6 bg-surface-100 rounded w-16 animate-pulse" />
              </div>
            ))}
          </div>
          <div className="card p-4 space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-8 bg-surface-100 rounded animate-pulse" />
            ))}
          </div>
        </div>
      )}

      {data && !loading && (
        <>
          {/* Summary cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <SummaryCard
              label="Среднее улучшение nDCG"
              value={avgNdcgLift !== null ? formatMetricValue(avgNdcgLift) : '-'}
            />
            <SummaryCard
              label="Среднее улучшение MRR"
              value={avgMrrLift !== null ? formatMetricValue(avgMrrLift) : '-'}
            />
            <SummaryCard
              label="Сценариев оценено"
              value={String(data.scenarios.length)}
            />
            <SummaryCard
              label="Последняя оценка"
              value={data.timestamp ? new Date(data.timestamp).toLocaleDateString('ru-RU') : '-'}
            />
          </div>

          {/* Per-scenario table */}
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-surface-200 bg-surface-50">
                    <th className="text-left px-3 py-2.5 text-xs font-semibold text-surface-500 uppercase tracking-wider">
                      Сценарий
                    </th>
                    {metricKeys.map((key) => (
                      <th
                        key={key}
                        colSpan={3}
                        className="text-center px-2 py-2.5 text-xs font-semibold text-surface-500 uppercase tracking-wider border-l border-surface-200"
                      >
                        {getMetricLabel(key)}
                      </th>
                    ))}
                  </tr>
                  <tr className="border-b border-surface-100 bg-surface-50">
                    <th className="px-3 py-1" />
                    {metricKeys.map((key) => (
                      <Fragment key={key}>
                        <th className="text-center px-1 py-1 text-[10px] text-surface-400 border-l border-surface-200">
                          Баз.
                        </th>
                        <th className="text-center px-1 py-1 text-[10px] text-surface-400">
                          Гибр.
                        </th>
                        <th className="text-center px-1 py-1 text-[10px] text-surface-400">
                          Перс.
                        </th>
                      </Fragment>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.scenarios.map((scenario, idx) => (
                    <tr
                      key={scenario.scenario_id}
                      className={idx % 2 === 0 ? 'bg-white' : 'bg-surface-50/50'}
                    >
                      <td className="px-3 py-2.5">
                        <p className="font-medium text-surface-800 text-xs">{scenario.scenario_id}</p>
                        <p className="text-[11px] text-surface-500 truncate max-w-[200px]">
                          {scenario.query}
                        </p>
                      </td>
                      {metricKeys.map((key) => (
                        <Fragment key={key}>
                          <td className="text-center px-1.5 py-2.5 font-mono text-[11px] text-surface-600 border-l border-surface-100">
                            {scenario.metrics.baseline[key].toFixed(3)}
                          </td>
                          <td className="text-center px-1.5 py-2.5 font-mono text-[11px] text-surface-600">
                            {scenario.metrics.hybrid[key].toFixed(3)}
                          </td>
                          <td className="text-center px-1.5 py-2.5 font-mono text-[11px] font-medium">
                            <span
                              className={
                                scenario.metrics.personalized[key] > scenario.metrics.baseline[key]
                                  ? 'text-emerald-600'
                                  : scenario.metrics.personalized[key] < scenario.metrics.baseline[key]
                                    ? 'text-rose-600'
                                    : 'text-surface-600'
                              }
                            >
                              {scenario.metrics.personalized[key].toFixed(3)}
                            </span>
                          </td>
                        </Fragment>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Visual comparison bars */}
          <div className="card p-4">
            <h3 className="section-title mb-3">Сравнение по сценариям (nDCG@10)</h3>
            <div className="space-y-3">
              {data.scenarios.map((scenario) => {
                const maxVal = Math.max(
                  scenario.metrics.baseline.ndcg_10,
                  scenario.metrics.hybrid.ndcg_10,
                  scenario.metrics.personalized.ndcg_10,
                  0.001
                );
                return (
                  <div key={scenario.scenario_id} className="space-y-1">
                    <p className="text-xs font-medium text-surface-700 truncate">
                      {scenario.query}
                    </p>
                    <div className="flex items-center gap-2 pl-2">
                      <span className="text-[10px] text-surface-400 w-10">Баз.</span>
                      <MetricBar
                        value={scenario.metrics.baseline.ndcg_10}
                        max={maxVal}
                        color="bg-surface-400"
                      />
                    </div>
                    <div className="flex items-center gap-2 pl-2">
                      <span className="text-[10px] text-surface-400 w-10">Гибр.</span>
                      <MetricBar
                        value={scenario.metrics.hybrid.ndcg_10}
                        max={maxVal}
                        color="bg-accent-300"
                      />
                    </div>
                    <div className="flex items-center gap-2 pl-2">
                      <span className="text-[10px] text-surface-400 w-10">Перс.</span>
                      <MetricBar
                        value={scenario.metrics.personalized.ndcg_10}
                        max={maxVal}
                        color="bg-accent-600"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// Fragment shim for JSX (React 18 already has it, but we import for clarity)
function Fragment({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

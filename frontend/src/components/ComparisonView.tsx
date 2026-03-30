import { useState, useCallback } from 'react';
import { ArrowUp, ArrowDown, Minus, Clock } from 'lucide-react';
import { SearchBar } from './SearchBar';
import { ResultCard } from './ResultCard';
import { api } from '../api/client';
import type { CompareResponse } from '../types';

interface ComparisonViewProps {
  userId: string;
  initialQuery?: string;
  onProfileUpdate: () => void;
}

function SkeletonColumn() {
  return (
    <div className="space-y-2">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="card p-3 space-y-2">
          <div className="h-4 bg-surface-100 rounded w-3/4 animate-pulse" />
          <div className="h-3 bg-surface-100 rounded w-1/2 animate-pulse" />
          <div className="h-3 bg-surface-100 rounded w-full animate-pulse" />
        </div>
      ))}
    </div>
  );
}

export function ComparisonView({ userId, initialQuery, onProfileUpdate }: ComparisonViewProps) {
  const [query, setQuery] = useState(initialQuery || '');
  const [data, setData] = useState<CompareResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runComparison = useCallback(
    async (q: string) => {
      if (!q.trim()) return;
      setQuery(q);
      setLoading(true);
      setError(null);
      try {
        const result = await api.compare(q, userId);
        setData(result);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Ошибка сравнения');
      } finally {
        setLoading(false);
      }
    },
    [userId]
  );

  const upCount = data ? data.movements.filter((m) => m.direction === 'up').length : 0;
  const downCount = data ? data.movements.filter((m) => m.direction === 'down').length : 0;
  const sameCount = data ? data.movements.filter((m) => m.direction === 'same').length : 0;

  return (
    <div className="flex flex-col gap-4">
      <SearchBar
        value={query}
        onChange={setQuery}
        onSubmit={runComparison}
        loading={loading}
      />

      {error && (
        <div className="card px-4 py-3 border-rose-200 bg-rose-50">
          <p className="text-sm text-rose-700">{error}</p>
        </div>
      )}

      {/* Movement summary */}
      {data && !loading && (
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-4 text-xs">
            <span className="flex items-center gap-1 text-emerald-600">
              <ArrowUp size={14} />
              {upCount} поднялись
            </span>
            <span className="flex items-center gap-1 text-rose-600">
              <ArrowDown size={14} />
              {downCount} опустились
            </span>
            <span className="flex items-center gap-1 text-surface-500">
              <Minus size={14} />
              {sameCount} без изменений
            </span>
          </div>
          <span className="text-xs text-surface-400 flex items-center gap-1 ml-auto">
            <Clock size={14} />
            {data.timing_ms.toFixed(0)} мс
          </span>
        </div>
      )}

      {/* Side-by-side columns */}
      {loading && (
        <div className="grid grid-cols-2 gap-4">
          <div>
            <h3 className="text-sm font-semibold text-surface-700 mb-2">Базовый</h3>
            <SkeletonColumn />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-surface-700 mb-2">Персонализированный</h3>
            <SkeletonColumn />
          </div>
        </div>
      )}

      {!loading && data && (
        <div className="grid grid-cols-2 gap-4">
          {/* Baseline column */}
          <div>
            <h3 className="text-sm font-semibold text-surface-700 mb-2 px-1">Базовый</h3>
            <div className="space-y-2">
              {data.baseline.results.map((r) => {
                const movement = data.movements.find((m) => m.product_id === r.id);
                return (
                  <div key={r.id} className="relative">
                    <ResultCard
                      result={r}
                      mode="baseline"
                      userId={userId}
                      query={query}
                      onProfileUpdate={onProfileUpdate}
                    />
                    {movement && movement.direction !== 'same' && (
                      <div
                        className={`absolute -right-2 top-3 flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-medium shadow-sm ${
                          movement.direction === 'up'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}
                      >
                        {movement.direction === 'up' ? (
                          <ArrowUp size={10} />
                        ) : (
                          <ArrowDown size={10} />
                        )}
                        {Math.abs(movement.delta)}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Personalized column */}
          <div>
            <h3 className="text-sm font-semibold text-surface-700 mb-2 px-1">
              Персонализированный
            </h3>
            <div className="space-y-2">
              {data.personalized.results.map((r) => {
                const movement = data.movements.find((m) => m.product_id === r.id);
                return (
                  <div key={r.id} className="relative">
                    <ResultCard
                      result={r}
                      mode="personalized"
                      userId={userId}
                      query={query}
                      onProfileUpdate={onProfileUpdate}
                    />
                    {movement && movement.direction !== 'same' && (
                      <div
                        className={`absolute -left-2 top-3 flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-medium shadow-sm ${
                          movement.direction === 'up'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}
                      >
                        {movement.direction === 'up' ? (
                          <ArrowUp size={10} />
                        ) : (
                          <ArrowDown size={10} />
                        )}
                        {Math.abs(movement.delta)}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Empty state */}
      {!loading && !data && !error && (
        <div className="card px-6 py-16 text-center">
          <p className="text-sm text-surface-500">
            Введите запрос для сравнения базового и персонализированного ранжирования
          </p>
          <p className="text-xs text-surface-400 mt-1">
            Результаты будут показаны в двух колонках с индикаторами перемещения
          </p>
        </div>
      )}
    </div>
  );
}

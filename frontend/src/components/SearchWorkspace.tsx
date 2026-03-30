import { SearchBar } from './SearchBar';
import { RankingModeSwitch } from './RankingModeSwitch';
import { ResultCard } from './ResultCard';
import { Clock, Package } from 'lucide-react';
import type { SearchResponse, RankingMode } from '../types';

interface SearchWorkspaceProps {
  query: string;
  mode: RankingMode;
  results: SearchResponse | null;
  loading: boolean;
  error: string | null;
  userId: string;
  onQueryChange: (q: string) => void;
  onModeChange: (m: RankingMode) => void;
  onSearch: (q: string, m: RankingMode) => void;
  onProfileUpdate: () => void;
}

function SkeletonCard() {
  return (
    <div className="card p-0 overflow-hidden">
      <div className="flex">
        <div className="w-10 bg-surface-50 border-r border-surface-200" />
        <div className="flex-1 p-3 space-y-2">
          <div className="flex justify-between">
            <div className="space-y-1.5 flex-1">
              <div className="h-4 bg-surface-100 rounded w-3/4 animate-pulse" />
              <div className="h-3 bg-surface-100 rounded w-1/3 animate-pulse" />
            </div>
            <div className="h-4 bg-surface-100 rounded w-16 animate-pulse" />
          </div>
          <div className="h-3 bg-surface-100 rounded w-full animate-pulse" />
          <div className="h-3 bg-surface-100 rounded w-2/3 animate-pulse" />
          <div className="h-1 bg-surface-100 rounded-full w-full animate-pulse" />
          <div className="flex gap-2 pt-1">
            <div className="h-6 bg-surface-100 rounded w-20 animate-pulse" />
            <div className="h-6 bg-surface-100 rounded w-20 animate-pulse" />
            <div className="h-6 bg-surface-100 rounded w-20 animate-pulse" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function SearchWorkspace({
  query,
  mode,
  results,
  loading,
  error,
  userId,
  onQueryChange,
  onModeChange,
  onSearch,
  onProfileUpdate,
}: SearchWorkspaceProps) {
  function handleSubmit(q: string) {
    onSearch(q, mode);
  }

  return (
    <div className="flex flex-col gap-4">
      <SearchBar
        value={query}
        onChange={onQueryChange}
        onSubmit={handleSubmit}
        loading={loading}
      />

      <RankingModeSwitch mode={mode} onChange={(m) => {
        onModeChange(m);
        if (query.trim()) {
          onSearch(query, m);
        }
      }} />

      {/* Error state */}
      {error && (
        <div className="card px-4 py-3 border-rose-200 bg-rose-50">
          <p className="text-sm text-rose-700">{error}</p>
        </div>
      )}

      {/* Results metadata */}
      {results && !loading && (
        <div className="flex items-center gap-4 text-xs text-surface-500">
          <span className="flex items-center gap-1">
            <Package size={14} />
            Найдено: {results.total_found}
          </span>
          <span className="flex items-center gap-1">
            <Clock size={14} />
            {results.timing_ms.toFixed(0)} мс
          </span>
        </div>
      )}

      {/* Loading skeletons */}
      {loading && (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      )}

      {/* Results list */}
      {!loading && results && results.results.length > 0 && (
        <div className="space-y-2">
          {results.results.map((r) => (
            <ResultCard
              key={r.id}
              result={r}
              mode={mode}
              userId={userId}
              query={query}
              onProfileUpdate={onProfileUpdate}
            />
          ))}
        </div>
      )}

      {/* Empty search result */}
      {!loading && results && results.results.length === 0 && (
        <div className="card px-6 py-10 text-center">
          <p className="text-sm text-surface-500">
            По запросу "{results.query}" ничего не найдено
          </p>
          <p className="text-xs text-surface-400 mt-1">
            Попробуйте изменить запрос или параметры поиска
          </p>
        </div>
      )}

      {/* Initial empty state */}
      {!loading && !results && !error && (
        <div className="card px-6 py-16 text-center">
          <Package size={32} className="mx-auto text-surface-300 mb-3" />
          <p className="text-sm text-surface-500">
            Введите запрос для поиска
          </p>
          <p className="text-xs text-surface-400 mt-1">
            Или выберите один из быстрых запросов выше
          </p>
        </div>
      )}
    </div>
  );
}

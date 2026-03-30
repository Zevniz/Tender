import { useState, useEffect } from 'react';
import { Search } from 'lucide-react';
import { api } from '../api/client';
import type { Scenario } from '../types';

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (query: string) => void;
  loading?: boolean;
}

export function SearchBar({ value, onChange, onSubmit, loading }: SearchBarProps) {
  const [scenarios, setScenarios] = useState<Scenario[]>([]);

  useEffect(() => {
    api.getScenarios().then((data) => setScenarios(data.scenarios)).catch(() => {});
  }, []);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (value.trim()) {
      onSubmit(value.trim());
    }
  }

  function handleChipClick(query: string) {
    onChange(query);
    onSubmit(query);
  }

  return (
    <div className="flex flex-col gap-2">
      <form onSubmit={handleSubmit} className="flex gap-2">
        <div className="relative flex-1">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-surface-400"
          />
          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Поиск товаров..."
            className="input-field pl-10 py-2.5 text-base"
            disabled={loading}
          />
        </div>
        <button
          type="submit"
          disabled={loading || !value.trim()}
          className="btn-primary px-6"
        >
          {loading ? 'Поиск...' : 'Найти'}
        </button>
      </form>

      {scenarios.length > 0 && (
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs text-surface-500">Быстрый доступ:</span>
          {scenarios.map((s) => (
            <button
              key={s.id}
              onClick={() => handleChipClick(s.query)}
              className="px-2.5 py-1 text-xs rounded-full border border-surface-300
                         bg-white text-surface-600 hover:bg-surface-50 hover:border-surface-400
                         transition-colors"
              title={s.description}
            >
              {s.query}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

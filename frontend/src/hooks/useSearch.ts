import { useState, useCallback } from 'react';
import { api } from '../api/client';
import type { SearchResponse, CompareResponse, RankingMode } from '../types';

interface UseSearchState {
  query: string;
  mode: RankingMode;
  results: SearchResponse | null;
  comparison: CompareResponse | null;
  loading: boolean;
  error: string | null;
}

export function useSearch(userId: string) {
  const [state, setState] = useState<UseSearchState>({
    query: '',
    mode: 'personalized',
    results: null,
    comparison: null,
    loading: false,
    error: null,
  });

  const setMode = useCallback((mode: RankingMode) => {
    setState((prev) => ({ ...prev, mode }));
  }, []);

  const setQuery = useCallback((query: string) => {
    setState((prev) => ({ ...prev, query }));
  }, []);

  const search = useCallback(
    async (query: string, mode: RankingMode) => {
      if (!query.trim()) return;
      setState((prev) => ({
        ...prev,
        query,
        mode,
        loading: true,
        error: null,
        comparison: null,
      }));
      try {
        const results = await api.search(query, userId, mode);
        setState((prev) => ({ ...prev, results, loading: false }));
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Ошибка поиска';
        setState((prev) => ({ ...prev, error: message, loading: false }));
      }
    },
    [userId]
  );

  const compare = useCallback(
    async (query: string) => {
      if (!query.trim()) return;
      setState((prev) => ({
        ...prev,
        query,
        loading: true,
        error: null,
        results: null,
      }));
      try {
        const comparison = await api.compare(query, userId);
        setState((prev) => ({ ...prev, comparison, loading: false }));
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Ошибка сравнения';
        setState((prev) => ({ ...prev, error: message, loading: false }));
      }
    },
    [userId]
  );

  const clearResults = useCallback(() => {
    setState((prev) => ({
      ...prev,
      results: null,
      comparison: null,
      error: null,
    }));
  }, []);

  return {
    query: state.query,
    mode: state.mode,
    results: state.results,
    comparison: state.comparison,
    loading: state.loading,
    error: state.error,
    setMode,
    setQuery,
    search,
    compare,
    clearResults,
  };
}

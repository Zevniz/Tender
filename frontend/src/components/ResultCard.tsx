import { useState } from 'react';
import { Eye, Heart, ShoppingCart } from 'lucide-react';
import { api } from '../api/client';
import { ExplanationBadge } from './ExplanationBadge';
import type { SearchResult, RankingMode } from '../types';

interface ResultCardProps {
  result: SearchResult;
  mode: RankingMode;
  userId: string;
  query: string;
  onProfileUpdate?: () => void;
}

const priceFormatter = new Intl.NumberFormat('ru-RU', {
  style: 'decimal',
  maximumFractionDigits: 0,
});

export function ResultCard({ result, mode, userId, query, onProfileUpdate }: ResultCardProps) {
  const [interacting, setInteracting] = useState<string | null>(null);

  async function handleAction(action: 'click' | 'favorite' | 'add_to_cart') {
    setInteracting(action);
    try {
      const resp = await api.interact(userId, result.id, action, query);
      if (resp.profile_updated && onProfileUpdate) {
        onProfileUpdate();
      }
    } catch {
      // Silently handle — non-critical action
    } finally {
      setInteracting(null);
    }
  }

  const maxScore = 1;
  const scoreWidth = Math.min(100, Math.max(0, (result.score / maxScore) * 100));
  const showExplanation = mode !== 'baseline' && result.explanation;

  return (
    <div className="card p-0 overflow-hidden hover:shadow-md transition-shadow duration-150">
      <div className="flex">
        {/* Rank indicator */}
        <div className="flex-shrink-0 w-10 bg-surface-50 flex items-start justify-center pt-4 border-r border-surface-200">
          <span className="text-sm font-semibold text-surface-400">
            {result.rank}
          </span>
        </div>

        <div className="flex-1 p-3 min-w-0">
          {/* Header row */}
          <div className="flex items-start justify-between gap-3 mb-1.5">
            <div className="min-w-0 flex-1">
              <h3 className="text-sm font-semibold text-surface-900 leading-snug truncate">
                {result.name}
              </h3>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-xs text-surface-500">{result.category}</span>
                {result.brand && (
                  <>
                    <span className="text-surface-300 text-xs">/</span>
                    <span className="text-xs text-surface-600 font-medium">{result.brand}</span>
                  </>
                )}
              </div>
            </div>
            <div className="flex-shrink-0 text-right">
              <span className="text-sm font-semibold text-surface-900 whitespace-nowrap">
                {priceFormatter.format(result.price)} {result.currency === 'RUB' ? '\u20BD' : result.currency}
              </span>
            </div>
          </div>

          {/* Description */}
          {result.description && (
            <p className="text-xs text-surface-600 line-clamp-2 mb-2">
              {result.description}
            </p>
          )}

          {/* Score bar */}
          <div className="mb-2">
            <div className="flex items-center gap-2">
              <div className="flex-1 h-1 bg-surface-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-accent-400 rounded-full transition-all duration-300"
                  style={{ width: `${scoreWidth}%` }}
                />
              </div>
              <span className="text-[10px] font-mono text-surface-400 w-10 text-right">
                {result.score.toFixed(3)}
              </span>
            </div>
          </div>

          {/* Explanation factors */}
          {showExplanation && result.explanation.factors.length > 0 && (
            <div className="flex flex-wrap gap-1 mb-2">
              {result.explanation.factors.map((f, i) => (
                <ExplanationBadge key={i} factor={f} />
              ))}
            </div>
          )}

          {/* Explanation summary */}
          {showExplanation && result.explanation.summary && (
            <p className="text-[11px] text-surface-500 italic mb-2 leading-relaxed">
              {result.explanation.summary}
            </p>
          )}

          {/* Actions */}
          <div className="flex items-center gap-1 pt-1 border-t border-surface-100">
            <button
              onClick={() => handleAction('click')}
              disabled={interacting === 'click'}
              className="flex items-center gap-1 px-2 py-1 text-xs text-surface-600
                         hover:text-accent-600 hover:bg-accent-50 rounded transition-colors"
            >
              <Eye size={14} />
              <span>Подробнее</span>
            </button>
            <button
              onClick={() => handleAction('favorite')}
              disabled={interacting === 'favorite'}
              className="flex items-center gap-1 px-2 py-1 text-xs text-surface-600
                         hover:text-rose-600 hover:bg-rose-50 rounded transition-colors"
            >
              <Heart size={14} />
              <span>В избранное</span>
            </button>
            <button
              onClick={() => handleAction('add_to_cart')}
              disabled={interacting === 'add_to_cart'}
              className="flex items-center gap-1 px-2 py-1 text-xs text-surface-600
                         hover:text-emerald-600 hover:bg-emerald-50 rounded transition-colors"
            >
              <ShoppingCart size={14} />
              <span>В корзину</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

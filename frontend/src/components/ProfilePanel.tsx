import { useState, useEffect, useCallback, useRef } from 'react';
import { PanelRightClose, PanelRightOpen, RefreshCw } from 'lucide-react';
import { api } from '../api/client';
import type { UserProfile } from '../types';

interface ProfilePanelProps {
  userId: string;
  refreshSignal: number;
}

export function ProfilePanel({ userId, refreshSignal }: ProfilePanelProps) {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [collapsed, setCollapsed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [highlight, setHighlight] = useState(false);
  const prevSignal = useRef(refreshSignal);

  const loadProfile = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await api.getUserProfile(userId);
      setProfile(data);
    } catch {
      setError('Не удалось загрузить профиль');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  useEffect(() => {
    if (refreshSignal > prevSignal.current) {
      prevSignal.current = refreshSignal;
      loadProfile().then(() => {
        setHighlight(true);
        setTimeout(() => setHighlight(false), 1200);
      });
    }
  }, [refreshSignal, loadProfile]);

  if (collapsed) {
    return (
      <div className="flex flex-col items-center py-3 px-1 border-l border-surface-200 bg-white">
        <button
          onClick={() => setCollapsed(false)}
          className="p-1.5 rounded hover:bg-surface-50 transition-colors"
          title="Развернуть профиль"
        >
          <PanelRightOpen size={16} className="text-surface-500" />
        </button>
      </div>
    );
  }

  return (
    <div
      className={`w-72 flex-shrink-0 border-l border-surface-200 bg-white overflow-y-auto
                  transition-all duration-150 ${highlight ? 'ring-2 ring-accent-200' : ''}`}
    >
      {/* Header */}
      <div className="sticky top-0 bg-white border-b border-surface-100 px-4 py-3 flex items-center justify-between z-10">
        <span className="section-title">Профиль пользователя</span>
        <div className="flex items-center gap-1">
          <button
            onClick={loadProfile}
            disabled={loading}
            className="p-1 rounded hover:bg-surface-50 transition-colors"
            title="Обновить профиль"
          >
            <RefreshCw size={14} className={`text-surface-400 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={() => setCollapsed(true)}
            className="p-1 rounded hover:bg-surface-50 transition-colors"
            title="Свернуть"
          >
            <PanelRightClose size={14} className="text-surface-400" />
          </button>
        </div>
      </div>

      {error && (
        <div className="px-4 py-3 text-sm text-rose-600">{error}</div>
      )}

      {loading && !profile && (
        <div className="px-4 py-4 space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="space-y-2">
              <div className="h-3 bg-surface-100 rounded w-24 animate-pulse" />
              <div className="h-4 bg-surface-100 rounded w-full animate-pulse" />
            </div>
          ))}
        </div>
      )}

      {profile && (
        <div className="px-4 py-3 space-y-4">
          {/* User info */}
          <div>
            <h3 className="text-sm font-semibold text-surface-900">{profile.name}</h3>
            <p className="text-xs text-surface-500">{profile.role}</p>
            <p className="text-xs text-surface-500">{profile.department}</p>
          </div>

          {/* Confidence */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="section-title">Уверенность профиля</span>
              <span className="text-xs font-mono text-surface-600">
                {(profile.confidence * 100).toFixed(0)}%
              </span>
            </div>
            <div className="h-1.5 bg-surface-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-accent-500 rounded-full transition-all duration-300"
                style={{ width: `${profile.confidence * 100}%` }}
              />
            </div>
          </div>

          {/* Short-term signals */}
          <div>
            <h4 className="section-title mb-2">Краткосрочные сигналы</h4>

            {profile.short_term.recent_queries.length > 0 && (
              <div className="mb-2">
                <p className="text-[11px] text-surface-500 mb-1">Последние запросы</p>
                <div className="flex flex-wrap gap-1">
                  {profile.short_term.recent_queries.map((q, i) => (
                    <span key={i} className="badge-accent">{q}</span>
                  ))}
                </div>
              </div>
            )}

            {profile.short_term.recent_categories.length > 0 && (
              <div className="mb-2">
                <p className="text-[11px] text-surface-500 mb-1">Категории</p>
                <div className="flex flex-wrap gap-1">
                  {profile.short_term.recent_categories.map((c, i) => (
                    <span key={i} className="badge-neutral">{c}</span>
                  ))}
                </div>
              </div>
            )}

            {profile.short_term.recent_brands.length > 0 && (
              <div className="mb-2">
                <p className="text-[11px] text-surface-500 mb-1">Бренды</p>
                <div className="flex flex-wrap gap-1">
                  {profile.short_term.recent_brands.map((b, i) => (
                    <span key={i} className="badge-neutral">{b}</span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Long-term profile */}
          <div>
            <h4 className="section-title mb-2">Долгосрочный профиль</h4>

            {/* Preferred categories */}
            {Object.keys(profile.long_term.preferred_categories).length > 0 && (
              <div className="mb-3">
                <p className="text-[11px] text-surface-500 mb-1.5">Предпочитаемые категории</p>
                <div className="space-y-1">
                  {Object.entries(profile.long_term.preferred_categories)
                    .sort(([, a], [, b]) => b - a)
                    .slice(0, 5)
                    .map(([name, value]) => {
                      const maxVal = Math.max(
                        ...Object.values(profile.long_term.preferred_categories)
                      );
                      const width = maxVal > 0 ? (value / maxVal) * 100 : 0;
                      return (
                        <div key={name} className="flex items-center gap-2">
                          <span className="text-[11px] text-surface-700 w-24 truncate flex-shrink-0">
                            {name}
                          </span>
                          <div className="flex-1 h-1.5 bg-surface-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-accent-300 rounded-full"
                              style={{ width: `${width}%` }}
                            />
                          </div>
                          <span className="text-[10px] font-mono text-surface-400 w-8 text-right">
                            {value.toFixed(1)}
                          </span>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}

            {/* Preferred brands */}
            {Object.keys(profile.long_term.preferred_brands).length > 0 && (
              <div className="mb-3">
                <p className="text-[11px] text-surface-500 mb-1.5">Предпочитаемые бренды</p>
                <div className="space-y-1">
                  {Object.entries(profile.long_term.preferred_brands)
                    .sort(([, a], [, b]) => b - a)
                    .slice(0, 5)
                    .map(([name, value]) => {
                      const maxVal = Math.max(
                        ...Object.values(profile.long_term.preferred_brands)
                      );
                      const width = maxVal > 0 ? (value / maxVal) * 100 : 0;
                      return (
                        <div key={name} className="flex items-center gap-2">
                          <span className="text-[11px] text-surface-700 w-24 truncate flex-shrink-0">
                            {name}
                          </span>
                          <div className="flex-1 h-1.5 bg-surface-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-accent-200 rounded-full"
                              style={{ width: `${width}%` }}
                            />
                          </div>
                          <span className="text-[10px] font-mono text-surface-400 w-8 text-right">
                            {value.toFixed(1)}
                          </span>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}

            {/* Price sensitivity & Quality preference */}
            <div className="space-y-2">
              <div>
                <div className="flex items-center justify-between mb-0.5">
                  <span className="text-[11px] text-surface-500">Чувствительность к цене</span>
                  <span className="text-[10px] font-mono text-surface-400">
                    {profile.long_term.price_sensitivity.toFixed(2)}
                  </span>
                </div>
                <div className="h-1 bg-surface-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-amber-400 rounded-full"
                    style={{ width: `${profile.long_term.price_sensitivity * 100}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-0.5">
                  <span className="text-[11px] text-surface-500">Предпочтение качества</span>
                  <span className="text-[10px] font-mono text-surface-400">
                    {profile.long_term.quality_preference.toFixed(2)}
                  </span>
                </div>
                <div className="h-1 bg-surface-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-400 rounded-full"
                    style={{ width: `${profile.long_term.quality_preference * 100}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

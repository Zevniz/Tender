import { useState, useEffect, useCallback } from 'react';
import { Play, ChevronRight, RotateCcw, CheckCircle2, Search, BarChart3, MousePointerClick, UserCheck } from 'lucide-react';
import { api } from '../api/client';
import { ResultCard } from './ResultCard';
import type { Scenario, CompareResponse } from '../types';

interface ScenarioWalkthroughProps {
  userId: string;
  onSwitchUser: (userId: string) => void;
  onProfileUpdate: () => void;
}

interface WalkthroughState {
  scenario: Scenario;
  step: number;
  comparison: CompareResponse | null;
  loading: boolean;
  clickedProduct: string | null;
  profileUpdated: boolean;
}

const STEPS = [
  { label: 'Запрос введен', icon: Search },
  { label: 'Базовые результаты', icon: BarChart3 },
  { label: 'Персонализированные результаты', icon: BarChart3 },
  { label: 'Клик по товару', icon: MousePointerClick },
  { label: 'Профиль обновлен', icon: UserCheck },
];

export function ScenarioWalkthrough({ userId, onSwitchUser, onProfileUpdate }: ScenarioWalkthroughProps) {
  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [walkthrough, setWalkthrough] = useState<WalkthroughState | null>(null);

  useEffect(() => {
    api
      .getScenarios()
      .then((data) => {
        setScenarios(data.scenarios);
        setLoading(false);
      })
      .catch(() => {
        setError('Не удалось загрузить сценарии');
        setLoading(false);
      });
  }, []);

  const startWalkthrough = useCallback(
    async (scenario: Scenario) => {
      // Switch to the scenario's user
      if (scenario.user_id && scenario.user_id !== userId) {
        onSwitchUser(scenario.user_id);
      }

      setWalkthrough({
        scenario,
        step: 0,
        comparison: null,
        loading: true,
        clickedProduct: null,
        profileUpdated: false,
      });

      try {
        const effectiveUserId = scenario.user_id || userId;
        const comparison = await api.compare(scenario.query, effectiveUserId);
        setWalkthrough((prev) =>
          prev ? { ...prev, comparison, loading: false } : null
        );
      } catch {
        setWalkthrough((prev) =>
          prev ? { ...prev, loading: false } : null
        );
      }
    },
    [userId, onSwitchUser]
  );

  function nextStep() {
    setWalkthrough((prev) => {
      if (!prev) return null;
      return { ...prev, step: Math.min(prev.step + 1, STEPS.length - 1) };
    });
  }

  async function handleProductClick(productId: string) {
    if (!walkthrough) return;

    setWalkthrough((prev) => (prev ? { ...prev, clickedProduct: productId } : null));

    try {
      const effectiveUserId = walkthrough.scenario.user_id || userId;
      const resp = await api.interact(effectiveUserId, productId, 'click', walkthrough.scenario.query);
      if (resp.profile_updated) {
        setWalkthrough((prev) => (prev ? { ...prev, profileUpdated: true } : null));
        onProfileUpdate();
      }
      // Auto-advance to step 4 (profile updated)
      setWalkthrough((prev) =>
        prev ? { ...prev, step: 4, profileUpdated: resp.profile_updated } : null
      );
    } catch {
      // Non-critical, continue
      setWalkthrough((prev) => (prev ? { ...prev, step: 4 } : null));
    }
  }

  function resetWalkthrough() {
    setWalkthrough(null);
  }

  // Scenario list view
  if (!walkthrough) {
    return (
      <div className="flex flex-col gap-4">
        <h2 className="text-lg font-semibold text-surface-900">Сценарии демонстрации</h2>
        <p className="text-sm text-surface-500">
          Выберите сценарий для пошаговой демонстрации персонализированного поиска
        </p>

        {error && (
          <div className="card px-4 py-3 border-rose-200 bg-rose-50">
            <p className="text-sm text-rose-700">{error}</p>
          </div>
        )}

        {loading && (
          <div className="space-y-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="card p-4 space-y-2">
                <div className="h-4 bg-surface-100 rounded w-1/3 animate-pulse" />
                <div className="h-3 bg-surface-100 rounded w-full animate-pulse" />
              </div>
            ))}
          </div>
        )}

        {!loading && scenarios.length === 0 && !error && (
          <div className="card px-6 py-10 text-center">
            <p className="text-sm text-surface-500">Сценарии не найдены</p>
          </div>
        )}

        <div className="space-y-2">
          {scenarios.map((scenario) => (
            <div key={scenario.id} className="card p-4 hover:shadow-md transition-shadow duration-150">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-semibold text-surface-900">{scenario.name}</h3>
                  <p className="text-xs text-surface-500 mt-0.5">{scenario.description}</p>
                  <div className="flex items-center gap-2 mt-2">
                    <span className="badge-accent">{scenario.query}</span>
                    {scenario.user_id && (
                      <span className="badge-neutral">Пользователь: {scenario.user_id}</span>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => startWalkthrough(scenario)}
                  className="btn-primary flex items-center gap-1.5 px-3 py-1.5 flex-shrink-0"
                >
                  <Play size={14} />
                  Запустить
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Walkthrough active view
  const { scenario, step, comparison } = walkthrough;

  return (
    <div className="flex flex-col gap-4">
      {/* Walkthrough header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-surface-900">{scenario.name}</h2>
          <p className="text-xs text-surface-500">{scenario.description}</p>
        </div>
        <button
          onClick={resetWalkthrough}
          className="btn-secondary flex items-center gap-1.5 px-3 py-1.5"
        >
          <RotateCcw size={14} />
          К списку
        </button>
      </div>

      {/* Step indicators */}
      <div className="flex items-center gap-1">
        {STEPS.map((s, i) => {
          const Icon = s.icon;
          const isActive = i === step;
          const isDone = i < step;
          return (
            <div key={i} className="flex items-center gap-1 flex-1">
              <button
                onClick={() => {
                  if (i <= step || (i === step + 1 && !walkthrough.loading)) {
                    setWalkthrough((prev) => prev ? { ...prev, step: i } : null);
                  }
                }}
                className={`flex items-center gap-1.5 px-2 py-1.5 rounded text-xs font-medium transition-colors w-full ${
                  isActive
                    ? 'bg-accent-600 text-white'
                    : isDone
                      ? 'bg-accent-50 text-accent-700'
                      : 'bg-surface-100 text-surface-400'
                }`}
              >
                {isDone ? (
                  <CheckCircle2 size={14} />
                ) : (
                  <Icon size={14} />
                )}
                <span className="truncate">{s.label}</span>
              </button>
              {i < STEPS.length - 1 && (
                <ChevronRight size={14} className="text-surface-300 flex-shrink-0" />
              )}
            </div>
          );
        })}
      </div>

      {/* Step content */}
      <div className="card p-4">
        {/* Step 0: Query entered */}
        {step === 0 && (
          <div className="text-center py-6">
            <p className="text-sm text-surface-600 mb-2">Запрос:</p>
            <p className="text-lg font-semibold text-surface-900 mb-4">
              "{scenario.query}"
            </p>
            <p className="text-xs text-surface-500 mb-4">
              Пользователь: {scenario.user_id || userId}
            </p>
            <button onClick={nextStep} className="btn-primary">
              Показать результаты
            </button>
          </div>
        )}

        {/* Step 1: Baseline results */}
        {step === 1 && (
          <div>
            <h3 className="text-sm font-semibold text-surface-700 mb-3">
              Базовое ранжирование (без персонализации)
            </h3>
            {walkthrough.loading ? (
              <div className="space-y-2">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-16 bg-surface-100 rounded animate-pulse" />
                ))}
              </div>
            ) : comparison ? (
              <div className="space-y-2">
                {comparison.baseline.results.slice(0, 5).map((r) => (
                  <ResultCard
                    key={r.id}
                    result={r}
                    mode="baseline"
                    userId={scenario.user_id || userId}
                    query={scenario.query}
                  />
                ))}
              </div>
            ) : (
              <p className="text-sm text-surface-500">Не удалось загрузить результаты</p>
            )}
            <div className="mt-3 text-right">
              <button onClick={nextStep} className="btn-primary">
                Показать персонализированные
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Personalized results */}
        {step === 2 && (
          <div>
            <h3 className="text-sm font-semibold text-surface-700 mb-3">
              Персонализированное ранжирование
            </h3>
            {comparison ? (
              <div className="space-y-2">
                {comparison.personalized.results.slice(0, 5).map((r) => (
                  <ResultCard
                    key={r.id}
                    result={r}
                    mode="personalized"
                    userId={scenario.user_id || userId}
                    query={scenario.query}
                  />
                ))}
              </div>
            ) : (
              <p className="text-sm text-surface-500">Не удалось загрузить результаты</p>
            )}
            <div className="mt-3 text-right">
              <button onClick={nextStep} className="btn-primary">
                Далее: клик по товару
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Click a product */}
        {step === 3 && (
          <div>
            <h3 className="text-sm font-semibold text-surface-700 mb-1">
              Выберите товар для взаимодействия
            </h3>
            <p className="text-xs text-surface-500 mb-3">
              Клик по товару отправит сигнал в профиль пользователя
            </p>
            {comparison ? (
              <div className="space-y-2">
                {comparison.personalized.results.slice(0, 3).map((r) => (
                  <button
                    key={r.id}
                    onClick={() => handleProductClick(r.id)}
                    className={`w-full text-left card p-3 hover:shadow-md transition-shadow duration-150 ${
                      walkthrough.clickedProduct === r.id
                        ? 'ring-2 ring-accent-400'
                        : ''
                    }`}
                  >
                    <p className="text-sm font-medium text-surface-900">{r.name}</p>
                    <p className="text-xs text-surface-500">{r.category} / {r.brand}</p>
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-sm text-surface-500">Результаты недоступны</p>
            )}
          </div>
        )}

        {/* Step 4: Profile updated */}
        {step === 4 && (
          <div className="text-center py-6">
            <CheckCircle2
              size={40}
              className={`mx-auto mb-3 ${
                walkthrough.profileUpdated ? 'text-emerald-500' : 'text-surface-400'
              }`}
            />
            <h3 className="text-sm font-semibold text-surface-900 mb-1">
              {walkthrough.profileUpdated
                ? 'Профиль пользователя обновлен'
                : 'Демонстрация завершена'}
            </h3>
            <p className="text-xs text-surface-500 mb-4">
              {walkthrough.profileUpdated
                ? 'Взаимодействие учтено в краткосрочных и долгосрочных сигналах профиля. Проверьте панель профиля справа.'
                : 'Профиль не был обновлен в этом сценарии.'}
            </p>
            <button onClick={resetWalkthrough} className="btn-secondary">
              Вернуться к сценариям
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

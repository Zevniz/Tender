import type { RankingMode } from '../types';

interface RankingModeSwitchProps {
  mode: RankingMode;
  onChange: (mode: RankingMode) => void;
}

const modes: { key: RankingMode; label: string; desc: string }[] = [
  { key: 'baseline', label: 'Базовый', desc: 'Только текстовая релевантность' },
  { key: 'hybrid', label: 'Гибридный', desc: 'Текст + частичная персонализация' },
  { key: 'personalized', label: 'Персонализированный', desc: 'Полная персонализация профиля' },
];

export function RankingModeSwitch({ mode, onChange }: RankingModeSwitchProps) {
  return (
    <div className="flex flex-col gap-1">
      <div className="inline-flex rounded-md border border-surface-300 bg-white p-0.5">
        {modes.map((m) => (
          <button
            key={m.key}
            onClick={() => onChange(m.key)}
            className={`px-3 py-1.5 text-sm font-medium rounded transition-colors ${
              mode === m.key
                ? 'bg-accent-600 text-white shadow-sm'
                : 'text-surface-600 hover:text-surface-900 hover:bg-surface-50'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>
      <p className="text-xs text-surface-500 pl-1">
        {modes.find((m) => m.key === mode)?.desc}
      </p>
    </div>
  );
}

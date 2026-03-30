import type { ExplanationFactor } from '../types';

interface ExplanationBadgeProps {
  factor: ExplanationFactor;
}

export function ExplanationBadge({ factor }: ExplanationBadgeProps) {
  const isPositive = factor.value > 0;
  const isNeutral = factor.value === 0;

  const badgeClass = isNeutral
    ? 'badge-neutral'
    : isPositive
      ? 'badge-positive'
      : 'badge-negative';

  const sign = isPositive ? '+' : isNeutral ? '' : '';

  return (
    <span className={badgeClass} title={`${factor.name}: ${factor.value}`}>
      <span className="mr-1">{factor.label}</span>
      <span className="font-mono text-[10px]">
        {sign}{typeof factor.value === 'number' ? factor.value.toFixed(2) : factor.value}
      </span>
    </span>
  );
}

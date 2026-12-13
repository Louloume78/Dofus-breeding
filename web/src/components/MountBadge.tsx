import type { FertilityState, Sex } from '../core/types';
import { stateLabel } from '../core/codes';

export function StatePill({
  state,
  onClick,
  title,
}: {
  state: FertilityState;
  onClick?: () => void;
  title?: string;
}) {
  const styleMap: Record<FertilityState, React.CSSProperties> = {
    fertile: {
      backgroundColor: 'var(--state-fertile-bg)',
      color: 'var(--state-fertile-fg)',
      borderColor: 'var(--state-fertile-bd)',
    },
    feconde: {
      backgroundColor: 'var(--state-feconde-bg)',
      color: 'var(--state-feconde-fg)',
      borderColor: 'var(--state-feconde-bd)',
    },
    sterile: {
      backgroundColor: 'var(--state-sterile-bg)',
      color: 'var(--state-sterile-fg)',
      borderColor: 'var(--state-sterile-bd)',
    },
  };

  const cls = `inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold transition ${
    onClick ? 'cursor-pointer hover:opacity-85 active:scale-95' : ''
  }`;

  if (onClick) {
    return (
      <button type="button" onClick={onClick} title={title} className={cls} style={styleMap[state]}>
        <span className="h-1.5 w-1.5 rounded-full bg-current" />
        {stateLabel(state)}
      </button>
    );
  }

  return (
    <span className={cls} style={styleMap[state]}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {stateLabel(state)}
    </span>
  );
}

export function SexBadge({ sex, compact = false }: { sex: Sex; compact?: boolean }) {
  return (
    <span
      className="inline-flex items-center rounded-md px-1.5 py-0.5 text-xs font-semibold"
      style={
        sex === 'M'
          ? { backgroundColor: 'var(--sex-m-bg)', color: 'var(--sex-m-fg)' }
          : { backgroundColor: 'var(--sex-f-bg)', color: 'var(--sex-f-fg)' }
      }
    >
      {sex === 'M' ? (compact ? '♂ M' : '♂ Mâle') : compact ? '♀ F' : '♀ Femelle'}
    </span>
  );
}

export function GenBadge({ gen }: { gen: number }) {
  return (
    <span
      className="inline-flex items-center rounded-md border px-1.5 py-0.5 text-xs font-bold"
      style={{
        backgroundColor: 'var(--sp-soft)',
        borderColor: 'var(--sp-border)',
        color: 'var(--sp-text)',
      }}
    >
      G{gen}
    </span>
  );
}

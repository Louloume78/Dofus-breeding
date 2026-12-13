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
  const styles: Record<FertilityState, string> = {
    fertile: 'bg-sky-500/15 text-sky-300 border-sky-500/30 hover:bg-sky-500/25',
    feconde: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/25',
    sterile: 'bg-rose-500/15 text-rose-300 border-rose-500/30 hover:bg-rose-500/25',
  };
  const cls = `inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium transition ${styles[state]} ${onClick ? 'cursor-pointer' : ''}`;
  if (onClick) {
    return (
      <button type="button" onClick={onClick} title={title} className={cls}>
        <span className="h-1.5 w-1.5 rounded-full bg-current" />
        {stateLabel(state)}
      </button>
    );
  }
  return (
    <span className={cls}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {stateLabel(state)}
    </span>
  );
}

export function SexBadge({ sex }: { sex: Sex }) {
  return sex === 'M' ? (
    <span className="inline-flex items-center rounded bg-indigo-500/15 px-1.5 py-0.5 text-xs font-medium text-indigo-300">
      ♂ Mâle
    </span>
  ) : (
    <span className="inline-flex items-center rounded bg-pink-500/15 px-1.5 py-0.5 text-xs font-medium text-pink-300">
      ♀ Femelle
    </span>
  );
}

export function GenBadge({ gen }: { gen: number }) {
  return (
    <span className="inline-flex items-center rounded bg-amber-500/15 px-1.5 py-0.5 text-xs font-semibold text-amber-300 border border-amber-500/25">
      G{gen}
    </span>
  );
}

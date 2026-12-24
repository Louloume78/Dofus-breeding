import { Hash } from 'lucide-react';

interface Props {
  numbers: number[];
  label?: string;
}

export function NextTagNumbersBanner({ numbers, label = 'Prochains n° dispo' }: Props) {
  if (numbers.length === 0) return null;

  return (
    <aside
      aria-label={label}
      className="pointer-events-auto fixed right-4 bottom-4 z-[60] flex items-center gap-2.5 rounded-2xl border px-3.5 py-2.5 shadow-lg backdrop-blur-md"
      style={{
        backgroundColor: 'color-mix(in srgb, var(--surface) 92%, transparent)',
        borderColor: 'var(--sp-border)',
        color: 'var(--text)',
      }}
    >
      <div
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg"
        style={{ backgroundColor: 'var(--sp-soft)', color: 'var(--sp-text)' }}
      >
        <Hash className="h-3.5 w-3.5" />
      </div>
      <div className="flex flex-col">
        <span
          className="text-[10px] font-semibold uppercase tracking-wider"
          style={{ color: 'var(--text-faint)' }}
        >
          {label}
        </span>
        <div className="mt-0.5 flex items-center gap-1.5">
          {numbers.map((n, idx) => (
            <span
              key={n}
              className="rounded-md px-2 py-0.5 font-mono text-xs font-bold"
              style={
                idx === 0
                  ? { backgroundColor: 'var(--sp)', color: 'var(--sp-ink)' }
                  : { backgroundColor: 'var(--surface-2)', color: 'var(--text-muted)' }
              }
            >
              #{n}
            </span>
          ))}
        </div>
      </div>
    </aside>
  );
}

import type { FertilityState, MountDefinition, MountInstance, Sex } from '../core/types';
import { formatMountTag, stateLabel } from '../core/codes';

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
      {sex === 'M' ? (compact ? 'M' : 'M · Mâle') : compact ? 'F' : 'F · Femelle'}
    </span>
  );
}

export function MountTagBadge({
  mount,
  size = 'sm',
}: {
  mount: Pick<MountInstance, 'tagNumber' | 'code'>;
  size?: 'xs' | 'sm' | 'md';
}) {
  const tag = formatMountTag(mount);
  const hasTag = typeof mount.tagNumber === 'number' && mount.tagNumber > 0;
  const sizeCls =
    size === 'xs'
      ? 'px-1.5 py-0.5 text-[11px]'
      : size === 'md'
        ? 'px-2 py-0.5 text-sm'
        : 'px-1.5 py-0.5 text-xs';
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-md border font-mono font-bold tabular-nums ${sizeCls}`}
      style={{
        backgroundColor: 'var(--sp-soft)',
        borderColor: 'var(--sp-border)',
        color: 'var(--sp-text)',
      }}
      title={`N° ${tag} · GNNS : ${mount.code}`}
    >
      {hasTag ? `#${tag}` : tag}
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

export function GpLabel({
  gp1,
  gp2,
  isFallback = false,
  className = '',
}: {
  gp1: MountDefinition | null;
  gp2: MountDefinition | null;
  isFallback?: boolean;
  className?: string;
}) {
  if (!gp1 && !gp2) {
    return (
      <span
        className={`block truncate text-[10px] italic ${className}`}
        style={{ color: 'var(--text-faint)' }}
        title="Aucun grand-parent renseigné"
      >
        GP : non renseignés
      </span>
    );
  }
  const n1 = gp1?.name ?? '?';
  const n2 = gp2?.name ?? '?';
  const text = isFallback ? `GP (recette) : ${n1} · ${n2}` : `GP : ${n1} · ${n2}`;
  return (
    <span
      className={`block truncate text-[10px] ${isFallback ? 'italic' : 'font-medium'} ${className}`}
      style={{ color: isFallback ? 'var(--text-faint)' : 'var(--text-muted)' }}
      title={text}
    >
      {text}
    </span>
  );
}

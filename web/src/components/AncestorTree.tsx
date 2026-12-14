import type { BreedingResult, MountDefinition, Species } from '../core/types';
import { GenBadge } from './MountBadge';
import { MountAvatar } from './MountAvatar';

function AncestorCard({
  species,
  label,
  def,
  fallback,
  highlight,
}: {
  species: Species;
  label: string;
  def: MountDefinition | null;
  fallback?: boolean;
  highlight?: boolean;
}) {
  return (
    <div
      className="app-card rounded-xl px-2.5 py-2 text-xs"
      style={highlight ? { borderColor: 'var(--sp-border)' } : undefined}
    >
      <div
        className="mb-1 flex items-center justify-between gap-2 text-[10px] font-semibold uppercase tracking-wide"
        style={{ color: 'var(--text-faint)' }}
      >
        <span>{label}</span>
        {fallback && (
          <span
            className="rounded px-1.5 py-0.5 text-[9px] font-semibold"
            style={{ backgroundColor: 'var(--sp-soft)', color: 'var(--sp-text)' }}
          >
            recette
          </span>
        )}
      </div>
      {def ? (
        <div className="flex items-center gap-2">
          <MountAvatar species={species} name={def.name} size={highlight ? 'sm' : 'xs'} />
          <GenBadge gen={def.gen} />
          <span className="truncate font-semibold">{def.name}</span>
        </div>
      ) : (
        <span className="italic" style={{ color: 'var(--text-faint)' }}>
          Inconnu
        </span>
      )}
    </div>
  );
}

export function AncestorTree({
  species,
  tree,
}: {
  species: Species;
  tree: BreedingResult['resolvedTree'];
}) {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <div
        className="app-soft rounded-2xl p-3.5"
        style={{ borderColor: 'rgba(99, 102, 241, 0.35)' }}
      >
        <div
          className="mb-2.5 text-[11px] font-bold uppercase tracking-wider"
          style={{ color: 'var(--sex-m-fg)' }}
        >
          Lignée P1 (M)
        </div>
        <div className="grid grid-cols-2 gap-2">
          <AncestorCard species={species} label="GP1a" def={tree.gp1[0]} fallback={tree.p1UsedRecipeFallback} />
          <AncestorCard species={species} label="GP1b" def={tree.gp1[1]} fallback={tree.p1UsedRecipeFallback} />
        </div>
        <div className="flex flex-col items-center py-1">
          <div className="h-2.5 w-1/2 border-x border-b" style={{ borderColor: 'var(--border-strong)' }} />
          <div className="h-2.5 w-px" style={{ backgroundColor: 'var(--border-strong)' }} />
        </div>
        <AncestorCard species={species} label="Parent 1" def={tree.p1} highlight />
      </div>

      <div
        className="app-soft rounded-2xl p-3.5"
        style={{ borderColor: 'rgba(236, 72, 153, 0.35)' }}
      >
        <div
          className="mb-2.5 text-[11px] font-bold uppercase tracking-wider"
          style={{ color: 'var(--sex-f-fg)' }}
        >
          Lignée P2 (F)
        </div>
        <div className="grid grid-cols-2 gap-2">
          <AncestorCard species={species} label="GP2a" def={tree.gp2[0]} fallback={tree.p2UsedRecipeFallback} />
          <AncestorCard species={species} label="GP2b" def={tree.gp2[1]} fallback={tree.p2UsedRecipeFallback} />
        </div>
        <div className="flex flex-col items-center py-1">
          <div className="h-2.5 w-1/2 border-x border-b" style={{ borderColor: 'var(--border-strong)' }} />
          <div className="h-2.5 w-px" style={{ backgroundColor: 'var(--border-strong)' }} />
        </div>
        <AncestorCard species={species} label="Parent 2" def={tree.p2} highlight />
      </div>
    </div>
  );
}

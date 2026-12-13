import type { BreedingResult, MountDefinition } from '../core/types';
import { GenBadge } from './MountBadge';

function AncestorCard({
  label,
  def,
  fallback,
  highlight,
}: {
  label: string;
  def: MountDefinition | null;
  fallback?: boolean;
  highlight?: boolean;
}) {
  return (
    <div
      className={`rounded-lg border px-2.5 py-2 text-xs ${
        highlight
          ? 'border-amber-500/40 bg-slate-800/90'
          : 'border-slate-700/80 bg-slate-900/80'
      }`}
    >
      <div className="mb-1 flex items-center justify-between gap-2 text-[10px] uppercase tracking-wide text-slate-400">
        <span>{label}</span>
        {fallback && (
          <span className="rounded bg-amber-500/15 px-1 text-[9px] text-amber-300">
            recette
          </span>
        )}
      </div>
      {def ? (
        <div className="flex items-center gap-1.5">
          <GenBadge gen={def.gen} />
          <span className="truncate font-medium text-slate-100">{def.name}</span>
        </div>
      ) : (
        <span className="italic text-slate-500">Inconnu</span>
      )}
    </div>
  );
}

export function AncestorTree({ tree }: { tree: BreedingResult['resolvedTree'] }) {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <div className="rounded-xl border border-indigo-500/25 bg-indigo-950/15 p-3">
        <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-indigo-300">
          Lignée P1 (♂)
        </div>
        <div className="grid grid-cols-2 gap-2">
          <AncestorCard label="GP1a" def={tree.gp1[0]} fallback={tree.p1UsedRecipeFallback} />
          <AncestorCard label="GP1b" def={tree.gp1[1]} fallback={tree.p1UsedRecipeFallback} />
        </div>
        <div className="mt-2">
          <AncestorCard label="Parent 1" def={tree.p1} highlight />
        </div>
      </div>

      <div className="rounded-xl border border-pink-500/25 bg-pink-950/15 p-3">
        <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-pink-300">
          Lignée P2 (♀)
        </div>
        <div className="grid grid-cols-2 gap-2">
          <AncestorCard label="GP2a" def={tree.gp2[0]} fallback={tree.p2UsedRecipeFallback} />
          <AncestorCard label="GP2b" def={tree.gp2[1]} fallback={tree.p2UsedRecipeFallback} />
        </div>
        <div className="mt-2">
          <AncestorCard label="Parent 2" def={tree.p2} highlight />
        </div>
      </div>
    </div>
  );
}

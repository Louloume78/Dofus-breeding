import { useMemo, useState } from 'react';
import { Plus, Target, Trash2 } from 'lucide-react';
import type { Goal, MountDefinition, MountInstance, Species } from '../core/types';
import { buildRecipeTree, type RecipeNode } from '../core/optimizer';
import { GenBadge } from '../components/MountBadge';

interface Props {
  species: Species;
  catalog: MountDefinition[];
  mounts: MountInstance[];
  goals: Goal[];
  onAddGoal: (
    species: Species,
    targetDefId: string,
    targetCount: number,
    priority: 'high' | 'normal'
  ) => void;
  onDeleteGoal: (id: string) => void;
}

function RecipeTreeView({ node, depth = 0 }: { node: RecipeNode; depth?: number }) {
  const owned = node.ownedFertile + node.ownedFeconde;
  const ok = node.missing === 0;
  return (
    <div className={depth > 0 ? 'ml-4 border-l border-slate-700/70 pl-3 mt-1.5' : ''}>
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <GenBadge gen={node.def.gen} />
        <span className={ok ? 'text-emerald-300 font-medium' : 'text-slate-100 font-medium'}>
          {node.def.name}
        </span>
        <span
          className={`rounded px-1.5 py-0.5 font-mono text-[11px] ${
            ok ? 'bg-emerald-500/15 text-emerald-300' : 'bg-rose-500/15 text-rose-300'
          }`}
        >
          {owned}/{node.needed}
          {node.missing > 0 ? ` (manque ${node.missing})` : ' ✓'}
        </span>
      </div>
      {node.parents.length > 0 && (
        <div className="mt-1">
          {node.parents.map((p) => (
            <RecipeTreeView key={`${node.def.id}-${p.def.id}-${depth}`} node={p} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  );
}

export function GoalsPage({
  species,
  catalog,
  mounts,
  goals,
  onAddGoal,
  onDeleteGoal,
}: Props) {
  const [targetDefId, setTargetDefId] = useState(
    catalog.find((d) => d.gen === 4)?.id ?? catalog[0]?.id ?? ''
  );
  const [targetCount, setTargetCount] = useState(2);
  const [priority, setPriority] = useState<'high' | 'normal'>('high');

  const speciesGoals = useMemo(
    () => goals.filter((g) => g.species === species),
    [goals, species]
  );

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!targetDefId) return;
    onAddGoal(species, targetDefId, targetCount, priority);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">Objectifs d'élevage</h1>
        <p className="text-sm text-slate-400">
          Définis tes montures cibles pour visualiser l'avancement et les maillons manquants dans l'arbre des recettes.
        </p>
      </div>

      {/* Add goal */}
      <form
        onSubmit={handleAdd}
        className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-800 bg-slate-900/70 p-4"
      >
        <div className="min-w-[220px] flex-1">
          <label className="mb-1 block text-xs text-slate-400">Monture cible</label>
          <select
            value={targetDefId}
            onChange={(e) => setTargetDefId(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          >
            {catalog.map((d) => (
              <option key={d.id} value={d.id}>
                G{d.gen} · {d.name}
              </option>
            ))}
          </select>
        </div>
        <div className="w-28">
          <label className="mb-1 block text-xs text-slate-400">Quantité</label>
          <input
            type="number"
            min={1}
            max={50}
            value={targetCount}
            onChange={(e) => setTargetCount(Math.max(1, Number(e.target.value)))}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          />
        </div>
        <div className="w-36">
          <label className="mb-1 block text-xs text-slate-400">Priorité</label>
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value as 'high' | 'normal')}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          >
            <option value="high">Haute</option>
            <option value="normal">Normale</option>
          </select>
        </div>
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-amber-400"
        >
          <Plus className="h-4 w-4" />
          Ajouter l'objectif
        </button>
      </form>

      {/* Goals list */}
      {speciesGoals.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-700 bg-slate-900/40 p-10 text-center">
          <Target className="mx-auto mb-2 h-8 w-8 text-slate-600" />
          <p className="text-sm text-slate-400">
            Aucun objectif défini. Ajoute une monture cible ci-dessus pour lancer la planification.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {speciesGoals.map((goal) => {
            const tree = buildRecipeTree(goal.targetDefId, goal.targetCount, mounts, catalog, 3);
            if (!tree) return null;
            const owned = tree.ownedFertile + tree.ownedFeconde;
            const pct = Math.min(100, Math.round((owned / goal.targetCount) * 100));
            return (
              <div
                key={goal.id}
                className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <GenBadge gen={tree.def.gen} />
                      <h3 className="font-semibold text-white">{tree.def.name}</h3>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                          goal.priority === 'high'
                            ? 'bg-amber-500/20 text-amber-300'
                            : 'bg-slate-700 text-slate-300'
                        }`}
                      >
                        {goal.priority === 'high' ? 'Haute' : 'Normale'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400">
                      En stock non-stérile : {owned} / {goal.targetCount} ({tree.ownedFeconde} fécondes, {tree.ownedFertile} fertiles)
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteGoal(goal.id)}
                    className="rounded p-1 text-slate-500 hover:bg-rose-500/15 hover:text-rose-300"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={`h-full rounded-full transition-all ${
                      pct >= 100 ? 'bg-emerald-400' : 'bg-amber-400'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
                  <div className="mb-2 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                    Arbre des dépendances
                  </div>
                  <RecipeTreeView node={tree} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

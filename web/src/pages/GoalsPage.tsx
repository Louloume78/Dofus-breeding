import { useMemo, useState } from 'react';
import { ArrowRight, Plus, Target, Trash2 } from 'lucide-react';
import type { Goal, MountDefinition, MountInstance, Species } from '../core/types';
import type { ViewMode } from '../core/uiPrefs';
import { buildRecipeTree, type RecipeNode } from '../core/optimizer';
import { GenBadge } from '../components/MountBadge';
import { MountAvatar } from '../components/MountAvatar';
import { CatalogPickerModal } from '../components/MountPickerModal';

interface Props {
  species: Species;
  catalog: MountDefinition[];
  mounts: MountInstance[];
  goals: Goal[];
  viewMode: ViewMode;
  onAddGoal: (
    species: Species,
    targetDefId: string,
    targetCount: number,
    priority: 'high' | 'normal'
  ) => void;
  onDeleteGoal: (id: string) => void;
  onOpenInStrategy?: (target: { defId: string; goalId?: string; isIntermediate?: boolean }) => void;
}

function RecipeTreeView({
  species,
  node,
  goalId,
  depth = 0,
  onSelectNode,
}: {
  species: Species;
  node: RecipeNode;
  goalId: string;
  depth?: number;
  onSelectNode?: (target: { defId: string; goalId?: string; isIntermediate?: boolean }) => void;
}) {
  const owned = node.ownedFertile + node.ownedFeconde;
  const ok = node.missing === 0;
  const clickable = Boolean(onSelectNode);
  return (
    <div
      className={depth > 0 ? 'mt-1.5 ml-3.5 border-l pl-3' : ''}
      style={depth > 0 ? { borderColor: 'var(--border-strong)' } : undefined}
    >
      <div
        role={clickable ? 'button' : undefined}
        tabIndex={clickable ? 0 : undefined}
        onClick={
          clickable
            ? (e) => {
                e.stopPropagation();
                onSelectNode?.({
                  defId: node.def.id,
                  goalId,
                  isIntermediate: depth > 0,
                });
              }
            : undefined
        }
        onKeyDown={
          clickable
            ? (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  e.stopPropagation();
                  onSelectNode?.({
                    defId: node.def.id,
                    goalId,
                    isIntermediate: depth > 0,
                  });
                }
              }
            : undefined
        }
        className={`flex flex-wrap items-center gap-2 rounded-lg px-1.5 py-1 text-xs transition ${
          clickable ? 'cursor-pointer hover:bg-black/5 dark:hover:bg-white/5' : ''
        }`}
        title={clickable ? `Ouvrir Stratégie pour ${node.def.name}` : undefined}
      >
        <MountAvatar species={species} name={node.def.name} size="xs" />
        <GenBadge gen={node.def.gen} />
        <span className="font-medium">{node.def.name}</span>
        <span
          className="ml-auto rounded-md px-1.5 py-0.5 font-mono text-[11px] font-semibold"
          style={
            ok
              ? {
                  backgroundColor: 'var(--state-feconde-bg)',
                  color: 'var(--state-feconde-fg)',
                }
              : {
                  backgroundColor: 'var(--state-sterile-bg)',
                  color: 'var(--state-sterile-fg)',
                }
          }
        >
          {owned}/{node.needed}
          {node.missing > 0 ? ` (-${node.missing})` : ' ✓'}
        </span>
      </div>
      {node.parents.length > 0 && (
        <div className="mt-1">
          {node.parents.map((p) => (
            <RecipeTreeView
              key={`${node.def.id}-${p.def.id}-${depth}`}
              species={species}
              node={p}
              goalId={goalId}
              depth={depth + 1}
              onSelectNode={onSelectNode}
            />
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
  onOpenInStrategy,
}: Props) {
  const byDefId = useMemo(() => new Map(catalog.map((d) => [d.id, d])), [catalog]);
  const [targetDefId, setTargetDefId] = useState(
    catalog.find((d) => d.gen === 4)?.id ?? catalog[0]?.id ?? ''
  );
  const [targetCount, setTargetCount] = useState(2);
  const [priority, setPriority] = useState<'high' | 'normal'>('high');
  const [pickerOpen, setPickerOpen] = useState(false);

  const effectiveTargetDefId = byDefId.has(targetDefId)
    ? targetDefId
    : (catalog.find((d) => d.gen === 4)?.id ?? catalog[0]?.id ?? '');

  const speciesGoals = useMemo(
    () => goals.filter((g) => g.species === species),
    [goals, species]
  );

  const selectedDef = byDefId.get(effectiveTargetDefId) ?? catalog[0];

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedDef) return;
    onAddGoal(species, selectedDef.id, targetCount, priority);
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Objectifs d'élevage</h1>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          Définis tes montures cibles pour suivre l'avancement et les maillons manquants de chaque recette.
        </p>
      </div>

      {/* Visual Add Goal bar (no <select>) */}
      <form onSubmit={handleAdd} className="app-card flex flex-wrap items-center gap-3 rounded-2xl p-4">
        <button
          type="button"
          onClick={() => setPickerOpen(true)}
          className="app-soft flex min-w-[220px] flex-1 cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left transition hover:opacity-90"
        >
          {selectedDef && <MountAvatar species={species} name={selectedDef.name} size="sm" />}
          <div className="min-w-0 flex-1">
            <div className="truncate text-xs font-bold">{selectedDef?.name ?? 'Choisir une cible'}</div>
            <div className="text-[10px]" style={{ color: 'var(--text-faint)' }}>
              Cliquer pour choisir dans le catalogue
            </div>
          </div>
          {selectedDef && <GenBadge gen={selectedDef.gen} />}
        </button>

        {/* Qty stepper */}
        <div className="app-soft flex items-center gap-1 rounded-xl p-1">
          <button
            type="button"
            onClick={() => setTargetCount((c) => Math.max(1, c - 1))}
            className="app-chip h-7 w-7 cursor-pointer rounded-lg text-xs font-bold"
          >
            −
          </button>
          <span className="w-8 text-center font-mono text-xs font-bold">{targetCount}</span>
          <button
            type="button"
            onClick={() => setTargetCount((c) => Math.min(50, c + 1))}
            className="app-chip h-7 w-7 cursor-pointer rounded-lg text-xs font-bold"
          >
            +
          </button>
        </div>

        {/* Priority chips */}
        <div className="flex items-center gap-1.5">
          {(
            [
              ['high', 'Haute'],
              ['normal', 'Normale'],
            ] as const
          ).map(([k, lbl]) => (
            <button
              key={k}
              type="button"
              onClick={() => setPriority(k)}
              className={`app-chip cursor-pointer rounded-full px-3 py-1.5 text-xs ${
                priority === k ? 'app-chip-active' : ''
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>

        <button
          type="submit"
          className="app-btn-primary inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2 text-xs"
        >
          <Plus className="h-4 w-4" />
          Ajouter l'objectif
        </button>
      </form>

      {/* Goals list */}
      {speciesGoals.length === 0 ? (
        <div className="app-soft rounded-2xl border-dashed p-10 text-center">
          <Target className="mx-auto mb-2 h-8 w-8 opacity-40" />
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            Aucun objectif défini. Ajoute une monture cible ci-dessus pour lancer la planification.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {speciesGoals.map((goal) => {
            const tree = buildRecipeTree(goal.targetDefId, goal.targetCount, mounts, catalog, 3);
            if (!tree) return null;
            const owned = tree.ownedFertile + tree.ownedFeconde;
            const fulfilled = owned >= goal.targetCount;
            const pct = Math.min(100, Math.round((owned / goal.targetCount) * 100));
            return (
              <div
                key={goal.id}
                role={onOpenInStrategy ? 'button' : undefined}
                tabIndex={onOpenInStrategy ? 0 : undefined}
                onClick={() =>
                  onOpenInStrategy?.({
                    defId: goal.targetDefId,
                    goalId: goal.id,
                    isIntermediate: false,
                  })
                }
                onKeyDown={(e) => {
                  if (onOpenInStrategy && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    onOpenInStrategy({
                      defId: goal.targetDefId,
                      goalId: goal.id,
                      isIntermediate: false,
                    });
                  }
                }}
                className={`app-card space-y-3 rounded-2xl p-4 transition ${
                  onOpenInStrategy ? 'cursor-pointer hover:border-amber-500/50' : ''
                }`}
                style={
                  fulfilled
                    ? { borderColor: 'rgba(16, 185, 129, 0.45)', background: 'rgba(16, 185, 129, 0.05)' }
                    : undefined
                }
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <MountAvatar species={species} name={tree.def.name} size="lg" />
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-bold">{tree.def.name}</h3>
                        <GenBadge gen={tree.def.gen} />
                        {fulfilled && (
                          <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-600 dark:text-emerald-400">
                            Atteint ✓
                          </span>
                        )}
                        {goal.purpose === 'vente' && (
                          <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-500">
                            Vente
                          </span>
                        )}
                        <span
                          className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase"
                          style={
                            goal.priority === 'high'
                              ? { backgroundColor: 'var(--sp-soft)', color: 'var(--sp-text)' }
                              : { backgroundColor: 'var(--surface-2)', color: 'var(--text-muted)' }
                          }
                        >
                          {goal.priority === 'high' ? 'Haute' : 'Normale'}
                        </span>
                      </div>
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        En stock non-stérile : <strong>{owned}</strong> / {goal.targetCount} ({tree.ownedFeconde} fécondes, {tree.ownedFertile} fertiles)
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-bold" style={{ color: 'var(--sp-text)' }}>
                      {pct}%
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteGoal(goal.id);
                      }}
                      className="cursor-pointer rounded-md p-1 transition hover:bg-rose-500/15 hover:text-rose-400"
                      style={{ color: 'var(--text-faint)' }}
                      title="Supprimer l'objectif"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div
                  className="h-2 overflow-hidden rounded-full"
                  style={{ backgroundColor: 'var(--surface-2)' }}
                >
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${pct}%`, backgroundColor: 'var(--sp)' }}
                  />
                </div>

                <div className="app-soft rounded-xl p-3">
                  <div
                    className="mb-2 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wide"
                    style={{ color: 'var(--text-faint)' }}
                  >
                    <span>Arbre des dépendances</span>
                    {onOpenInStrategy && (
                      <span className="inline-flex items-center gap-1 normal-case font-medium" style={{ color: 'var(--sp-text)' }}>
                        Voir en Stratégie
                        <ArrowRight className="h-3 w-3" />
                      </span>
                    )}
                  </div>
                  <RecipeTreeView
                    species={species}
                    node={tree}
                    goalId={goal.id}
                    onSelectNode={onOpenInStrategy}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      <CatalogPickerModal
        open={pickerOpen}
        title="Choisir la monture cible"
        species={species}
        catalog={catalog}
        selectedDefId={targetDefId}
        onSelect={setTargetDefId}
        onClose={() => setPickerOpen(false)}
      />
    </div>
  );
}

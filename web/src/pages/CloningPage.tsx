import { useMemo, useState } from 'react';
import { CheckCircle2, Dna, ShieldAlert, Sparkles } from 'lucide-react';
import type { Goal, MountDefinition, MountInstance, Species } from '../core/types';
import { buildRecipeTree, type RecipeNode } from '../core/optimizer';
import { GenBadge, SexBadge, StatePill } from '../components/MountBadge';

interface Props {
  species: Species;
  catalog: MountDefinition[];
  mounts: MountInstance[];
  goals: Goal[];
  readOnly?: boolean;
  onClone: (mountAId: string, mountBId: string, chosenId: string) => MountInstance | null;
}

interface ClonePair {
  a: MountInstance;
  b: MountInstance;
  gen: number;
  isSameVariety: boolean;
  goalScore: number;
  reason: string;
  score: number;
}

function collectGoalRelevantDefIds(node: RecipeNode, out: Map<string, number>, depth = 0) {
  const weight = depth === 0 ? 10 : Math.max(1, 6 - depth * 2);
  out.set(node.def.id, Math.max(out.get(node.def.id) ?? 0, weight));
  for (const p of node.parents) {
    collectGoalRelevantDefIds(p, out, depth + 1);
  }
}

export function CloningPage({
  species,
  catalog,
  mounts,
  goals,
  readOnly = false,
  onClone,
}: Props) {
  const byDefId = useMemo(() => new Map(catalog.map((d) => [d.id, d])), [catalog]);
  const [includeNonSterile, setIncludeNonSterile] = useState(false);
  const [genFilter, setGenFilter] = useState<string>('all');
  const [winnerChoice, setWinnerChoice] = useState<Record<string, string>>({});
  const [banner, setBanner] = useState<string | null>(null);

  // Defs relevant to active goals (direct + recipe ancestors)
  const goalWeights = useMemo(() => {
    const map = new Map<string, number>();
    const spGoals = goals.filter((g) => g.species === species);
    for (const g of spGoals) {
      const tree = buildRecipeTree(g.targetDefId, g.targetCount, mounts, catalog, 4);
      if (tree) collectGoalRelevantDefIds(tree, map);
    }
    return map;
  }, [goals, species, mounts, catalog]);

  const candidates = useMemo(
    () =>
      mounts.filter((m) => m.state === 'sterile' || includeNonSterile),
    [mounts, includeNonSterile]
  );

  // Group candidates by generation
  const byGen = useMemo(() => {
    const map = new Map<number, MountInstance[]>();
    for (const m of candidates) {
      const g = byDefId.get(m.defId)?.gen;
      if (!g) continue;
      if (!map.has(g)) map.set(g, []);
      map.get(g)!.push(m);
    }
    return map;
  }, [candidates, byDefId]);

  // All valid pairs (same species, same generation)
  const allPairs = useMemo<ClonePair[]>(() => {
    const list: ClonePair[] = [];
    for (const [gen, group] of byGen.entries()) {
      if (group.length < 2) continue;
      for (let i = 0; i < group.length; i++) {
        for (let j = i + 1; j < group.length; j++) {
          const a = group[i];
          const b = group[j];
          const isSameVariety = a.defId === b.defId;
          const wa = goalWeights.get(a.defId) ?? 0;
          const wb = goalWeights.get(b.defId) ?? 0;
          const goalScore = wa + wb;

          let reason = isSameVariety
            ? '100 % même variété'
            : '50 / 50 entre les deux';
          if (goalScore > 0 && isSameVariety) reason = 'Objectif garanti (100 %)';
          else if (goalScore > 0) reason = 'Lié à un objectif (50/50)';
          else if (gen >= 7) reason = 'Haute génération à recycler';

          const score =
            goalScore * 100 +
            (isSameVariety ? 60 : 0) +
            gen * 10 +
            (a.state === 'sterile' && b.state === 'sterile' ? 20 : 0);

          list.push({ a, b, gen, isSameVariety, goalScore, reason, score });
        }
      }
    }
    list.sort((x, y) => y.score - x.score);
    return list;
  }, [byGen, goalWeights]);

  // Disjoint best pairs (each mount used at most once)
  const bestPairs = useMemo<ClonePair[]>(() => {
    const used = new Set<string>();
    const picked: ClonePair[] = [];
    for (const p of allPairs) {
      if (used.has(p.a.id) || used.has(p.b.id)) continue;
      used.add(p.a.id);
      used.add(p.b.id);
      picked.push(p);
    }
    return picked;
  }, [allPairs]);

  // Sterile mounts to keep (either paired in bestPairs or unpaired high-gen / goal-relevant)
  const keepList = useMemo(() => {
    const sterile = mounts.filter((m) => m.state === 'sterile');
    const pairedIds = new Set<string>();
    for (const p of bestPairs) {
      pairedIds.add(p.a.id);
      pairedIds.add(p.b.id);
    }
    return sterile
      .map((m) => {
        const def = byDefId.get(m.defId);
        const gen = def?.gen ?? 1;
        const isGoal = (goalWeights.get(m.defId) ?? 0) > 0;
        const hasPartner = pairedIds.has(m.id);
        let verdict: 'keep' | 'wait' | 'extract' = 'extract';
        let label = 'Extractible / surplus';
        if (isGoal || gen >= 5) {
          verdict = hasPartner ? 'keep' : 'wait';
          label = hasPartner
            ? isGoal
              ? 'À cloner (objectif)'
              : 'À cloner (haute gén)'
            : isGoal
              ? 'À conserver (objectif, attend partenaire)'
              : 'À conserver (haute gén, attend partenaire)';
        } else if (hasPartner) {
          verdict = 'keep';
          label = 'Clonable maintenant';
        }
        return { mount: m, def, gen, verdict, label };
      })
      .sort((x, y) => {
        const rank = { keep: 0, wait: 1, extract: 2 };
        if (rank[x.verdict] !== rank[y.verdict]) return rank[x.verdict] - rank[y.verdict];
        return y.gen - x.gen;
      });
  }, [mounts, bestPairs, byDefId, goalWeights]);

  const gensAvailable = useMemo(
    () => Array.from(byGen.keys()).sort((a, b) => b - a),
    [byGen]
  );

  const filteredAllPairs = useMemo(
    () =>
      genFilter === 'all'
        ? allPairs
        : allPairs.filter((p) => String(p.gen) === genFilter),
    [allPairs, genFilter]
  );

  function pairKey(p: ClonePair) {
    return `${p.a.id}:${p.b.id}`;
  }

  function handleClone(p: ClonePair) {
    const chosenId = winnerChoice[pairKey(p)] ?? p.a.id;
    const clone = onClone(p.a.id, p.b.id, chosenId);
    if (clone) {
      const def = byDefId.get(clone.defId);
      setBanner(
        `Clonage validé : ${p.a.code} + ${p.b.code} détruites → clone ${clone.code} (${def?.name ?? clone.defId}) créé en Fertile.`
      );
    }
  }

  function renderPairRow(p: ClonePair, idx: number, highlight = false) {
    const aDef = byDefId.get(p.a.defId);
    const bDef = byDefId.get(p.b.defId);
    const key = pairKey(p);
    const chosenId = winnerChoice[key] ?? p.a.id;
    return (
      <div
        key={key}
        className={`rounded-xl border p-4 space-y-3 ${
          highlight
            ? 'border-amber-500/35 bg-amber-950/15'
            : 'border-slate-800 bg-slate-900/70'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-800 text-[11px] font-bold text-slate-300">
              {idx + 1}
            </span>
            <GenBadge gen={p.gen} />
            <span className="font-mono text-xs text-amber-300">{p.a.code}</span>
            <span className="font-medium text-white">{aDef?.name}</span>
            <SexBadge sex={p.a.sex} />
            <span className="text-slate-500">+</span>
            <span className="font-mono text-xs text-amber-300">{p.b.code}</span>
            <span className="font-medium text-white">{bDef?.name}</span>
            <SexBadge sex={p.b.sex} />
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span
              className={`rounded-full px-2.5 py-0.5 font-semibold ${
                p.isSameVariety
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : 'bg-sky-500/20 text-sky-300'
              }`}
            >
              {p.reason}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-3 text-xs">
          <div className="flex items-center gap-2 text-slate-400">
            <StatePill state={p.a.state} />
            <span>+</span>
            <StatePill state={p.b.state} />
            <span>→ 1 clone Fertile (50/50)</span>
          </div>

          {!readOnly && (
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={chosenId}
                onChange={(e) =>
                  setWinnerChoice((prev) => ({ ...prev, [key]: e.target.value }))
                }
                className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
              >
                <option value={p.a.id}>
                  Obtenu : {p.a.code} · {aDef?.name} ({p.a.sex})
                </option>
                <option value={p.b.id}>
                  Obtenu : {p.b.code} · {bDef?.name} ({p.b.sex})
                </option>
              </select>
              <button
                type="button"
                onClick={() => handleClone(p)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-amber-400"
              >
                <Dna className="h-3.5 w-3.5" />
                Cloner
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Clonage</h1>
          <p className="text-sm text-slate-400">
            2 montures de même espèce et même génération détruites → <strong>1 clone Fertile</strong> identique (tirage <strong>50/50</strong>, même sexe et même arbre).
          </p>
        </div>
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-slate-300">
          <input
            type="checkbox"
            checked={includeNonSterile}
            onChange={(e) => setIncludeNonSterile(e.target.checked)}
            className="h-4 w-4 rounded border-slate-600 accent-amber-500"
          />
          Inclure les non-stériles
        </label>
      </div>

      {banner && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-500/35 bg-emerald-950/25 px-4 py-3 text-xs text-emerald-300">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{banner}</span>
          </div>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="text-slate-400 hover:text-white"
          >
            Fermer
          </button>
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
          <div className="text-xs text-slate-400">Stériles en stock</div>
          <div className="mt-1 text-2xl font-bold text-rose-300">
            {mounts.filter((m) => m.state === 'sterile').length}
          </div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
          <div className="text-xs text-slate-400">Meilleurs clonages</div>
          <div className="mt-1 text-2xl font-bold text-amber-300">{bestPairs.length}</div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
          <div className="text-xs text-slate-400">Total paires possibles</div>
          <div className="mt-1 text-2xl font-bold text-white">{allPairs.length}</div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
          <div className="text-xs text-slate-400">À conserver (sans paire)</div>
          <div className="mt-1 text-2xl font-bold text-sky-300">
            {keepList.filter((k) => k.verdict === 'wait').length}
          </div>
        </div>
      </div>

      {/* Best recommendations */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-amber-400" />
          <h2 className="text-sm font-bold uppercase tracking-wide text-amber-300">
            Meilleurs clonages recommandés ({bestPairs.length})
          </h2>
        </div>
        {bestPairs.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-700 bg-slate-900/40 p-8 text-center text-sm text-slate-400">
            Pas encore de paire de montures stériles de même génération à cloner.
          </div>
        ) : (
          <div className="space-y-2.5">
            {bestPairs.map((p, idx) => renderPairRow(p, idx, true))}
          </div>
        )}
      </section>

      {/* Steriles to keep vs extract */}
      {keepList.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-sky-400" />
            <h2 className="text-sm font-bold uppercase tracking-wide text-sky-300">
              Stériles à conserver ({keepList.length})
            </h2>
          </div>
          <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900/60">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-800 bg-slate-900 uppercase tracking-wide text-slate-400">
                  <tr>
                    <th className="px-4 py-2.5">Code</th>
                    <th className="px-4 py-2.5">Gén</th>
                    <th className="px-4 py-2.5">Variété</th>
                    <th className="px-4 py-2.5">Sexe</th>
                    <th className="px-4 py-2.5">Recommandation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {keepList.map(({ mount, def, verdict, label }) => (
                    <tr key={mount.id} className="hover:bg-slate-800/40">
                      <td className="px-4 py-2 font-mono text-amber-300">{mount.code}</td>
                      <td className="px-4 py-2">{def && <GenBadge gen={def.gen} />}</td>
                      <td className="px-4 py-2 font-medium text-white">{def?.name ?? mount.defId}</td>
                      <td className="px-4 py-2"><SexBadge sex={mount.sex} /></td>
                      <td className="px-4 py-2">
                        <span
                          className={`rounded-full px-2 py-0.5 font-medium ${
                            verdict === 'keep'
                              ? 'bg-emerald-500/15 text-emerald-300'
                              : verdict === 'wait'
                                ? 'bg-amber-500/15 text-amber-300'
                                : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {label}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* All possible pairs */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Dna className="h-4 w-4 text-slate-400" />
            <h2 className="text-sm font-bold uppercase tracking-wide text-slate-300">
              Tous les clonages possibles ({filteredAllPairs.length})
            </h2>
          </div>
          {gensAvailable.length > 0 && (
            <select
              value={genFilter}
              onChange={(e) => setGenFilter(e.target.value)}
              className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs text-white"
            >
              <option value="all">Toutes générations</option>
              {gensAvailable.map((g) => (
                <option key={g} value={String(g)}>
                  Génération {g}
                </option>
              ))}
            </select>
          )}
        </div>
        {filteredAllPairs.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-800 bg-slate-900/30 p-6 text-center text-xs text-slate-500">
            Aucun clonage possible avec ces filtres.
          </div>
        ) : (
          <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
            {filteredAllPairs.slice(0, 80).map((p, idx) => renderPairRow(p, idx, false))}
            {filteredAllPairs.length > 80 && (
              <div className="text-center text-xs text-slate-500 py-2">
                Affichage limité aux 80 premières paires — filtre par génération pour affiner.
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

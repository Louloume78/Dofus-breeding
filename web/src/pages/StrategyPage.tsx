import { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  HeartHandshake,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import type {
  BreedingEvent,
  Goal,
  MountDefinition,
  MountInstance,
  Sex,
  Species,
} from '../core/types';
import { computeOptimalStrategy, type StrategyPairing } from '../core/optimizer';
import { GenBadge, StatePill } from '../components/MountBadge';

interface Props {
  species: Species;
  catalog: MountDefinition[];
  mounts: MountInstance[];
  goals: Goal[];
  onOpenInSimulator: (maleId: string, femaleId: string) => void;
  onRecordBreeding: (
    species: Species,
    p1: MountInstance,
    p2: MountInstance,
    babyDefId: string,
    babySex: Sex
  ) => { event: BreedingEvent; baby: MountInstance } | null;
}

export function StrategyPage({
  species,
  catalog,
  mounts,
  goals,
  onOpenInSimulator,
  onRecordBreeding,
}: Props) {
  const byDefId = useMemo(() => new Map(catalog.map((d) => [d.id, d])), [catalog]);
  const [includeFertile, setIncludeFertile] = useState(true);
  const [includeNoGenUp, setIncludeNoGenUp] = useState(false);
  const [allowHigherGenForLower, setAllowHigherGenForLower] = useState(false);

  // Per-row selected baby defId & sex for inline execution
  const [choices, setChoices] = useState<Record<string, { defId: string; sex: Sex }>>({});
  const [lastBanner, setLastBanner] = useState<string | null>(null);

  const speciesGoals = useMemo(
    () => goals.filter((g) => g.species === species),
    [goals, species]
  );

  const pairings = useMemo(
    () =>
      computeOptimalStrategy(
        speciesGoals,
        mounts,
        catalog,
        includeFertile,
        includeNoGenUp,
        allowHigherGenForLower
      ),
    [speciesGoals, mounts, catalog, includeFertile, includeNoGenUp, allowHigherGenForLower]
  );

  const goalPairs = pairings.filter((p) => p.priorityGroup === 'goal');
  const genUpPairs = pairings.filter((p) => p.priorityGroup === 'gen_up');
  const otherPairs = pairings.filter((p) => p.priorityGroup === 'other');

  function getRowChoice(p: StrategyPairing) {
    const key = `${p.male.id}:${p.female.id}`;
    return (
      choices[key] ?? {
        defId: p.simulation.outcomes[0]?.defId ?? p.targetDefId,
        sex: 'M' as Sex,
      }
    );
  }

  function updateChoice(p: StrategyPairing, patch: Partial<{ defId: string; sex: Sex }>) {
    const key = `${p.male.id}:${p.female.id}`;
    const cur = getRowChoice(p);
    setChoices((prev) => ({ ...prev, [key]: { ...cur, ...patch } }));
  }

  function handleValidateRow(p: StrategyPairing) {
    const ch = getRowChoice(p);
    const res = onRecordBreeding(species, p.male, p.female, ch.defId, ch.sex);
    if (res) {
      const def = byDefId.get(ch.defId);
      setLastBanner(
        `Validé : ${p.male.code} × ${p.female.code} → bébé ${res.baby.code} (${def?.name ?? ch.defId}) ajouté au stock (parents passés en Stérile, grands-parents enregistrés).`
      );
    }
  }

  function renderGroup(title: string, icon: React.ReactNode, list: StrategyPairing[], accent: string) {
    if (list.length === 0) return null;
    return (
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          {icon}
          <h2 className={`text-sm font-bold uppercase tracking-wide ${accent}`}>
            {title} ({list.length})
          </h2>
        </div>

        <div className="space-y-2.5">
          {list.map((p, idx) => {
            const mDef = byDefId.get(p.male.defId);
            const fDef = byDefId.get(p.female.defId);
            const ch = getRowChoice(p);
            return (
              <div
                key={`${p.male.id}-${p.female.id}`}
                className="rounded-xl border border-slate-800 bg-slate-900/75 p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2.5 text-sm">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-800 text-[11px] font-bold text-slate-300">
                      {idx + 1}
                    </span>
                    <span className="font-mono text-xs text-indigo-300">{p.male.code}</span>
                    <span className="font-medium text-white">{mDef?.name}</span>
                    <StatePill state={p.male.state} />
                    <span className="text-slate-500">×</span>
                    <span className="font-mono text-xs text-pink-300">{p.female.code}</span>
                    <span className="font-medium text-white">{fDef?.name}</span>
                    <StatePill state={p.female.state} />
                  </div>

                  <div className="flex items-center gap-2">
                    <GenBadge gen={p.targetGen} />
                    <span className="font-mono text-sm font-bold text-emerald-300">
                      {p.targetProbability.toFixed(2).replace('.', ',')} %
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenInSimulator(p.male.id, p.female.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:bg-slate-700"
                    >
                      Détails
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                </div>

                {/* Inline baby selection + Validate */}
                <div className="flex flex-wrap items-center gap-2 border-t border-slate-800/80 pt-3">
                  <span className="text-[11px] text-slate-400 mr-1">
                    {p.priorityGroup === 'goal'
                      ? p.stepType === 'direct'
                        ? `Objectif : ${p.targetName}`
                        : `Intermédiaire : ${p.targetName}`
                      : p.priorityGroup === 'gen_up'
                        ? `Montée G${p.maxParentGen} → G${p.targetGen}`
                        : `Même gén (G${p.targetGen})`}
                  </span>

                  <div className="ml-auto flex flex-wrap items-center gap-2">
                    <select
                      value={ch.defId}
                      onChange={(e) => updateChoice(p, { defId: e.target.value })}
                      className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white focus:border-amber-500 focus:outline-none"
                    >
                      {p.simulation.outcomes.map((o) => (
                        <option key={o.defId} value={o.defId}>
                          {o.isTarget ? '★ ' : ''}G{o.gen} · {o.name} ({o.probability.toFixed(2).replace('.', ',')} %)
                        </option>
                      ))}
                    </select>
                    <select
                      value={ch.sex}
                      onChange={(e) => updateChoice(p, { sex: e.target.value as Sex })}
                      className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-white"
                    >
                      <option value="M">♂ M</option>
                      <option value="F">♀ F</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => handleValidateRow(p)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400"
                    >
                      <HeartHandshake className="h-3.5 w-3.5" />
                      Valider
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Stratégie optimale</h1>
          <p className="text-sm text-slate-400">
            Calcul automatique sans doublons : <strong>1)</strong> objectifs fixés · <strong>2)</strong> montée de génération (plus haute d'abord) · validation directe par ligne.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-slate-300">
            <input
              type="checkbox"
              checked={includeFertile}
              onChange={(e) => setIncludeFertile(e.target.checked)}
              className="h-4 w-4 rounded border-slate-600 accent-amber-500"
            />
            Inclure les Fertiles
          </label>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-slate-300">
            <input
              type="checkbox"
              checked={includeNoGenUp}
              onChange={(e) => setIncludeNoGenUp(e.target.checked)}
              className="h-4 w-4 rounded border-slate-600 accent-amber-500"
            />
            Afficher aussi sans montée de gén
          </label>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-slate-300">
            <input
              type="checkbox"
              checked={allowHigherGenForLower}
              onChange={(e) => setAllowHigherGenForLower(e.target.checked)}
              className="h-4 w-4 rounded border-slate-600 accent-amber-500"
            />
            Autoriser gén. ≥ cible (objectif)
          </label>
        </div>
      </div>

      {lastBanner && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-500/35 bg-emerald-950/25 px-4 py-3 text-xs text-emerald-300">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{lastBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setLastBanner(null)}
            className="text-slate-400 hover:text-white"
          >
            Fermer
          </button>
        </div>
      )}

      {pairings.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-700 bg-slate-900/40 p-10 text-center">
          <Compass className="mx-auto mb-2 h-8 w-8 text-slate-600" />
          <p className="text-sm text-slate-400">
            Aucun accouplement pertinent trouvé avec le stock disponible. Vérifie les sexes/états ou coche « Afficher aussi sans montée de gén ».
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {renderGroup(
            'Priorité 1 · Objectifs fixés',
            <Sparkles className="h-4 w-4 text-amber-400" />,
            goalPairs,
            'text-amber-300'
          )}
          {renderGroup(
            'Priorité 2 · Montée de génération',
            <TrendingUp className="h-4 w-4 text-emerald-400" />,
            genUpPairs,
            'text-emerald-300'
          )}
          {renderGroup(
            'Autres couples possibles (même génération)',
            <Compass className="h-4 w-4 text-slate-400" />,
            otherPairs,
            'text-slate-400'
          )}
        </div>
      )}
    </div>
  );
}

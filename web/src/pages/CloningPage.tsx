import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Dna, ShieldAlert, Sparkles } from 'lucide-react';
import type {
  Goal,
  MountDefinition,
  MountInstance,
  MountSalePrice,
  SalePipelineItem,
  Species,
} from '../core/types';
import { ENCLOS_CAPACITY } from '../core/enclos';
import { formatMountRef } from '../core/codes';
import { resolveInstanceGps } from '../core/genetics';
import { computeRecipeUtility, isDeadEndForSale } from '../core/optimizer';
import { MountAvatar } from '../components/MountAvatar';
import { GenBadge, GpLabel, MountTagBadge, SexBadge, StatePill } from '../components/MountBadge';
import { Switch } from '../components/ui/Switch';

interface Props {
  species: Species;
  catalog: MountDefinition[];
  mounts: MountInstance[];
  goals: Goal[];
  unlockedDefIds: string[];
  unlockedEnclos: number;
  mountSalePrices?: Record<string, MountSalePrice>;
  salePipeline?: SalePipelineItem[];
  readOnly?: boolean;
  onClone: (mountAId: string, mountBId: string, chosenId: string) => MountInstance | null;
}

interface ClonePair {
  a: MountInstance;
  b: MountInstance;
  gen: number;
  isSameVariety: boolean;
  goalScore: number;
  isUseful: boolean;
  reason: string;
  score: number;
}

export function CloningPage({
  species,
  catalog,
  mounts,
  goals,
  unlockedDefIds,
  unlockedEnclos,
  mountSalePrices = {},
  salePipeline = [],
  readOnly = false,
  onClone,
}: Props) {
  const byDefId = useMemo(() => new Map(catalog.map((d) => [d.id, d])), [catalog]);
  const byInstId = useMemo(() => new Map(mounts.map((m) => [m.id, m])), [mounts]);
  const [includeNonSterile, setIncludeNonSterile] = useState(false);
  const [forceShowDerogation, setForceShowDerogation] = useState(false);
  const [genFilter, setGenFilter] = useState<string>('all');
  const [winnerChoice, setWinnerChoice] = useState<Record<string, string>>({});
  const [banner, setBanner] = useState<string | null>(null);

  const speciesGoals = useMemo(
    () => goals.filter((g) => g.species === species),
    [goals, species]
  );

  const utility = useMemo(
    () => computeRecipeUtility(catalog, speciesGoals, mounts, unlockedDefIds),
    [catalog, speciesGoals, mounts, unlockedDefIds]
  );

  const sterileCount = useMemo(
    () => mounts.filter((m) => m.state === 'sterile').length,
    [mounts]
  );
  const fertileCount = useMemo(
    () => mounts.filter((m) => m.state === 'fertile').length,
    [mounts]
  );
  const fecondeCount = useMemo(
    () => mounts.filter((m) => m.state === 'feconde').length,
    [mounts]
  );

  const totalEnclosSlots = unlockedEnclos * ENCLOS_CAPACITY;
  const shouldDerogate = fertileCount < totalEnclosSlots;
  const showDerogation = shouldDerogate || forceShowDerogation;

  // Les montures actuellement dans le pipeline de vente (non vendues) sont exclues du clonage.
  const inPipelineIds = useMemo(() => {
    const set = new Set<string>();
    for (const item of salePipeline) {
      if (item.mountId && item.status !== 'sold') set.add(item.mountId);
    }
    return set;
  }, [salePipeline]);

  // Les stériles culs-de-sac non marquées « Invendable » sont réservées à la vente et exclues du clonage.
  const reservedForSaleIds = useMemo(() => {
    const set = new Set<string>();
    for (const m of mounts) {
      if (inPipelineIds.has(m.id)) continue;
      if (m.state === 'sterile' && isDeadEndForSale(m.defId, utility.deadEndDefIds, mountSalePrices)) {
        set.add(m.id);
      }
    }
    return set;
  }, [mounts, inPipelineIds, utility.deadEndDefIds, mountSalePrices]);

  const candidates = useMemo(
    () =>
      mounts.filter(
        (m) =>
          !inPipelineIds.has(m.id) &&
          !reservedForSaleIds.has(m.id) &&
          (m.state === 'sterile' || includeNonSterile)
      ),
    [mounts, inPipelineIds, reservedForSaleIds, includeNonSterile]
  );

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

  const allPairs = useMemo<ClonePair[]>(() => {
    const list: ClonePair[] = [];
    for (const [gen, group] of byGen.entries()) {
      if (group.length < 2) continue;
      for (let i = 0; i < group.length; i++) {
        for (let j = i + 1; j < group.length; j++) {
          const a = group[i];
          const b = group[j];
          const isSameVariety = a.defId === b.defId;
          const aGoal = utility.goalRelevantDefIds.has(a.defId);
          const bGoal = utility.goalRelevantDefIds.has(b.defId);
          const goalScore = (aGoal ? 1 : 0) + (bGoal ? 1 : 0);
          const aUseful = utility.strictUsefulDefIds.has(a.defId);
          const bUseful = utility.strictUsefulDefIds.has(b.defId);
          const isUseful = aUseful || bUseful || goalScore > 0;
          const bothSterile = a.state === 'sterile' && b.state === 'sterile';

          let reason = isSameVariety ? '100 % même variété' : 'Dérogation 50 / 50';
          if (isSameVariety && goalScore > 0) reason = 'Objectif garanti (100 %)';
          else if (isSameVariety && isUseful) reason = 'Utile garanti (100 %)';
          else if (!isSameVariety && goalScore > 0) reason = 'Dérogation objectif (50/50)';
          else if (!isSameVariety && gen >= 5) reason = 'Dérogation haute gén. (50/50)';

          const score =
            (isSameVariety ? 1000 : 0) +
            goalScore * 150 +
            (isUseful ? 60 : 0) +
            gen * 12 +
            (bothSterile ? 25 : 0);

          list.push({ a, b, gen, isSameVariety, goalScore, isUseful, reason, score });
        }
      }
    }
    list.sort((x, y) => y.score - x.score);
    return list;
  }, [byGen, utility]);

  // Priorité 1 : duos identiques disjoints (100 % déterministes, sans hasard)
  const safePairs = useMemo<ClonePair[]>(() => {
    const used = new Set<string>();
    const picked: ClonePair[] = [];
    for (const p of allPairs) {
      if (!p.isSameVariety) continue;
      if (used.has(p.a.id) || used.has(p.b.id)) continue;
      used.add(p.a.id);
      used.add(p.b.id);
      picked.push(p);
    }
    return picked;
  }, [allPairs]);

  // Priorité 2 : dérogation 50/50 (uniquement sur les montures non déjà prises en duo identique)
  const derogationPairs = useMemo<ClonePair[]>(() => {
    const used = new Set<string>();
    for (const p of safePairs) {
      used.add(p.a.id);
      used.add(p.b.id);
    }
    const picked: ClonePair[] = [];
    for (const p of allPairs) {
      if (p.isSameVariety) continue;
      if (used.has(p.a.id) || used.has(p.b.id)) continue;
      used.add(p.a.id);
      used.add(p.b.id);
      picked.push(p);
    }
    return picked;
  }, [allPairs, safePairs]);

  const keepList = useMemo(() => {
    const sterile = mounts.filter((m) => m.state === 'sterile' && !inPipelineIds.has(m.id));
    const safeIds = new Set<string>();
    for (const p of safePairs) {
      safeIds.add(p.a.id);
      safeIds.add(p.b.id);
    }
    const derogIds = new Set<string>();
    for (const p of derogationPairs) {
      derogIds.add(p.a.id);
      derogIds.add(p.b.id);
    }
    return sterile
      .map((m) => {
        const def = byDefId.get(m.defId);
        const gen = def?.gen ?? 1;
        const isGoal = utility.goalRelevantDefIds.has(m.defId);
        const isUseful = utility.strictUsefulDefIds.has(m.defId);
        const inSafe = safeIds.has(m.id);
        const inDerog = derogIds.has(m.id);
        let verdict: 'sell' | 'safe' | 'derog' | 'wait' | 'extract' = 'extract';
        let label = 'Surplus / extractible';
        if (reservedForSaleIds.has(m.id)) {
          verdict = 'sell';
          label = 'À vendre (cul-de-sac)';
        } else if (inSafe) {
          verdict = 'safe';
          label = isGoal ? 'À cloner (100 % objectif)' : 'À cloner (100 % identique)';
        } else if (isGoal || gen >= 5 || isUseful) {
          verdict = showDerogation && inDerog ? 'derog' : 'wait';
          label =
            showDerogation && inDerog
              ? 'Dérogation 50/50 possible'
              : isGoal
                ? 'À garder (objectif, attend double)'
                : gen >= 5
                  ? 'À garder (haute gén., attend double)'
                  : 'À garder (utile, attend double)';
        } else if (showDerogation && inDerog) {
          verdict = 'derog';
          label = 'Dérogation 50/50 possible';
        }
        return { mount: m, def, gen, verdict, label };
      })
      .sort((x, y) => {
        const rank = { sell: 0, safe: 1, derog: 2, wait: 3, extract: 4 };
        if (rank[x.verdict] !== rank[y.verdict]) return rank[x.verdict] - rank[y.verdict];
        return y.gen - x.gen;
      });
  }, [mounts, inPipelineIds, safePairs, derogationPairs, byDefId, utility, showDerogation, reservedForSaleIds]);

  const gensAvailable = useMemo(
    () => Array.from(byGen.keys()).sort((a, b) => b - a),
    [byGen]
  );

  const filteredAllPairs = useMemo(
    () =>
      genFilter === 'all' ? allPairs : allPairs.filter((p) => String(p.gen) === genFilter),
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
        `Clonage validé : ${formatMountRef(p.a)} + ${formatMountRef(p.b)} détruites → clone ${formatMountRef(clone)} (${def?.name ?? clone.defId}) créé en Fertile.`
      );
    }
  }

  function renderPairRow(p: ClonePair, idx: number, variant: 'safe' | 'derog' | 'normal') {
    const aDef = byDefId.get(p.a.defId);
    const bDef = byDefId.get(p.b.defId);
    const aGps = resolveInstanceGps(p.a, byInstId, byDefId);
    const bGps = resolveInstanceGps(p.b, byInstId, byDefId);
    const key = pairKey(p);
    const chosenId = winnerChoice[key] ?? p.a.id;

    return (
      <div
        key={key}
        className="app-card space-y-3 rounded-2xl p-4"
        style={
          variant === 'safe'
            ? { borderColor: 'var(--state-feconde-bd)' }
            : variant === 'derog'
              ? { borderColor: 'var(--sp-border)' }
              : undefined
        }
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 text-sm">
            <span
              className="app-soft flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold"
              style={{ color: 'var(--text-muted)' }}
            >
              {idx + 1}
            </span>
            <GenBadge gen={p.gen} />

            <div className="flex items-center gap-2">
              <MountAvatar species={species} name={aDef?.name ?? p.a.defId} size="sm" />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold">{aDef?.name ?? p.a.defId}</span>
                  <SexBadge sex={p.a.sex} compact />
                </div>
                <div className="flex items-center gap-1.5">
                  <MountTagBadge mount={p.a} size="xs" />
                  <StatePill state={p.a.state} />
                </div>
                <GpLabel gp1={aGps.gp1} gp2={aGps.gp2} isFallback={aGps.isFallback} className="max-w-[200px]" />
              </div>
            </div>

            <span className="font-bold opacity-45">+</span>

            <div className="flex items-center gap-2">
              <MountAvatar species={species} name={bDef?.name ?? p.b.defId} size="sm" />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold">{bDef?.name ?? p.b.defId}</span>
                  <SexBadge sex={p.b.sex} compact />
                </div>
                <div className="flex items-center gap-1.5">
                  <MountTagBadge mount={p.b} size="xs" />
                  <StatePill state={p.b.state} />
                </div>
                <GpLabel gp1={bGps.gp1} gp2={bGps.gp2} isFallback={bGps.isFallback} className="max-w-[200px]" />
              </div>
            </div>
          </div>

          <span
            className="rounded-full px-2.5 py-0.5 text-xs font-semibold"
            style={
              p.isSameVariety
                ? {
                    backgroundColor: 'var(--state-feconde-bg)',
                    color: 'var(--state-feconde-fg)',
                  }
                : {
                    backgroundColor: 'var(--sp-soft)',
                    color: 'var(--sp-text)',
                  }
            }
          >
            {p.reason}
          </span>
        </div>

        <div
          className="flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-xs"
          style={{ borderColor: 'var(--border)' }}
        >
          <span style={{ color: 'var(--text-muted)' }}>
            → 1 clone Fertile ({p.isSameVariety ? '100 % garanti' : 'tirage 50 / 50'})
          </span>

          {!readOnly && (
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-stretch">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {(
                  [
                    { inst: p.a, def: aDef, gps: aGps },
                    { inst: p.b, def: bDef, gps: bGps },
                  ] as const
                ).map(({ inst, def, gps }) => {
                  const selected = chosenId === inst.id;
                  return (
                    <button
                      key={inst.id}
                      type="button"
                      onClick={() =>
                        setWinnerChoice((prev) => ({ ...prev, [key]: inst.id }))
                      }
                      className={`app-chip flex cursor-pointer items-center gap-2 rounded-xl px-2.5 py-2 text-left transition ${
                        selected ? 'app-chip-active' : ''
                      }`}
                    >
                      <MountAvatar species={species} name={def?.name ?? inst.defId} size="xs" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <MountTagBadge mount={inst} size="xs" />
                          <span className="truncate text-[11px] font-bold">
                            {def?.name ?? inst.defId}
                          </span>
                          <SexBadge sex={inst.sex} compact />
                        </div>
                        <GpLabel
                          gp1={gps.gp1}
                          gp2={gps.gp2}
                          isFallback={gps.isFallback}
                          className="max-w-[220px]"
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => handleClone(p)}
                className="app-btn-primary inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-xs"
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
          <h1 className="text-2xl font-bold tracking-tight">Clonage</h1>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            Priorité aux <strong>duos identiques (100 %)</strong> pour éviter le hasard. Dérogation{' '}
            <strong>50/50</strong> suggérée si les fertiles ne suffisent pas à remplir vos enclos.
          </p>
        </div>
        <div className="app-card flex flex-wrap items-center gap-1 rounded-xl px-2 py-1">
          <Switch
            checked={includeNonSterile}
            onChange={setIncludeNonSterile}
            label="Inclure non-stériles"
          />
          <Switch
            checked={forceShowDerogation}
            onChange={setForceShowDerogation}
            label="Afficher dérogation 50/50"
          />
        </div>
      </div>

      {reservedForSaleIds.size > 0 && (
        <div
          className="flex items-start gap-2.5 rounded-xl border px-4 py-3 text-xs"
          style={{
            backgroundColor: 'rgba(245, 158, 11, 0.12)',
            borderColor: 'rgba(245, 158, 11, 0.35)',
            color: '#f59e0b',
          }}
        >
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <strong>{reservedForSaleIds.size} stérile{reservedForSaleIds.size > 1 ? 's' : ''} cul-de-sac</strong>{' '}
            réservée{reservedForSaleIds.size > 1 ? 's' : ''} à la vente (exclue{reservedForSaleIds.size > 1 ? 's' : ''} du clonage).
            Marque une variété « Invendable » dans l&apos;onglet Vente si tu veux la réintégrer au clonage.
          </div>
        </div>
      )}

      {shouldDerogate && (
        <div
          className="flex items-start gap-2.5 rounded-xl border px-4 py-3 text-xs"
          style={{
            backgroundColor: 'var(--sp-soft)',
            borderColor: 'var(--sp-border)',
            color: 'var(--sp-text)',
          }}
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <strong>Dérogation 50/50 recommandée</strong> : vous avez{' '}
            <strong>{fertileCount}</strong> fertile{fertileCount > 1 ? 's' : ''} pour{' '}
            <strong>{totalEnclosSlots}</strong> places d&apos;enclos disponibles ({unlockedEnclos} enclos).
            Mieux vaut tenter un clonage pour obtenir un fertile utile que combler un enclos avec des G1.
          </div>
        </div>
      )}

      {banner && (
        <div
          className="flex items-center justify-between gap-2 rounded-xl border px-4 py-3 text-xs"
          style={{
            backgroundColor: 'var(--state-feconde-bg)',
            borderColor: 'var(--state-feconde-bd)',
            color: 'var(--state-feconde-fg)',
          }}
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{banner}</span>
          </div>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="cursor-pointer font-semibold opacity-80 hover:opacity-100"
          >
            Fermer
          </button>
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="app-card rounded-2xl p-3.5">
          <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-faint)' }}>
            Stériles
          </div>
          <div className="mt-1 font-mono text-2xl font-bold" style={{ color: 'var(--state-sterile-fg)' }}>
            {sterileCount}
          </div>
        </div>
        <div className="app-card rounded-2xl p-3.5">
          <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-faint)' }}>
            Fertiles / places
          </div>
          <div className="mt-1 font-mono text-2xl font-bold" style={{ color: shouldDerogate ? 'var(--sp-text)' : 'var(--state-fertile-fg)' }}>
            {fertileCount} / {totalEnclosSlots}
          </div>
          <div className="text-[10px]" style={{ color: 'var(--text-faint)' }}>
            + {fecondeCount} féconde{fecondeCount > 1 ? 's' : ''}
          </div>
        </div>
        <div className="app-card rounded-2xl p-3.5">
          <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-faint)' }}>
            Duos sûrs (100 %)
          </div>
          <div className="mt-1 font-mono text-2xl font-bold" style={{ color: 'var(--state-feconde-fg)' }}>
            {safePairs.length}
          </div>
        </div>
        <div className="app-card rounded-2xl p-3.5">
          <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-faint)' }}>
            Dérogations 50/50
          </div>
          <div className="mt-1 font-mono text-2xl font-bold" style={{ color: 'var(--sp-text)' }}>
            {derogationPairs.length}
          </div>
        </div>
      </div>

      {/* Priorité 1 : Duos identiques */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4" style={{ color: 'var(--state-feconde-fg)' }} />
          <h2 className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--state-feconde-fg)' }}>
            Priorité 1 · Clones sûrs — 100 % identiques ({safePairs.length})
          </h2>
        </div>
        {safePairs.length === 0 ? (
          <div className="app-soft rounded-2xl border-dashed p-8 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
            Aucun doublon stérile de même variété disponible pour un clonage 100 % garanti.
          </div>
        ) : (
          <div className="space-y-2.5">
            {safePairs.map((p, idx) => renderPairRow(p, idx, 'safe'))}
          </div>
        )}
      </section>

      {/* Priorité 2 : Dérogation 50/50 */}
      {showDerogation && (
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" style={{ color: 'var(--sp)' }} />
            <h2 className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--sp-text)' }}>
              Priorité 2 · Dérogation 50/50 — même génération ({derogationPairs.length})
            </h2>
          </div>
          {derogationPairs.length === 0 ? (
            <div className="app-soft rounded-2xl border-dashed p-6 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
              Aucune paire supplémentaire de même génération disponible.
            </div>
          ) : (
            <div className="space-y-2.5">
              {derogationPairs.map((p, idx) => renderPairRow(p, idx, 'derog'))}
            </div>
          )}
        </section>
      )}

      {/* Steriles to keep vs extract */}
      {keepList.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4" style={{ color: 'var(--state-fertile-fg)' }} />
            <h2 className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              Stériles à conserver ({keepList.length})
            </h2>
          </div>
          <div className="app-card overflow-hidden rounded-2xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead
                  className="border-b uppercase tracking-wide"
                  style={{
                    borderColor: 'var(--border)',
                    backgroundColor: 'var(--surface-2)',
                    color: 'var(--text-faint)',
                  }}
                >
                  <tr>
                    <th className="px-4 py-2.5">Code</th>
                    <th className="px-4 py-2.5">Gén</th>
                    <th className="px-4 py-2.5">Variété &amp; GP</th>
                    <th className="px-4 py-2.5">Sexe</th>
                    <th className="px-4 py-2.5">Recommandation</th>
                  </tr>
                </thead>
                <tbody>
                  {keepList.map(({ mount, def, verdict, label }) => {
                    const gps = resolveInstanceGps(mount, byInstId, byDefId);
                    return (
                      <tr
                        key={mount.id}
                        className="border-t transition"
                        style={{ borderColor: 'var(--border)' }}
                      >
                        <td className="px-4 py-2">
                          <MountTagBadge mount={mount} size="sm" />
                        </td>
                        <td className="px-4 py-2">{def && <GenBadge gen={def.gen} />}</td>
                        <td className="px-4 py-2">
                          <div className="flex items-center gap-2">
                            <MountAvatar species={species} name={def?.name ?? mount.defId} size="xs" />
                            <div className="min-w-0">
                              <div className="font-medium">{def?.name ?? mount.defId}</div>
                              <GpLabel gp1={gps.gp1} gp2={gps.gp2} isFallback={gps.isFallback} className="max-w-[220px]" />
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-2"><SexBadge sex={mount.sex} compact /></td>
                        <td className="px-4 py-2">
                          <span
                            className="rounded-full px-2 py-0.5 font-medium"
                            style={
                              verdict === 'sell'
                                ? {
                                    backgroundColor: 'rgba(245, 158, 11, 0.16)',
                                    color: '#f59e0b',
                                  }
                                : verdict === 'safe'
                                  ? {
                                      backgroundColor: 'var(--state-feconde-bg)',
                                      color: 'var(--state-feconde-fg)',
                                    }
                                  : verdict === 'derog'
                                    ? {
                                        backgroundColor: 'var(--sp-soft)',
                                        color: 'var(--sp-text)',
                                      }
                                    : verdict === 'wait'
                                      ? {
                                          backgroundColor: 'var(--state-fertile-bg)',
                                          color: 'var(--state-fertile-fg)',
                                        }
                                      : {
                                          backgroundColor: 'var(--surface-2)',
                                          color: 'var(--text-faint)',
                                        }
                            }
                          >
                            {label}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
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
            <Dna className="h-4 w-4" style={{ color: 'var(--text-faint)' }} />
            <h2 className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              Tous les clonages possibles ({filteredAllPairs.length})
            </h2>
          </div>
          {gensAvailable.length > 0 && (
            <select
              value={genFilter}
              onChange={(e) => setGenFilter(e.target.value)}
              className="app-input rounded-lg px-3 py-1.5 text-xs"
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
          <div className="app-soft rounded-2xl border-dashed p-6 text-center text-xs" style={{ color: 'var(--text-faint)' }}>
            Aucun clonage possible avec ces filtres.
          </div>
        ) : (
          <div className="max-h-[520px] space-y-2 overflow-y-auto pr-1">
            {filteredAllPairs.slice(0, 80).map((p, idx) => renderPairRow(p, idx, 'normal'))}
            {filteredAllPairs.length > 80 && (
              <div className="py-2 text-center text-xs" style={{ color: 'var(--text-faint)' }}>
                Affichage limité aux 80 premières paires — filtre par génération pour affiner.
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

import { useMemo, useRef, useState } from 'react';
import { ArrowRight, AlertTriangle, CheckCircle2, Dna, FlaskConical, ShieldAlert, Sparkles, Undo2 } from 'lucide-react';
import type {
  Enclos,
  Goal,
  MountDefinition,
  MountInstance,
  MountSalePrice,
  SalePipelineItem,
  Species,
} from '../core/types';
import { ENCLOS_CAPACITY } from '../core/enclos';
import { formatMountRef } from '../core/codes';
import { computeExtractionValue, EXTRACTION_RESOURCE_BY_SPECIES } from '../core/extraction';
import { resolveInstanceGps } from '../core/genetics';
import { computeRecipeUtility, isDeadEndForSale } from '../core/optimizer';
import { MountAvatar } from '../components/MountAvatar';
import { GenBadge, GpLabel, MountTagBadge, SexBadge } from '../components/MountBadge';
import { Switch } from '../components/ui/Switch';

interface Props {
  species: Species;
  catalog: MountDefinition[];
  mounts: MountInstance[];
  goals: Goal[];
  unlockedDefIds: string[];
  unlockedEnclos: number;
  enclos?: Enclos[];
  mountSalePrices?: Record<string, MountSalePrice>;
  salePipeline?: SalePipelineItem[];
  resourcePrices?: Record<string, number>;
  readOnly?: boolean;
  onClone: (mountAId: string, mountBId: string, chosenId: string) => MountInstance | null;
  onUndoClone?: (
    cloneId: string,
    mountA: MountInstance,
    mountB: MountInstance,
    aEnclosIds?: number[],
    bEnclosIds?: number[]
  ) => void;
  onExtractMount?: (mountId: string) => void;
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
  enclos = [],
  mountSalePrices = {},
  salePipeline = [],
  resourcePrices = {},
  readOnly = false,
  onClone,
  onUndoClone,
  onExtractMount,
}: Props) {
  const byDefId = useMemo(() => new Map(catalog.map((d) => [d.id, d])), [catalog]);
  const byInstId = useMemo(() => new Map(mounts.map((m) => [m.id, m])), [mounts]);
  const [includeNonSterile, setIncludeNonSterile] = useState(false);
  const [forceShowDerogation, setForceShowDerogation] = useState(false);
  const [genFilter, setGenFilter] = useState<string>('all');
  const [winnerChoice, setWinnerChoice] = useState<Record<string, string>>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [lastCloneKey, setLastCloneKey] = useState<string | null>(null);
  const [validatedClones, setValidatedClones] = useState<
    Array<{
      key: string;
      section: 'safe' | 'derog' | 'normal';
      slotIndex: number;
      a: MountInstance;
      b: MountInstance;
      aEnclosIds: number[];
      bEnclosIds: number[];
      clone: MountInstance;
      aName: string;
      bName: string;
      cloneName: string;
    }>
  >([]);

  // Ordre et numérotation figés par section tant qu'on reste sur l'onglet avec les mêmes filtres
  const filterSignature = `${species}|${includeNonSterile}|${genFilter}|${forceShowDerogation}`;
  const frozenOrderRef = useRef<{
    signature: string;
    sections: Record<'safe' | 'derog' | 'normal', { map: Map<string, number>; next: number }>;
  }>({
    signature: filterSignature,
    sections: {
      safe: { map: new Map(), next: 1 },
      derog: { map: new Map(), next: 1 },
      normal: { map: new Map(), next: 1 },
    },
  });
  if (frozenOrderRef.current.signature !== filterSignature) {
    frozenOrderRef.current = {
      signature: filterSignature,
      sections: {
        safe: { map: new Map(), next: 1 },
        derog: { map: new Map(), next: 1 },
        normal: { map: new Map(), next: 1 },
      },
    };
  }

  function getOrAssignCloneSlot(section: 'safe' | 'derog' | 'normal', key: string): number {
    const bucket = frozenOrderRef.current.sections[section];
    const existing = bucket.map.get(key);
    if (existing !== undefined) return existing;
    const assigned = bucket.next;
    bucket.map.set(key, assigned);
    bucket.next += 1;
    return assigned;
  }

  const speciesGoals = useMemo(
    () => goals.filter((g) => g.species === species),
    [goals, species]
  );

  const utility = useMemo(
    () => computeRecipeUtility(catalog, speciesGoals, mounts, unlockedDefIds),
    [catalog, speciesGoals, mounts, unlockedDefIds]
  );

  // Les montures actuellement dans le pipeline de vente (non vendues) sont exclues du clonage et du compteur de stériles.
  const inPipelineIds = useMemo(() => {
    const set = new Set<string>();
    for (const item of salePipeline) {
      if (item.mountId && item.status !== 'sold') set.add(item.mountId);
    }
    return set;
  }, [salePipeline]);

  const sterileCount = useMemo(
    () => mounts.filter((m) => m.state === 'sterile' && !inPipelineIds.has(m.id)).length,
    [mounts, inPipelineIds]
  );
  const fertileCount = useMemo(
    () => mounts.filter((m) => m.state === 'fertile').length,
    [mounts]
  );
  const fecondeCount = useMemo(
    () => mounts.filter((m) => m.state === 'feconde').length,
    [mounts]
  );

  const xpEnclosCount = useMemo(
    () => enclos.filter((e) => e.id <= unlockedEnclos && Boolean(e.isXp)).length,
    [enclos, unlockedEnclos]
  );
  const breedingEnclosCount = Math.max(0, unlockedEnclos - xpEnclosCount);
  const totalEnclosSlots = breedingEnclosCount * ENCLOS_CAPACITY;
  const shouldDerogate = fertileCount < totalEnclosSlots;
  const showDerogation = shouldDerogate || forceShowDerogation;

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

  const extractList = useMemo(
    () => keepList.filter((item) => item.verdict === 'extract'),
    [keepList]
  );
  const conserveList = useMemo(
    () => keepList.filter((item) => item.verdict !== 'extract'),
    [keepList]
  );
  const extractResourceName = EXTRACTION_RESOURCE_BY_SPECIES[species];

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

  function handleClone(p: ClonePair, section: 'safe' | 'derog' | 'normal', slotIndex: number) {
    const key = pairKey(p);
    const chosenId = winnerChoice[key] ?? p.a.id;
    const aEnclosIds = enclos.filter((e) => e.mountIds.includes(p.a.id)).map((e) => e.id);
    const bEnclosIds = enclos.filter((e) => e.mountIds.includes(p.b.id)).map((e) => e.id);
    const clone = onClone(p.a.id, p.b.id, chosenId);
    if (clone) {
      const aName = byDefId.get(p.a.defId)?.name ?? p.a.defId;
      const bName = byDefId.get(p.b.defId)?.name ?? p.b.defId;
      const cloneName = byDefId.get(clone.defId)?.name ?? clone.defId;
      setLastCloneKey(key);
      setValidatedClones((prev) => [
        ...prev,
        {
          key,
          section,
          slotIndex,
          a: p.a,
          b: p.b,
          aEnclosIds,
          bEnclosIds,
          clone,
          aName,
          bName,
          cloneName,
        },
      ]);
    }
  }

  function handleUndoValidatedClone(v: (typeof validatedClones)[number]) {
    if (!onUndoClone || readOnly) return;
    onUndoClone(v.clone.id, v.a, v.b, v.aEnclosIds, v.bEnclosIds);
    setValidatedClones((prev) => {
      const next = prev.filter((item) => item.key !== v.key);
      setLastCloneKey((cur) =>
        cur === v.key ? (next.length > 0 ? next[next.length - 1].key : null) : cur
      );
      return next;
    });
  }

  function renderValidatedCloneCard(
    v: (typeof validatedClones)[number]
  ) {
    const isLatest = v.key === lastCloneKey;
    return (
      <div
        key={`clone-done-${v.section}-${v.key}`}
        className="app-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4"
        style={
          isLatest
            ? {
                background: 'rgba(16, 185, 129, 0.12)',
                borderColor: 'rgba(16, 185, 129, 0.45)',
              }
            : {
                background: 'var(--surface-2)',
                borderColor: 'var(--border)',
              }
        }
      >
        <div className="flex flex-wrap items-center gap-2.5 text-sm">
          <span
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold"
            style={
              isLatest
                ? { backgroundColor: '#059669', color: '#ffffff' }
                : { backgroundColor: 'var(--surface)', color: 'var(--text-muted)' }
            }
          >
            {v.slotIndex}
          </span>
          <CheckCircle2
            className="h-5 w-5 shrink-0"
            style={{ color: isLatest ? '#059669' : 'var(--text-muted)' }}
          />
          <div className="flex items-center gap-1.5">
            <MountAvatar species={species} name={v.aName} size="xs" />
            <span className="text-xs font-semibold">{v.aName}</span>
            <span className="font-mono text-[11px] opacity-70">{formatMountRef(v.a)}</span>
          </div>
          <span className="font-bold opacity-40">+</span>
          <div className="flex items-center gap-1.5">
            <MountAvatar species={species} name={v.bName} size="xs" />
            <span className="text-xs font-semibold">{v.bName}</span>
            <span className="font-mono text-[11px] opacity-70">{formatMountRef(v.b)}</span>
          </div>
          <ArrowRight className="h-4 w-4 opacity-50" />
          <div
            className="inline-flex items-center gap-1.5 rounded-xl border px-2 py-1"
            style={{
              backgroundColor: isLatest ? 'rgba(255,255,255,0.65)' : 'var(--surface)',
              borderColor: isLatest ? 'rgba(16, 185, 129, 0.35)' : 'var(--border)',
            }}
          >
            <MountAvatar species={species} name={v.cloneName} size="xs" />
            <span className="text-xs font-bold">{v.cloneName}</span>
            <SexBadge sex={v.clone.sex} compact />
            <span
              className="rounded-md px-2 py-0.5 font-mono text-xs font-extrabold"
              style={{
                backgroundColor: isLatest ? '#059669' : 'var(--text-muted)',
                color: '#ffffff',
              }}
            >
              {v.clone.tagNumber ? `#${v.clone.tagNumber}` : formatMountRef(v.clone)}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {isLatest && onUndoClone && !readOnly && (
            <button
              type="button"
              onClick={() => handleUndoValidatedClone(v)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition hover:opacity-85"
              style={{
                borderColor: 'rgba(239, 68, 68, 0.4)',
                backgroundColor: 'rgba(239, 68, 68, 0.1)',
                color: '#dc2626',
              }}
              title="Annuler immédiatement ce clonage et restaurer les 2 montures"
            >
              <Undo2 className="h-3.5 w-3.5" />
              Annuler
            </button>
          )}
          <span
            className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
            style={
              isLatest
                ? { background: 'rgba(16, 185, 129, 0.2)', color: '#047857' }
                : { background: 'rgba(148, 163, 184, 0.18)', color: 'var(--text-muted)' }
            }
          >
            {isLatest ? 'Clonage validé · Fertile' : 'Cloné · Fertile'}
          </span>
        </div>
      </div>
    );
  }

  function renderSectionRows(
    list: ClonePair[],
    variant: 'safe' | 'derog' | 'normal'
  ) {
    const done = validatedClones.filter((v) => v.section === variant);
    const items: Array<
      | { kind: 'done'; entry: (typeof validatedClones)[number]; order: number }
      | { kind: 'pair'; pair: ClonePair; order: number }
    > = [
      ...list.map((pair) => {
        const order = getOrAssignCloneSlot(variant, pairKey(pair));
        return { kind: 'pair' as const, pair, order };
      }),
      ...done.map((entry) => ({
        kind: 'done' as const,
        entry,
        order: entry.slotIndex,
      })),
    ].sort((a, b) => a.order - b.order);
    return items.map((item) =>
      item.kind === 'done'
        ? renderValidatedCloneCard(item.entry)
        : renderPairRow(item.pair, item.order - 1, variant, item.order)
    );
  }

  function renderPairRow(
    p: ClonePair,
    idx: number,
    variant: 'safe' | 'derog' | 'normal',
    slotIndex = idx
  ) {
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

            {(
              [
                { inst: p.a, def: aDef, gps: aGps },
                null,
                { inst: p.b, def: bDef, gps: bGps },
              ] as const
            ).map((entry) => {
              if (!entry) {
                return (
                  <span key="plus" className="font-bold opacity-45">
                    +
                  </span>
                );
              }
              const { inst, def, gps } = entry;
              const selected = !readOnly && chosenId === inst.id;
              return (
                <button
                  key={inst.id}
                  type="button"
                  disabled={readOnly}
                  onClick={() =>
                    setWinnerChoice((prev) => ({ ...prev, [key]: inst.id }))
                  }
                  title={readOnly ? undefined : 'Cliquer pour conserver cette monture comme clone'}
                  className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left transition ${
                    readOnly ? 'cursor-default' : 'cursor-pointer hover:opacity-95'
                  } ${selected ? 'app-chip-active' : 'app-chip'}`}
                >
                  <MountAvatar species={species} name={def?.name ?? inst.defId} size="sm" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-xs font-bold">{def?.name ?? inst.defId}</span>
                      <SexBadge sex={inst.sex} compact />
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5">
                      <MountTagBadge mount={inst} size="xs" />
                      {selected && (
                        <span
                          className="inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-semibold"
                          style={{
                            backgroundColor: 'var(--sp-soft)',
                            color: 'var(--sp-text)',
                          }}
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          Clone
                        </span>
                      )}
                    </div>
                    <GpLabel gp1={gps.gp1} gp2={gps.gp2} isFallback={gps.isFallback} className="max-w-[210px]" />
                  </div>
                </button>
              );
            })}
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
            <button
              type="button"
              onClick={() => handleClone(p, variant, slotIndex)}
              className="app-btn-primary inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-xs"
            >
              <Dna className="h-3.5 w-3.5" />
              Cloner
            </button>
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
            <strong>{totalEnclosSlots}</strong> places d&apos;enclos disponibles ({breedingEnclosCount} enclos d&apos;élevage
            {xpEnclosCount > 0 ? `, ${xpEnclosCount} réservé${xpEnclosCount > 1 ? 's' : ''} XP` : ''}).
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
        {safePairs.length === 0 && !validatedClones.some((v) => v.section === 'safe') ? (
          <div className="app-soft rounded-2xl border-dashed p-8 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
            Aucun doublon stérile de même variété disponible pour un clonage 100 % garanti.
          </div>
        ) : (
          <div className="space-y-2.5">
            {renderSectionRows(safePairs, 'safe')}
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
          {derogationPairs.length === 0 && !validatedClones.some((v) => v.section === 'derog') ? (
            <div className="app-soft rounded-2xl border-dashed p-6 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
              Aucune paire supplémentaire de même génération disponible.
            </div>
          ) : (
            <div className="space-y-2.5">
              {renderSectionRows(derogationPairs, 'derog')}
            </div>
          )}
        </section>
      )}

      {/* Steriles to keep vs extract */}
      {conserveList.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4" style={{ color: 'var(--state-fertile-fg)' }} />
            <h2 className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              Stériles à conserver ({conserveList.length})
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
                  {conserveList.map(({ mount, def, verdict, label }) => {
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

      {/* À extraire (clonage sans intérêt / invendables restantes) */}
      {extractList.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <FlaskConical className="h-4 w-4 text-rose-400" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-rose-400">
              À extraire — sans intérêt en clonage ({extractList.length})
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
                    <th className="px-4 py-2.5">Variété</th>
                    <th className="px-4 py-2.5">Sexe</th>
                    <th className="px-4 py-2.5 text-right">Extraction</th>
                    {!readOnly && onExtractMount && (
                      <th className="px-4 py-2.5 text-right">Action</th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {extractList.map(({ mount, def, gen }) => {
                    const extVal = computeExtractionValue(species, gen, resourcePrices);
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
                            <span className="font-medium">{def?.name ?? mount.defId}</span>
                          </div>
                        </td>
                        <td className="px-4 py-2"><SexBadge sex={mount.sex} compact /></td>
                        <td className="px-4 py-2 text-right font-mono">
                          <div>{gen}× {extractResourceName}</div>
                          {extVal !== null && (
                            <div className="text-[11px] font-bold text-rose-400">
                              ≈ {extVal.toLocaleString('fr-FR')} ₭
                            </div>
                          )}
                        </td>
                        {!readOnly && onExtractMount && (
                          <td className="px-4 py-2 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                if (
                                  window.confirm(
                                    `Extraire ${formatMountRef(mount)} (${def?.name ?? mount.defId}) pour ${gen}× ${extractResourceName} ? La monture sera supprimée du Trombinoscope.`
                                  )
                                ) {
                                  onExtractMount(mount.id);
                                  setBanner(
                                    `Extraction validée : ${formatMountRef(mount)} détruite → ${gen}× ${extractResourceName}${extVal !== null ? ` (≈ ${extVal.toLocaleString('fr-FR')} ₭)` : ''}.`
                                  );
                                }
                              }}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/15 px-2.5 py-1 text-[11px] font-semibold text-rose-400 transition hover:bg-rose-500/25"
                            >
                              <FlaskConical className="h-3 w-3" />
                              Extraire
                            </button>
                          </td>
                        )}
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
        {filteredAllPairs.length === 0 && !validatedClones.some((v) => v.section === 'normal') ? (
          <div className="app-soft rounded-2xl border-dashed p-6 text-center text-xs" style={{ color: 'var(--text-faint)' }}>
            Aucun clonage possible avec ces filtres.
          </div>
        ) : (
          <div className="max-h-[520px] space-y-2 overflow-y-auto pr-1">
            {renderSectionRows(filteredAllPairs.slice(0, 80), 'normal')}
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

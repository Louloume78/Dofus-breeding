import { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Coins,
  Compass,
  HeartHandshake,
  Info,
  Plus,
  ShieldAlert,
  Sparkles,
  Target,
  TrendingUp,
  Undo2,
  X,
} from 'lucide-react';
import type {
  BreedingEvent,
  Goal,
  MountDefinition,
  MountInstance,
  MountSalePrice,
  Sex,
  Species,
} from '../core/types';
import type { ViewMode } from '../core/uiPrefs';
import {
  computeOptimalStrategy,
  computeRecipeUtility,
  isDeadEndForSale,
  type StrategyPairing,
  type StrategyPoolMode,
} from '../core/optimizer';
import { formatMountRef, getNextTagNumbers } from '../core/codes';
import { GenBadge, GpLabel, MountTagBadge, SexBadge, StatePill } from '../components/MountBadge';
import { MountAvatar } from '../components/MountAvatar';
import { NextTagNumbersBanner } from '../components/NextTagNumbersBanner';
import { Switch } from '../components/ui/Switch';

const INITIAL_VISIBLE_OUTCOMES = 5;

interface ValidatedPairEntry {
  key: string;
  eventId: string;
  priorityGroup: StrategyPairing['priorityGroup'];
  slotIndex: number;
  male: MountInstance;
  female: MountInstance;
  outcomes: StrategyPairing['simulation']['outcomes'];
  babies: Array<{ code: string; tagNumber?: number; defId: string; sex: Sex }>;
  extraOpen: boolean;
  extraDefId: string;
  extraSex: Sex;
}

interface Props {
  species: Species;
  catalog: MountDefinition[];
  mounts: MountInstance[];
  goals: Goal[];
  unlockedDefIds: string[];
  mountSalePrices?: Record<string, MountSalePrice>;
  breederLevel?: number;
  readOnly?: boolean;
  onSetBreederLevel?: (lvl: number) => void;
  viewMode: ViewMode;
  focusTarget?: { defId: string; goalId?: string; isIntermediate?: boolean } | null;
  onClearFocus?: () => void;
  onOpenInSimulator: (maleId: string, femaleId: string) => void;
  onRecordBreeding: (
    species: Species,
    p1: MountInstance,
    p2: MountInstance,
    babyDefId: string,
    babySex: Sex
  ) => { event: BreedingEvent; baby: MountInstance } | null;
  onAddExtraBaby: (eventId: string, babyDefId: string, babySex: Sex) => MountInstance | null;
  onUndoEvent?: (eventId: string) => void;
}

export function StrategyPage({
  species,
  catalog,
  mounts,
  goals,
  unlockedDefIds,
  mountSalePrices = {},
  breederLevel,
  readOnly = false,
  onSetBreederLevel,
  viewMode,
  focusTarget,
  onClearFocus,
  onOpenInSimulator,
  onRecordBreeding,
  onAddExtraBaby,
  onUndoEvent,
}: Props) {
  const byDefId = useMemo(() => new Map(catalog.map((d) => [d.id, d])), [catalog]);
  const [poolMode, setPoolMode] = useState<StrategyPoolMode>('feconde');
  const [flexibleMode, setFlexibleMode] = useState(false);
  const [includeFallbackParents, setIncludeFallbackParents] = useState(false);
  const [includeReserved, setIncludeReserved] = useState(false);

  const [choices, setChoices] = useState<Record<string, { defId: string; sex: Sex }>>({});
  const [showAllFor, setShowAllFor] = useState<Record<string, boolean>>({});
  const [expandedOutcomesFor, setExpandedOutcomesFor] = useState<Record<string, boolean>>({});
  const [lastValidatedKey, setLastValidatedKey] = useState<string | null>(null);
  const [validatedPairs, setValidatedPairs] = useState<ValidatedPairEntry[]>([]);

  // Ordre et numérotation figés par groupe tant qu'on reste sur l'onglet avec les mêmes filtres
  const filterSignature = `${species}|${poolMode}|${flexibleMode}|${includeFallbackParents}|${includeReserved}`;
  const frozenOrderRef = useRef<{
    signature: string;
    groups: Record<StrategyPairing['priorityGroup'], { map: Map<string, number>; next: number }>;
  }>({
    signature: filterSignature,
    groups: {
      goal: { map: new Map(), next: 1 },
      gen_up: { map: new Map(), next: 1 },
      sale_breed: { map: new Map(), next: 1 },
      other: { map: new Map(), next: 1 },
    },
  });
  if (frozenOrderRef.current.signature !== filterSignature) {
    frozenOrderRef.current = {
      signature: filterSignature,
      groups: {
        goal: { map: new Map(), next: 1 },
        gen_up: { map: new Map(), next: 1 },
        sale_breed: { map: new Map(), next: 1 },
        other: { map: new Map(), next: 1 },
      },
    };
  }

  function getOrAssignSlotNumber(groupKey: StrategyPairing['priorityGroup'], key: string): number {
    const bucket = frozenOrderRef.current.groups[groupKey];
    const existing = bucket.map.get(key);
    if (existing !== undefined) return existing;
    const assigned = bucket.next;
    bucket.map.set(key, assigned);
    bucket.next += 1;
    return assigned;
  }

  function handleUndoValidated(v: ValidatedPairEntry) {
    if (!onUndoEvent) return;
    onUndoEvent(v.eventId);
    setValidatedPairs((prev) => {
      const next = prev.filter((item) => item.key !== v.key);
      setLastValidatedKey((cur) =>
        cur === v.key ? (next.length > 0 ? next[next.length - 1].key : null) : cur
      );
      return next;
    });
  }

  const sortedCatalog = useMemo(
    () => [...catalog].sort((a, b) => a.gen - b.gen || a.name.localeCompare(b.name, 'fr')),
    [catalog]
  );

  const speciesGoals = useMemo(
    () => goals.filter((g) => g.species === species),
    [goals, species]
  );

  const utility = useMemo(
    () => computeRecipeUtility(catalog, speciesGoals, mounts, unlockedDefIds),
    [catalog, speciesGoals, mounts, unlockedDefIds]
  );

  const pairings = useMemo(
    () =>
      computeOptimalStrategy(
        speciesGoals,
        mounts,
        catalog,
        poolMode,
        flexibleMode,
        flexibleMode,
        unlockedDefIds,
        false,
        mountSalePrices,
        includeFallbackParents,
        includeReserved
      ),
    [
      speciesGoals,
      mounts,
      catalog,
      poolMode,
      flexibleMode,
      unlockedDefIds,
      mountSalePrices,
      includeFallbackParents,
      includeReserved,
    ]
  );

  const goalPairs = pairings.filter((p) => p.priorityGroup === 'goal');
  const genUpPairs = pairings.filter((p) => p.priorityGroup === 'gen_up');
  const saleBreedPairs = pairings.filter((p) => p.priorityGroup === 'sale_breed');
  const otherPairs = pairings.filter((p) => p.priorityGroup === 'other');

  const focusedDef = focusTarget ? byDefId.get(focusTarget.defId) : undefined;
  const focusedPairing = useMemo(() => {
    if (!focusTarget) return null;
    const exact = pairings
      .filter((p) => p.targetDefId === focusTarget.defId)
      .sort((a, b) => b.targetProbability - a.targetProbability);
    if (exact.length > 0) return exact[0];
    const canProduce = pairings
      .map((p) => ({
        pairing: p,
        prob:
          p.simulation.outcomes.find((o) => o.defId === focusTarget.defId)?.probability ?? 0,
      }))
      .filter((x) => x.prob > 0)
      .sort((a, b) => b.prob - a.prob);
    if (canProduce.length > 0) return canProduce[0].pairing;
    if (focusTarget.goalId) {
      const byGoal = pairings
        .filter((p) => p.goalId === focusTarget.goalId)
        .sort((a, b) => b.targetProbability - a.targetProbability);
      if (byGoal.length > 0) return byGoal[0];
    }
    return null;
  }, [focusTarget, pairings]);

  function getPairingReason(p: StrategyPairing): { text: string; tone: 'goal' | 'succes' | 'warn' | 'muted' } {
    const genInfo =
      p.targetGen > p.maxParentGen
        ? ` (G${p.maxParentGen} → G${p.targetGen})`
        : ` (G${p.targetGen})`;
    const usefulNames =
      p.usefulOutcomes && p.usefulOutcomes.length > 1
        ? p.usefulOutcomes.map((o) => `${o.name} (${o.probability.toFixed(0)}%)`).join(' · ')
        : p.targetName;

    if (p.priorityGroup === 'goal') {
      return p.stepType === 'direct'
        ? { text: `Objectif direct : ${p.targetName}${genInfo}`, tone: 'goal' }
        : { text: `Étape intermédiaire : ${p.targetName}${genInfo}`, tone: 'goal' };
    }
    if (p.utilityReason === 'new_succes') {
      return { text: `Nouveau succès : ${usefulNames}${genInfo}`, tone: 'succes' };
    }
    if (p.utilityReason === 'intermediate') {
      return { text: `Parent manquant : ${usefulNames}${genInfo}`, tone: 'succes' };
    }
    if (p.utilityReason === 'fallback_parent') {
      return { text: `Renfort de parent déjà obtenu : ${usefulNames}${genInfo}`, tone: 'warn' };
    }
    if (p.utilityReason === 'dead_end_sale') {
      const mSale = isDeadEndForSale(p.male.defId, utility.deadEndDefIds, mountSalePrices);
      const fSale = isDeadEndForSale(p.female.defId, utility.deadEndDefIds, mountSalePrices);
      return mSale && fSale
        ? { text: 'Reproduction vente : 2 culs-de-sac → stériles à vendre', tone: 'warn' }
        : { text: 'Reproduction vente : cul-de-sac → stérile à vendre', tone: 'warn' };
    }
    if (p.utilityReason === 'dead_end') {
      return { text: `Déjà obtenu / cul-de-sac : ${p.targetName}${genInfo}`, tone: 'muted' };
    }
    return { text: `Utile vers : ${usefulNames}${genInfo}`, tone: 'muted' };
  }

  function getRowChoice(p: StrategyPairing) {
    const key = `${p.male.id}:${p.female.id}`;
    const defaultDefId =
      focusTarget && p.simulation.outcomes.some((o) => o.defId === focusTarget.defId)
        ? focusTarget.defId
        : (p.simulation.outcomes[0]?.defId ?? p.targetDefId);
    return (
      choices[key] ?? {
        defId: defaultDefId,
        sex: 'M' as Sex,
      }
    );
  }

  function updateChoice(p: StrategyPairing, patch: Partial<{ defId: string; sex: Sex }>) {
    const key = `${p.male.id}:${p.female.id}`;
    const cur = getRowChoice(p);
    setChoices((prev) => ({ ...prev, [key]: { ...cur, ...patch } }));
  }

  function handleValidateRow(p: StrategyPairing, slotIndex: number) {
    const ch = getRowChoice(p);
    const res = onRecordBreeding(species, p.male, p.female, ch.defId, ch.sex);
    if (res) {
      const key = `${p.male.id}:${p.female.id}`;
      setLastValidatedKey(key);
      setValidatedPairs((prev) => [
        ...prev,
        {
          key,
          eventId: res.event.id,
          priorityGroup: p.priorityGroup,
          slotIndex,
          male: p.male,
          female: p.female,
          outcomes: p.simulation.outcomes,
          babies: [
            {
              code: formatMountRef(res.baby),
              tagNumber: res.baby.tagNumber,
              defId: ch.defId,
              sex: ch.sex,
            },
          ],
          extraOpen: false,
          extraDefId: ch.defId,
          extraSex: ch.sex,
        },
      ]);
    }
  }

  function updateValidated(
    key: string,
    patch: Partial<{ extraOpen: boolean; extraDefId: string; extraSex: Sex }>
  ) {
    setValidatedPairs((prev) => prev.map((v) => (v.key === key ? { ...v, ...patch } : v)));
  }

  const nextTagNumbers = useMemo(
    () => getNextTagNumbers(mounts, species, 3),
    [mounts, species]
  );

  function handleAddExtraBabyRow(key: string) {
    const v = validatedPairs.find((item) => item.key === key);
    if (!v) return;
    const baby = onAddExtraBaby(v.eventId, v.extraDefId, v.extraSex);
    const def = byDefId.get(v.extraDefId);
    const fallbackCode = def ? `${def.genCode}${def.num}${v.extraSex === 'M' ? '1' : '2'}` : v.extraDefId;
    const displayRef = baby ? formatMountRef(baby) : fallbackCode;
    setLastValidatedKey(key);
    setValidatedPairs((prev) =>
      prev.map((item) =>
        item.key === key
          ? {
              ...item,
              extraOpen: false,
              babies: [
                ...item.babies,
                {
                  code: displayRef,
                  tagNumber: baby?.tagNumber,
                  defId: v.extraDefId,
                  sex: v.extraSex,
                },
              ],
            }
          : item
      )
    );
  }

  /**
   * Pastilles de résultats : 5 visibles par défaut + flèche pour tout déplier
   * avec barre de défilement horizontale + case "Autre" à la fin.
   */
  function renderOutcomeSelector(
    selectorKey: string,
    outcomes: StrategyPairing['simulation']['outcomes'],
    selectedDefId: string,
    onSelect: (defId: string) => void
  ) {
    const isAllMode = Boolean(showAllFor[selectorKey]);
    const isExpanded = Boolean(expandedOutcomesFor[selectorKey]);
    const hasMore = outcomes.length > INITIAL_VISIBLE_OUTCOMES;
    const visibleOutcomes = isExpanded ? outcomes : outcomes.slice(0, INITIAL_VISIBLE_OUTCOMES);
    const remainingCount = Math.max(0, outcomes.length - INITIAL_VISIBLE_OUTCOMES);

    if (isAllMode) {
      return (
        <div className="flex flex-wrap items-center gap-1.5">
          <select
            value={selectedDefId}
            onChange={(e) => onSelect(e.target.value)}
            className="app-input rounded-lg px-2.5 py-1.5 text-xs"
          >
            {sortedCatalog.map((d) => (
              <option key={d.id} value={d.id}>
                G{d.gen} · {d.name}
              </option>
            ))}
          </select>
          <label
            className="ml-1 inline-flex cursor-pointer items-center gap-1 text-[10px] opacity-75 transition hover:opacity-100"
            style={{ color: 'var(--text-faint)' }}
            title="Afficher toutes les variétés (si les GP ne sont pas renseignés)"
          >
            <input
              type="checkbox"
              checked={isAllMode}
              onChange={(e) =>
                setShowAllFor((prev) => ({ ...prev, [selectorKey]: e.target.checked }))
              }
              className="h-3 w-3 cursor-pointer rounded"
            />
            <span>Autre</span>
          </label>
        </div>
      );
    }

    if (viewMode !== 'visual') {
      return (
        <div className="flex flex-wrap items-center gap-1.5">
          <select
            value={selectedDefId}
            onChange={(e) => onSelect(e.target.value)}
            className="app-input rounded-lg px-2.5 py-1.5 text-xs"
          >
            {outcomes.map((o) => (
              <option key={o.defId} value={o.defId}>
                {o.isTarget ? '★ ' : ''}G{o.gen} · {o.name} ({o.probability.toFixed(1)}%)
              </option>
            ))}
          </select>
          <label
            className="ml-1 inline-flex cursor-pointer items-center gap-1 text-[10px] opacity-75 transition hover:opacity-100"
            style={{ color: 'var(--text-faint)' }}
            title="Afficher toutes les variétés (si les GP ne sont pas renseignés)"
          >
            <input
              type="checkbox"
              checked={isAllMode}
              onChange={(e) =>
                setShowAllFor((prev) => ({ ...prev, [selectorKey]: e.target.checked }))
              }
              className="h-3 w-3 cursor-pointer rounded"
            />
            <span>Autre</span>
          </label>
        </div>
      );
    }

    return (
      <div
        className={`flex min-w-0 max-w-full items-center gap-1.5 ${
          isExpanded ? 'flex-nowrap overflow-x-auto pt-1 pb-3.5' : 'flex-wrap'
        }`}
      >
        {isExpanded && hasMore && (
          <button
            type="button"
            onClick={() =>
              setExpandedOutcomesFor((prev) => ({ ...prev, [selectorKey]: false }))
            }
            className="app-chip inline-flex shrink-0 cursor-pointer items-center gap-0.5 rounded-full px-2 py-1 text-[10px] font-semibold"
            title="Replier la liste"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
        )}

        {visibleOutcomes.map((o) => {
          const active = selectedDefId === o.defId;
          return (
            <button
              key={o.defId}
              type="button"
              onClick={() => onSelect(o.defId)}
              className={`app-chip inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full py-0.5 pr-2.5 pl-1 text-xs ${
                active ? 'app-chip-active' : ''
              }`}
              title={`G${o.gen} · ${o.name} (${o.probability.toFixed(1).replace('.', ',')} %)`}
            >
              <MountAvatar species={species} name={o.name} size="xs" />
              <span className="max-w-[130px] truncate">{o.name}</span>
              <span className="font-mono text-[10px] opacity-75">
                {o.probability.toFixed(0)}%
              </span>
            </button>
          );
        })}

        {!isExpanded && hasMore && (
          <button
            type="button"
            onClick={() =>
              setExpandedOutcomesFor((prev) => ({ ...prev, [selectorKey]: true }))
            }
            className="app-chip inline-flex shrink-0 cursor-pointer items-center gap-0.5 rounded-full px-2.5 py-1 text-[11px] font-semibold"
            title={`Afficher les ${outcomes.length} possibilités`}
          >
            <span>+{remainingCount}</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        )}

        <label
          className="ml-1 inline-flex shrink-0 cursor-pointer items-center gap-1 text-[10px] opacity-75 transition hover:opacity-100"
          style={{ color: 'var(--text-faint)' }}
          title="Afficher toutes les variétés (si les GP ne sont pas renseignés)"
        >
          <input
            type="checkbox"
            checked={isAllMode}
            onChange={(e) =>
              setShowAllFor((prev) => ({ ...prev, [selectorKey]: e.target.checked }))
            }
            className="h-3 w-3 cursor-pointer rounded"
          />
          <span>Autre</span>
        </label>
      </div>
    );
  }

  function renderValidatedCard(v: ValidatedPairEntry) {
    const mDef = byDefId.get(v.male.defId);
    const fDef = byDefId.get(v.female.defId);
    const isLatest = v.key === lastValidatedKey;

    const cardStyle: React.CSSProperties = isLatest
      ? {
          background: 'rgba(16, 185, 129, 0.12)',
          borderColor: 'rgba(16, 185, 129, 0.45)',
        }
      : {
          background: 'var(--surface-2)',
          borderColor: 'var(--border)',
        };

    const accentColor = isLatest ? '#059669' : 'var(--text-muted)';
    const badgeBg = isLatest ? 'rgba(16, 185, 129, 0.2)' : 'rgba(148, 163, 184, 0.18)';
    const badgeFg = isLatest ? '#047857' : 'var(--text-muted)';

    return (
      <div
        key={`validated-${v.key}`}
        className="app-card flex min-h-[112px] flex-col justify-between gap-3 rounded-2xl p-4"
        style={cardStyle}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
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
            <CheckCircle2 className="h-5 w-5 shrink-0" style={{ color: accentColor }} />

            {/* Parents */}
            <div className="flex items-center gap-1.5">
              <MountAvatar species={species} name={mDef?.name ?? v.male.defId} size="xs" />
              <span className="text-xs font-semibold">{mDef?.name ?? v.male.defId}</span>
              <span className="font-mono text-[11px] opacity-70">{formatMountRef(v.male)}</span>
            </div>
            <span className="font-bold opacity-40">×</span>
            <div className="flex items-center gap-1.5">
              <MountAvatar species={species} name={fDef?.name ?? v.female.defId} size="xs" />
              <span className="text-xs font-semibold">{fDef?.name ?? v.female.defId}</span>
              <span className="font-mono text-[11px] opacity-70">{formatMountRef(v.female)}</span>
            </div>

            <ArrowRight className="h-4 w-4 opacity-50" />

            {/* Babies with prominent new tag numbers */}
            <div className="flex flex-wrap items-center gap-2">
              {v.babies.map((b, i) => {
                const bDef = byDefId.get(b.defId);
                return (
                  <div
                    key={`${b.code}-${i}`}
                    className="inline-flex items-center gap-1.5 rounded-xl border px-2 py-1"
                    style={{
                      backgroundColor: isLatest ? 'rgba(255,255,255,0.65)' : 'var(--surface)',
                      borderColor: isLatest ? 'rgba(16, 185, 129, 0.35)' : 'var(--border)',
                    }}
                  >
                    <MountAvatar species={species} name={bDef?.name ?? b.defId} size="xs" />
                    <span className="text-xs font-bold">{bDef?.name ?? b.defId}</span>
                    <SexBadge sex={b.sex} compact />
                    <span
                      className="rounded-md px-2 py-0.5 font-mono text-xs font-extrabold shadow-xs"
                      style={{
                        backgroundColor: isLatest ? '#059669' : 'var(--text-muted)',
                        color: '#ffffff',
                      }}
                    >
                      {b.tagNumber ? `#${b.tagNumber}` : b.code}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isLatest && onUndoEvent && !readOnly && (
              <button
                type="button"
                onClick={() => handleUndoValidated(v)}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition hover:opacity-85"
                style={{
                  borderColor: 'rgba(239, 68, 68, 0.4)',
                  backgroundColor: 'rgba(239, 68, 68, 0.1)',
                  color: '#dc2626',
                }}
                title="Annuler immédiatement cet accouplement et restaurer les parents"
              >
                <Undo2 className="h-3.5 w-3.5" />
                Annuler
              </button>
            )}
            <span
              className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
              style={{ background: badgeBg, color: badgeFg }}
            >
              {isLatest ? 'Dernier accouplement validé' : 'Validé'}
            </span>
          </div>
        </div>

        <div
          className="flex flex-wrap items-center justify-between gap-2.5 border-t pt-3"
          style={{
            borderColor: isLatest ? 'rgba(16, 185, 129, 0.28)' : 'var(--border)',
          }}
        >
          {!v.extraOpen ? (
            <>
              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {v.babies.length} bébé{v.babies.length > 1 ? 's' : ''} ajouté{v.babies.length > 1 ? 's' : ''} au stock (parents passés en Stérile).
              </span>
              <button
                type="button"
                onClick={() => updateValidated(v.key, { extraOpen: true })}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold text-white transition hover:opacity-90"
                style={{ backgroundColor: isLatest ? '#059669' : '#64748b' }}
              >
                <Plus className="h-3.5 w-3.5" />
                {v.babies.length >= 2 ? 'Ajouter un autre bébé' : 'Créer un 2nd bébé'}
              </button>
            </>
          ) : (
            <>
              <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
                <span className="mr-1 shrink-0 text-[11px] font-medium" style={{ color: accentColor }}>
                  {v.babies.length + 1}ᵉ bébé :
                </span>
                {renderOutcomeSelector(
                  `extra:${v.key}`,
                  v.outcomes,
                  v.extraDefId,
                  (defId) => updateValidated(v.key, { extraDefId: defId })
                )}
              </div>

              <div className="ml-auto flex items-center gap-2">
                <div className="app-soft flex overflow-hidden rounded-lg p-0.5">
                  <button
                    type="button"
                    onClick={() => updateValidated(v.key, { extraSex: 'M' })}
                    className={`cursor-pointer rounded px-2 py-1 text-[11px] font-bold transition ${
                      v.extraSex === 'M'
                        ? 'bg-sky-500/25 text-sky-600 dark:text-sky-300'
                        : 'opacity-60 hover:opacity-100'
                    }`}
                  >
                    M
                  </button>
                  <button
                    type="button"
                    onClick={() => updateValidated(v.key, { extraSex: 'F' })}
                    className={`cursor-pointer rounded px-2 py-1 text-[11px] font-bold transition ${
                      v.extraSex === 'F'
                        ? 'bg-pink-500/25 text-pink-600 dark:text-pink-300'
                        : 'opacity-60 hover:opacity-100'
                    }`}
                  >
                    F
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => handleAddExtraBabyRow(v.key)}
                  className="cursor-pointer rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-500"
                >
                  Valider
                </button>
                <button
                  type="button"
                  onClick={() => updateValidated(v.key, { extraOpen: false })}
                  className="cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-medium opacity-75 hover:opacity-100"
                  style={{ backgroundColor: 'var(--surface-2)', color: 'var(--text-muted)' }}
                >
                  Annuler
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  function renderGroup(
    title: string,
    icon: React.ReactNode,
    list: StrategyPairing[],
    groupKey: StrategyPairing['priorityGroup']
  ) {
    const groupValidated = validatedPairs.filter((v) => v.priorityGroup === groupKey);
    if (list.length === 0 && groupValidated.length === 0) return null;

    // Assign and freeze slot numbers per pair key so order and numbers never shift on validation
    const items: Array<
      | { kind: 'validated'; entry: ValidatedPairEntry; order: number; key: string }
      | { kind: 'active'; pairing: StrategyPairing; order: number; key: string }
    > = [
      ...list.map((p) => {
        const key = `${p.male.id}:${p.female.id}`;
        const order = getOrAssignSlotNumber(groupKey, key);
        return { kind: 'active' as const, pairing: p, order, key };
      }),
      ...groupValidated.map((v) => ({
        kind: 'validated' as const,
        entry: v,
        order: v.slotIndex,
        key: `validated-${v.key}`,
      })),
    ].sort((a, b) => a.order - b.order);

    return (
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          {icon}
          <h2 className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--sp-text)' }}>
            {title} ({list.length})
          </h2>
        </div>

        <div className="space-y-3">
          {items.map((item) =>
            item.kind === 'validated'
              ? renderValidatedCard(item.entry)
              : renderPairingCard(item.pairing, item.order - 1, false, item.order)
          )}
        </div>
      </section>
    );
  }

  function renderPairingCard(
    p: StrategyPairing,
    idx: number,
    highlight = false,
    slotIndex = idx
  ) {
    const mDef = byDefId.get(p.male.defId);
    const fDef = byDefId.get(p.female.defId);
    const tDef = byDefId.get(p.targetDefId);
    const ch = getRowChoice(p);
    const rowKey = `${p.male.id}:${p.female.id}`;
    const reason = getPairingReason(p);
    const reasonStyle: React.CSSProperties =
      reason.tone === 'goal'
        ? { backgroundColor: 'var(--sp-soft)', color: 'var(--sp-text)', borderColor: 'var(--sp-border)' }
        : reason.tone === 'succes'
          ? { backgroundColor: 'var(--state-feconde-bg)', color: 'var(--state-feconde-fg)', borderColor: 'var(--state-feconde-bd)' }
          : reason.tone === 'warn'
            ? { backgroundColor: 'var(--state-fertile-bg)', color: 'var(--state-fertile-fg)', borderColor: 'var(--state-fertile-bd)' }
            : { backgroundColor: 'var(--surface-2)', color: 'var(--text-muted)', borderColor: 'var(--border)' };

    const usefulList =
      p.usefulOutcomes && p.usefulOutcomes.length > 0
        ? p.usefulOutcomes
        : tDef
          ? [{ defId: tDef.id, name: tDef.name, gen: p.targetGen, probability: p.targetProbability }]
          : [];
    const usefulTooltip = usefulList
      .map((u) => `G${u.gen} · ${u.name} : ${u.probability.toFixed(1).replace('.', ',')} %`)
      .join('\n');

    return (
      <div
        key={`${highlight ? 'focus-' : ''}${p.male.id}-${p.female.id}`}
        className="app-card space-y-3 rounded-2xl p-4"
        style={highlight ? { borderColor: 'var(--sp)', boxShadow: '0 0 0 1px var(--sp-border)' } : undefined}
      >
        {/* Pair header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 text-sm">
            <span
              className="app-soft flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold"
              style={{ color: 'var(--text-muted)' }}
            >
              {idx + 1}
            </span>

            <div className="flex items-center gap-2">
              <MountAvatar species={species} name={mDef?.name ?? p.male.defId} size="sm" />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold">{mDef?.name}</span>
                  <SexBadge sex="M" compact />
                  {!p.isVirtual && poolMode !== 'feconde' && <StatePill state={p.male.state} />}
                </div>
                <div className="flex items-center gap-1.5">
                  {p.isVirtual ? (
                    <span
                      className="rounded px-1.5 py-0.5 text-[10px] font-semibold"
                      style={{ backgroundColor: 'var(--surface-2)', color: 'var(--text-muted)' }}
                    >
                      Catalogue
                    </span>
                  ) : (
                    <MountTagBadge mount={p.male} size="xs" />
                  )}
                </div>
                <GpLabel
                  gp1={p.simulation.resolvedTree.gp1[0]}
                  gp2={p.simulation.resolvedTree.gp1[1]}
                  isFallback={p.simulation.resolvedTree.p1UsedRecipeFallback}
                  className="max-w-[200px]"
                />
              </div>
            </div>

            <span className="font-bold opacity-45">×</span>

            <div className="flex items-center gap-2">
              <MountAvatar species={species} name={fDef?.name ?? p.female.defId} size="sm" />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold">{fDef?.name}</span>
                  <SexBadge sex="F" compact />
                  {!p.isVirtual && poolMode !== 'feconde' && <StatePill state={p.female.state} />}
                </div>
                <div className="flex items-center gap-1.5">
                  {p.isVirtual ? (
                    <span
                      className="rounded px-1.5 py-0.5 text-[10px] font-semibold"
                      style={{ backgroundColor: 'var(--surface-2)', color: 'var(--text-muted)' }}
                    >
                      Catalogue
                    </span>
                  ) : (
                    <MountTagBadge mount={p.female} size="xs" />
                  )}
                </div>
                <GpLabel
                  gp1={p.simulation.resolvedTree.gp2[0]}
                  gp2={p.simulation.resolvedTree.gp2[1]}
                  isFallback={p.simulation.resolvedTree.p2UsedRecipeFallback}
                  className="max-w-[200px]"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-1.5" title={usefulTooltip}>
              <div className="flex -space-x-1.5">
                {usefulList.slice(0, 4).map((u) => (
                  <div key={u.defId} className="rounded-full ring-2 ring-[var(--surface)]">
                    <MountAvatar species={species} name={u.name} size="sm" />
                  </div>
                ))}
                {usefulList.length > 4 && (
                  <span
                    className="flex h-7 w-7 items-center justify-center rounded-full text-[10px] font-bold ring-2 ring-[var(--surface)]"
                    style={{ backgroundColor: 'var(--surface-2)', color: 'var(--text-muted)' }}
                  >
                    +{usefulList.length - 4}
                  </span>
                )}
              </div>
              <GenBadge gen={p.targetGen} />
              <span className="font-mono text-sm font-bold tabular-nums" style={{ color: 'var(--sp-text)' }}>
                {p.targetProbability.toFixed(1).replace('.', ',')} %
              </span>
            </div>
            {!p.isVirtual && (
              <button
                type="button"
                onClick={() => onOpenInSimulator(p.male.id, p.female.id)}
                className="app-chip inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-medium"
              >
                Simulateur
                <ArrowRight className="h-3 w-3" />
              </button>
            )}
            {p.isVirtual && (
              <span
                className="rounded-full px-2.5 py-1 text-[10px] font-semibold"
                style={{ backgroundColor: 'var(--sp-soft)', color: 'var(--sp-text)' }}
              >
                Théorique
              </span>
            )}
          </div>
        </div>

        {/* Always-visible reason banner */}
        <div
          className="inline-flex w-full items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold"
          style={reasonStyle}
        >
          <Info className="h-3.5 w-3.5 shrink-0" />
          <span className="min-w-0 break-words">{reason.text}</span>
        </div>

        {/* Reservation warning (only visible when includeReserved is active) */}
        {p.reservedBy && (
          <div
            className="inline-flex w-full items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold"
            style={{
              backgroundColor: 'rgba(245, 158, 11, 0.12)',
              borderColor: 'rgba(245, 158, 11, 0.35)',
              color: '#d97706',
            }}
          >
            <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
            <span className="min-w-0 break-words">
              Monture réservée : meilleure utilisation potentielle avec{' '}
              <strong>
                {p.reservedBy.partnerName} ({formatMountRef(p.reservedBy.partner)})
              </strong>{' '}
              → {p.reservedBy.targetName} (G{p.reservedBy.targetGen}, {p.reservedBy.probability.toFixed(0)} % · {p.reservedBy.reason}).
            </span>
          </div>
        )}

        {/* Probability bar */}
        <div
          className="h-1.5 overflow-hidden rounded-full"
          style={{ backgroundColor: 'var(--surface-2)' }}
        >
          <div
            className="h-full rounded-full"
            style={{
              width: `${Math.min(100, Math.max(4, p.targetProbability))}%`,
              backgroundColor: 'var(--sp)',
            }}
          />
        </div>

        {/* Inline baby selection + Validate */}
        <div
          className="flex flex-wrap items-center justify-between gap-2.5 border-t pt-3"
          style={{ borderColor: 'var(--border)' }}
        >
          <div className="min-w-0 flex-1">
            {renderOutcomeSelector(
              rowKey,
              p.simulation.outcomes,
              ch.defId,
              (defId) => updateChoice(p, { defId })
            )}
          </div>

          <div className="ml-auto flex shrink-0 items-center gap-2">
            <div
              className="inline-flex overflow-hidden rounded-lg border"
              style={{ borderColor: 'var(--border)' }}
            >
              {(['M', 'F'] as Sex[]).map((sx) => (
                <button
                  key={sx}
                  type="button"
                  onClick={() => updateChoice(p, { sex: sx })}
                  className="cursor-pointer px-2.5 py-1 text-xs font-semibold transition"
                  style={
                    ch.sex === sx
                      ? sx === 'M'
                        ? { backgroundColor: 'var(--sex-m-bg)', color: 'var(--sex-m-fg)' }
                        : { backgroundColor: 'var(--sex-f-bg)', color: 'var(--sex-f-fg)' }
                      : { color: 'var(--text-faint)' }
                  }
                >
                  {sx === 'M' ? 'M' : 'F'}
                </button>
              ))}
            </div>

            {p.isVirtual ? (
              <span
                className="rounded-lg px-3 py-1.5 text-xs font-medium"
                style={{ backgroundColor: 'var(--surface-2)', color: 'var(--text-muted)' }}
              >
                Bac à sable
              </span>
            ) : p.male.state === 'sterile' || p.female.state === 'sterile' ? (
              <button
                type="button"
                disabled
                title="Au moins une monture est stérile : il faut la cloner avant de pouvoir valider cet accouplement."
                className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold opacity-55"
                style={{ backgroundColor: 'var(--surface-2)', color: 'var(--text-muted)' }}
              >
                <HeartHandshake className="h-3.5 w-3.5" />
                À cloner
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleValidateRow(p, slotIndex)}
                className="app-btn-primary inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs"
              >
                <HeartHandshake className="h-3.5 w-3.5" />
                Valider
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight">Stratégie optimale</h1>
            {typeof breederLevel === 'number' && (
              <div
                className="app-card inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1 text-xs"
                title="Niveau du métier Éleveur (synchronisé avec Enclos et Commun)"
              >
                <span className="font-semibold" style={{ color: 'var(--text-muted)' }}>
                  Éleveur Niv.
                </span>
                {readOnly || !onSetBreederLevel ? (
                  <span className="font-mono text-sm font-bold" style={{ color: 'var(--sp-text)' }}>
                    {breederLevel}
                  </span>
                ) : (
                  <input
                    type="number"
                    min={0}
                    max={200}
                    value={breederLevel}
                    onChange={(e) => onSetBreederLevel(Number(e.target.value))}
                    className="app-input w-14 rounded-md px-1.5 py-0.5 text-center font-mono text-sm font-bold"
                    style={{ color: 'var(--sp-text)' }}
                  />
                )}
              </div>
            )}
          </div>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            Calcul automatique sans doublons : <strong>1)</strong> objectifs actifs · <strong>2)</strong> montée de génération (% positif total) · validation directe sur place.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div
            className="app-card inline-flex flex-wrap items-center gap-1 rounded-xl p-1"
            role="group"
            aria-label="Source des montures"
          >
            {(
              [
                { id: 'feconde', label: 'Fécondes' },
                { id: 'feconde_fertile', label: 'Fécondes + Fertiles' },
                { id: 'inventory', label: 'Inventaire' },
                { id: 'sandbox', label: 'Bac à sable' },
              ] as const
            ).map((opt) => {
              const active = poolMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPoolMode(opt.id)}
                  className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                    active ? 'app-btn-primary' : 'hover:opacity-85'
                  }`}
                  style={!active ? { color: 'var(--text-muted)' } : undefined}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
          <div className="app-card flex flex-wrap items-center gap-1 rounded-xl px-2 py-1">
            <Switch
              checked={flexibleMode}
              onChange={setFlexibleMode}
              label="Mode souple"
            />
            <Switch
              checked={includeFallbackParents}
              onChange={setIncludeFallbackParents}
              label="Parents déjà obtenus"
            />
            <Switch
              checked={includeReserved}
              onChange={setIncludeReserved}
              label="Montures réservées"
            />
          </div>
        </div>
      </div>

      {focusTarget && (
        <section className="space-y-3">
          <div
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs"
            style={{
              backgroundColor: 'var(--sp-soft)',
              borderColor: 'var(--sp-border)',
              color: 'var(--sp-text)',
            }}
          >
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 shrink-0" />
              <span>
                {focusTarget.isIntermediate ? 'Maillon ciblé' : 'Objectif ciblé'} :{' '}
                <strong>{focusedDef?.name ?? focusTarget.defId}</strong>
              </span>
            </div>
            {onClearFocus && (
              <button
                type="button"
                onClick={onClearFocus}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 font-semibold transition hover:opacity-80"
                style={{ backgroundColor: 'var(--surface)', color: 'var(--text)' }}
              >
                <X className="h-3.5 w-3.5" />
                Tout afficher
              </button>
            )}
          </div>

          {focusedPairing ? (
            <div className="space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--sp-text)' }}>
                Meilleur accouplement prêt à valider
              </div>
              {(() => {
                const fKey = `${focusedPairing.male.id}:${focusedPairing.female.id}`;
                const fOrder = getOrAssignSlotNumber(focusedPairing.priorityGroup, fKey);
                return renderPairingCard(focusedPairing, fOrder - 1, true, fOrder);
              })()}
            </div>
          ) : (
            <div className="app-soft flex flex-wrap items-center justify-between gap-3 rounded-2xl border-dashed p-5 text-xs">
              <div style={{ color: 'var(--text-muted)' }}>
                {poolMode === 'sandbox'
                  ? `Aucune combinaison théorique directe trouvée dans le catalogue pour produire ${focusedDef?.name ?? 'cette variété'}.`
                  : poolMode === 'inventory'
                    ? `Aucun couple compatible trouvé dans tout l'inventaire pour produire ${focusedDef?.name ?? 'cette variété'}.`
                    : poolMode === 'feconde_fertile'
                      ? `Aucun couple compatible trouvé dans le stock actuel (fécondes et fertiles) pour produire ${focusedDef?.name ?? 'cette variété'}.`
                      : `Aucun couple prêt avec des montures fécondes pour produire ${focusedDef?.name ?? 'cette variété'}.`}
              </div>
              {poolMode === 'feconde' && (
                <button
                  type="button"
                  onClick={() => setPoolMode('feconde_fertile')}
                  className="app-btn-primary cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold"
                >
                  Inclure les fertiles
                </button>
              )}
            </div>
          )}
        </section>
      )}

      {pairings.length === 0 && validatedPairs.length === 0 ? (
        <div className="app-soft rounded-2xl border-dashed p-10 text-center">
          <Compass className="mx-auto mb-2 h-8 w-8 opacity-40" />
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            Aucun accouplement pertinent trouvé avec le stock disponible. Vérifie les sexes/états ou active « Mode souple » / « Montures réservées ».
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {renderGroup(
            'Priorité 1 · Objectifs fixés',
            <Sparkles className="h-4 w-4" style={{ color: 'var(--sp)' }} />,
            goalPairs,
            'goal'
          )}
          {renderGroup(
            'Priorité 2 · Montée de génération',
            <TrendingUp className="h-4 w-4" style={{ color: 'var(--sp)' }} />,
            genUpPairs,
            'gen_up'
          )}
          {renderGroup(
            'Priorité 3 · Reproduction vente (culs-de-sac fécondes)',
            <Coins className="h-4 w-4" style={{ color: '#f59e0b' }} />,
            saleBreedPairs,
            'sale_breed'
          )}
          {renderGroup(
            'Autres couples possibles (même génération)',
            <Compass className="h-4 w-4" style={{ color: 'var(--text-faint)' }} />,
            otherPairs,
            'other'
          )}
        </div>
      )}

      <NextTagNumbersBanner numbers={nextTagNumbers} />
    </div>
  );
}

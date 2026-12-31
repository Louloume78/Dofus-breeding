import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Coins,
  FlaskConical,
  Plus,
  Search,
  Target,
  Trash2,
  X,
} from 'lucide-react';
import type { FuelMarketPrice } from '../core/carburants';
import {
  computeExtractionValue,
  computeXpCycleEstimate,
  EXTRACTION_RESOURCE_BY_SPECIES,
  EXTRACTION_RESOURCES,
  formatCycleDuration,
} from '../core/extraction';
import { FUEL_DEFINITIONS } from '../data/shared';
import type {
  Goal,
  MountDefinition,
  MountInstance,
  MountSalePrice,
  MountSellability,
  SalePipelineItem,
  SaleStatus,
  Species,
} from '../core/types';
import { computeRecipeUtility, sellabilityRank } from '../core/optimizer';
import { formatMountTag, normalizeText } from '../core/codes';
import { GenBadge, MountTagBadge, SexBadge, StatePill } from '../components/MountBadge';
import { MountAvatar } from '../components/MountAvatar';

interface Props {
  species: Species;
  catalog: MountDefinition[];
  mounts: MountInstance[];
  goals: Goal[];
  unlockedDefIds: string[];
  salePipeline: SalePipelineItem[];
  mountSalePrices: Record<string, MountSalePrice>;
  resourcePrices?: Record<string, number>;
  fuelMarketPrices?: Record<string, FuelMarketPrice>;
  breederLevel?: number;
  readOnly: boolean;
  onSetResourcePrice?: (name: string, price: number) => void;
  onSetMountSalePrice: (defId: string, priceLvl200: number | null) => void;
  onSetMountSellability: (defId: string, sellability: MountSellability | null) => void;
  onAddToSalePipeline: (
    payload: Omit<SalePipelineItem, 'id' | 'createdAt' | 'updatedAt' | 'status'> & {
      status?: SaleStatus;
    }
  ) => void;
  onUpdateSaleItem: (
    id: string,
    patch: Partial<Pick<SalePipelineItem, 'status' | 'askPrice' | 'soldPrice' | 'xpBatchId'>>
  ) => void;
  onConfirmSaleItem: (id: string, soldPrice: number | undefined) => void;
  onRemoveSaleItem: (id: string) => void;
  onExtractMount?: (mountId: string) => void;
  onAddGoal: (
    species: Species,
    targetDefId: string,
    targetCount: number,
    priority: 'high' | 'normal',
    purpose?: 'elevage' | 'vente'
  ) => void;
}

type SubTab = 'pipeline' | 'candidates' | 'prices';

const STATUS_COLUMNS: Array<{ id: SaleStatus; label: string; next?: SaleStatus; prev?: SaleStatus }> = [
  { id: 'to_prepare', label: 'À préparer', next: 'to_xp' },
  { id: 'to_xp', label: 'À XP (→ 200)', prev: 'to_prepare', next: 'listed' },
  { id: 'listed', label: 'En vente', prev: 'to_xp' },
  { id: 'sold', label: 'Vendues' },
];

const SELLABILITY_OPTIONS: ReadonlyArray<{
  value: MountSellability;
  label: string;
  activeBg: string;
  activeFg: string;
}> = [
  {
    value: 'sellable',
    label: 'Vendable',
    activeBg: 'rgba(16, 185, 129, 0.18)',
    activeFg: '#10b981',
  },
  {
    value: 'slow',
    label: 'Difficile',
    activeBg: 'rgba(245, 158, 11, 0.18)',
    activeFg: '#f59e0b',
  },
  {
    value: 'unsellable',
    label: 'Invendable',
    activeBg: 'rgba(244, 63, 94, 0.18)',
    activeFg: '#f43f5e',
  },
];

function SellabilityBadge({ value }: { value?: MountSellability }) {
  if (!value) return null;
  const opt = SELLABILITY_OPTIONS.find((o) => o.value === value);
  if (!opt) return null;
  return (
    <span
      className="rounded px-1.5 py-0.5 text-[10px] font-semibold"
      style={{ backgroundColor: opt.activeBg, color: opt.activeFg }}
    >
      {opt.label}
    </span>
  );
}

function formatKamas(value: number | null | undefined): string {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return '—';
  return `${Math.round(value).toLocaleString('fr-FR')} ₭`;
}

function formatDateShort(iso?: string): string {
  if (!iso) return '—';
  try {
    const d = new Date(iso);
    return d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' });
  } catch {
    return '—';
  }
}

export function VentePage({
  species,
  catalog,
  mounts,
  goals,
  unlockedDefIds,
  salePipeline,
  mountSalePrices,
  resourcePrices = {},
  fuelMarketPrices = {},
  breederLevel = 1,
  readOnly,
  onSetResourcePrice,
  onSetMountSalePrice,
  onSetMountSellability,
  onAddToSalePipeline,
  onUpdateSaleItem,
  onConfirmSaleItem,
  onRemoveSaleItem,
  onExtractMount,
  onAddGoal,
}: Props) {
  const [subTab, setSubTab] = useState<SubTab>('pipeline');
  const [extraXpBatches, setExtraXpBatches] = useState<string[]>([]);
  const [draggingSaleId, setDraggingSaleId] = useState<string | null>(null);
  const [dragOverBatchKey, setDragOverBatchKey] = useState<string | null>(null);
  const [candFilter, setCandFilter] = useState<
    'saleable' | 'sterile' | 'confirmed_sellable' | 'unsellable' | 'all'
  >('saleable');
  const [priceSearch, setPriceSearch] = useState('');
  const [priceGen, setPriceGen] = useState<string>('all');
  const [priceOnlyDeadEnds, setPriceOnlyDeadEnds] = useState(false);
  const [priceSellFilter, setPriceSellFilter] = useState<
    'all' | MountSellability | 'unset'
  >('all');
  const [priceSort, setPriceSort] = useState<'price-desc' | 'gen-asc' | 'name'>('price-desc');
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({});
  const [askPriceDrafts, setAskPriceDrafts] = useState<Record<string, string>>({});
  const [goalDraft, setGoalDraft] = useState<{ defId: string; qty: number } | null>(null);
  const [confirmSoldItem, setConfirmSoldItem] = useState<{
    item: SalePipelineItem;
    priceInput: string;
  } | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const byDefId = useMemo(() => new Map(catalog.map((d) => [d.id, d])), [catalog]);
  const speciesGoals = useMemo(
    () => goals.filter((g) => g.species === species),
    [goals, species]
  );

  const utility = useMemo(
    () => computeRecipeUtility(catalog, speciesGoals, mounts, unlockedDefIds),
    [catalog, speciesGoals, mounts, unlockedDefIds]
  );

  const speciesPipeline = useMemo(
    () => salePipeline.filter((item) => item.species === species),
    [salePipeline, species]
  );

  const activeMountIdsInPipeline = useMemo(() => {
    const set = new Set<string>();
    for (const item of salePipeline) {
      if (item.mountId && item.status !== 'sold') set.add(item.mountId);
    }
    return set;
  }, [salePipeline]);

  const mountById = useMemo(() => new Map(mounts.map((m) => [m.id, m])), [mounts]);

  const xpCycle = useMemo(
    () =>
      computeXpCycleEstimate(
        FUEL_DEFINITIONS,
        fuelMarketPrices,
        resourcePrices,
        breederLevel
      ),
    [fuelMarketPrices, resourcePrices, breederLevel]
  );
  const extractResourceName = EXTRACTION_RESOURCE_BY_SPECIES[species];

  // KPIs
  const kpis = useMemo(() => {
    const toPrepare = speciesPipeline.filter((i) => i.status === 'to_prepare').length;
    const toXp = speciesPipeline.filter((i) => i.status === 'to_xp').length;
    const listed = speciesPipeline.filter((i) => i.status === 'listed').length;
    const soldRevenue = speciesPipeline
      .filter((i) => i.status === 'sold')
      .reduce((sum, i) => sum + (i.soldPrice ?? i.askPrice ?? 0), 0);
    return { toPrepare, toXp, listed, soldRevenue };
  }, [speciesPipeline]);

  // Vrais culs-de-sac du stock (définition statique : aucune recette enfant), hors pipeline actif.
  const allDeadEndCandidates = useMemo(() => {
    return mounts
      .filter((m) => !activeMountIdsInPipeline.has(m.id) && utility.deadEndDefIds.has(m.defId))
      .map((m) => {
        const def = byDefId.get(m.defId);
        const entry = mountSalePrices[m.defId];
        return {
          mount: m,
          def,
          isSterile: m.state === 'sterile',
          price: entry?.priceLvl200 ?? null,
          sellability: entry?.sellability,
        };
      });
  }, [mounts, activeMountIdsInPipeline, byDefId, utility.deadEndDefIds, mountSalePrices]);

  const saleableCandidatesCount = useMemo(
    () => allDeadEndCandidates.filter((c) => c.sellability !== 'unsellable').length,
    [allDeadEndCandidates]
  );

  const candidates = useMemo(() => {
    return allDeadEndCandidates
      .filter((c) => {
        if (candFilter === 'saleable') return c.sellability !== 'unsellable';
        if (candFilter === 'sterile') return c.isSterile && c.sellability !== 'unsellable';
        if (candFilter === 'confirmed_sellable') return c.sellability === 'sellable';
        if (candFilter === 'unsellable') return c.sellability === 'unsellable';
        return true;
      })
      .sort((a, b) => {
        if (a.isSterile !== b.isSterile) return a.isSterile ? -1 : 1;
        const ra = sellabilityRank(a.sellability);
        const rb = sellabilityRank(b.sellability);
        if (ra !== rb) return ra - rb;
        const pa = a.price ?? -1;
        const pb = b.price ?? -1;
        if (pb !== pa) return pb - pa;
        return (
          (a.mount.tagNumber ?? Number.MAX_SAFE_INTEGER) -
          (b.mount.tagNumber ?? Number.MAX_SAFE_INTEGER)
        );
      });
  }, [allDeadEndCandidates, candFilter]);

  const gens = useMemo(
    () => Array.from(new Set(catalog.map((d) => d.gen))).sort((a, b) => a - b),
    [catalog]
  );

  const filteredPricesCatalog = useMemo(() => {
    const q = normalizeText(priceSearch);
    const list = catalog.filter((d) => {
      if (priceGen !== 'all' && String(d.gen) !== priceGen) return false;
      if (priceOnlyDeadEnds && !utility.deadEndDefIds.has(d.id)) return false;
      if (priceSellFilter !== 'all') {
        const s = mountSalePrices[d.id]?.sellability;
        if (priceSellFilter === 'unset' ? s !== undefined : s !== priceSellFilter) return false;
      }
      if (q) {
        const hay = normalizeText(`${d.name} ${d.genCode}${d.num}`);
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    return [...list].sort((a, b) => {
      if (priceSort === 'price-desc') {
        const pa = mountSalePrices[a.id]?.priceLvl200 ?? -1;
        const pb = mountSalePrices[b.id]?.priceLvl200 ?? -1;
        if (pb !== pa) return pb - pa;
        return a.gen - b.gen || a.name.localeCompare(b.name, 'fr');
      }
      if (priceSort === 'gen-asc') {
        return a.gen - b.gen || a.name.localeCompare(b.name, 'fr');
      }
      return a.name.localeCompare(b.name, 'fr');
    });
  }, [
    catalog,
    priceSearch,
    priceGen,
    priceOnlyDeadEnds,
    priceSellFilter,
    utility,
    priceSort,
    mountSalePrices,
  ]);

  function notify(msg: string) {
    setFeedback(msg);
    window.setTimeout(() => setFeedback((cur) => (cur === msg ? null : cur)), 3200);
  }

  function commitPriceDraft(defId: string) {
    if (readOnly) return;
    const raw = priceDrafts[defId];
    if (raw === undefined) return;
    const cleaned = raw.replace(/\s+/g, '').replace(',', '.');
    const num = Number(cleaned);
    if (!cleaned) {
      onSetMountSalePrice(defId, null);
    } else if (Number.isFinite(num) && num > 0) {
      onSetMountSalePrice(defId, Math.round(num));
    }
    setPriceDrafts((prev) => {
      const next = { ...prev };
      delete next[defId];
      return next;
    });
  }

  function handleAddCandidateToPipeline(m: MountInstance) {
    const def = byDefId.get(m.defId);
    const estPrice = mountSalePrices[m.defId]?.priceLvl200 ?? undefined;
    onAddToSalePipeline({
      mountId: m.id,
      species,
      defId: m.defId,
      tagNumber: m.tagNumber,
      sex: m.sex,
      askPrice: estPrice,
      status: 'to_prepare',
    });
    notify(`#${formatMountTag(m)} (${def?.name ?? m.defId}) ajoutée au pipeline.`);
  }

  function handleCreateSaleGoal() {
    if (!goalDraft) return;
    const qty = Math.max(1, Math.min(50, Math.floor(goalDraft.qty || 1)));
    const def = byDefId.get(goalDraft.defId);
    onAddGoal(species, goalDraft.defId, qty, 'normal', 'vente');
    notify(`Objectif de vente créé : ${qty}× ${def?.name ?? goalDraft.defId}.`);
    setGoalDraft(null);
  }

  function commitAskPriceDraft(item: SalePipelineItem) {
    if (readOnly) return;
    const raw = askPriceDrafts[item.id];
    if (raw === undefined) return;
    const cleaned = raw.replace(/\s+/g, '').replace(',', '.');
    const num = Number(cleaned);
    onUpdateSaleItem(item.id, {
      askPrice: cleaned && Number.isFinite(num) && num > 0 ? Math.round(num) : undefined,
    });
    setAskPriceDrafts((prev) => {
      const next = { ...prev };
      delete next[item.id];
      return next;
    });
  }

  function handleConfirmSold() {
    if (!confirmSoldItem) return;
    const cleaned = confirmSoldItem.priceInput.replace(/\s+/g, '').replace(',', '.');
    const num = Number(cleaned);
    const finalPrice = Number.isFinite(num) && num > 0 ? Math.round(num) : undefined;
    onConfirmSaleItem(confirmSoldItem.item.id, finalPrice);
    if (finalPrice !== undefined) {
      onSetMountSalePrice(confirmSoldItem.item.defId, finalPrice);
    }
    const def = byDefId.get(confirmSoldItem.item.defId);
    notify(
      `Vente confirmée : ${def?.name ?? confirmSoldItem.item.defId} (${formatKamas(finalPrice ?? confirmSoldItem.item.askPrice)})${finalPrice !== undefined ? ' — prix HDV mis à jour' : ''}.`
    );
    setConfirmSoldItem(null);
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="app-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div className="flex items-center gap-3">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-xl"
            style={{ backgroundColor: 'var(--sp-soft)', color: 'var(--sp-text)' }}
          >
            <Coins className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold">Vente (Niv. 200)</h2>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Prix niv. 200 partagés (brut) · pipeline personnel · détection des culs-de-sac du stock.
            </p>
          </div>
        </div>
        {feedback && (
          <span
            className="rounded-lg px-3 py-1.5 text-xs font-semibold"
            style={{ backgroundColor: 'rgba(16, 185, 129, 0.16)', color: '#10b981' }}
          >
            {feedback}
          </span>
        )}
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div className="app-card rounded-xl p-3">
          <div className="text-[11px] font-medium" style={{ color: 'var(--text-faint)' }}>
            À préparer
          </div>
          <div className="mt-1 font-mono text-xl font-bold">{kpis.toPrepare}</div>
        </div>
        <div className="app-card rounded-xl p-3">
          <div className="text-[11px] font-medium" style={{ color: 'var(--text-faint)' }}>
            À XP (→ 200)
          </div>
          <div className="mt-1 font-mono text-xl font-bold">{kpis.toXp}</div>
        </div>
        <div className="app-card rounded-xl p-3">
          <div className="text-[11px] font-medium" style={{ color: 'var(--text-faint)' }}>
            En vente
          </div>
          <div className="mt-1 font-mono text-xl font-bold">{kpis.listed}</div>
        </div>
        <div className="app-card rounded-xl p-3">
          <div className="text-[11px] font-medium" style={{ color: 'var(--text-faint)' }}>
            Total vendu (brut)
          </div>
          <div className="mt-1 font-mono text-xl font-bold text-emerald-500">
            {kpis.soldRevenue > 0 ? formatKamas(kpis.soldRevenue) : '0 ₭'}
          </div>
        </div>
      </div>

      {/* Sub-tabs */}
      <div className="flex flex-wrap items-center gap-1.5">
        {(
          [
            ['pipeline', `Pipeline (${speciesPipeline.filter((i) => i.status !== 'sold').length})`],
            ['candidates', `Culs-de-sac du stock (${saleableCandidatesCount})`],
            ['prices', 'Prix HDV niv. 200'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setSubTab(id)}
            className={`app-chip cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold ${
              subTab === id ? 'app-chip-active' : ''
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* PIPELINE VIEW */}
      {subTab === 'pipeline' && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
          {STATUS_COLUMNS.map((col) => {
            const colItems = speciesPipeline.filter((i) => i.status === col.id);
            const sums: Record<MountSellability, number> = {
              sellable: 0,
              slow: 0,
              unsellable: 0,
            };
            for (const item of colItems) {
              const sellability = mountSalePrices[item.defId]?.sellability;
              if (!sellability) continue; // Exclure ceux sans vendabilité définie
              const rawPrice =
                col.id === 'sold'
                  ? (item.soldPrice ?? item.askPrice ?? mountSalePrices[item.defId]?.priceLvl200 ?? 0)
                  : (item.askPrice ?? mountSalePrices[item.defId]?.priceLvl200 ?? 0);
              if (Number.isFinite(rawPrice) && rawPrice > 0) {
                sums[sellability] += rawPrice;
              }
            }
            const totalSum = sums.sellable + sums.slow + sums.unsellable;
            return (
              <section key={col.id} className="app-card flex flex-col gap-2.5 rounded-2xl p-3">
                <div className="space-y-2 border-b pb-2" style={{ borderColor: 'var(--border)' }}>
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--sp-text)' }}>
                      {col.label}
                    </h3>
                    <span
                      className="rounded-full px-2 py-0.5 font-mono text-[10px] font-bold"
                      style={{ backgroundColor: 'var(--surface-2)', color: 'var(--text-muted)' }}
                    >
                      {colItems.length}
                    </span>
                  </div>
                  <div className="space-y-1 text-[10px]">
                    <div className="flex flex-wrap items-center gap-1">
                      {SELLABILITY_OPTIONS.map((opt) => (
                        <span
                          key={opt.value}
                          className="rounded px-1.5 py-0.5 font-mono font-semibold"
                          style={{ backgroundColor: opt.activeBg, color: opt.activeFg }}
                          title={`${opt.label} : ${formatKamas(sums[opt.value])}`}
                        >
                          {opt.label.slice(0, 4)}. {sums[opt.value] > 0 ? formatKamas(sums[opt.value]) : '0 ₭'}
                        </span>
                      ))}
                    </div>
                    <div className="flex items-center justify-between font-mono text-[11px] font-bold">
                      <span style={{ color: 'var(--text-faint)' }}>Total</span>
                      <span>{totalSum > 0 ? formatKamas(totalSum) : '0 ₭'}</span>
                    </div>
                  </div>
                </div>

                {colItems.length === 0 ? (
                  <p className="py-6 text-center text-xs" style={{ color: 'var(--text-faint)' }}>
                    Aucune monture
                  </p>
                ) : col.id === 'to_xp' ? (
                  (() => {
                    const batchSet = new Set<string>(extraXpBatches);
                    for (const it of colItems) {
                      if (it.xpBatchId) batchSet.add(it.xpBatchId);
                    }
                    const batchIds = Array.from(batchSet);
                    const unassigned = colItems.filter((it) => !it.xpBatchId);

                    const moveItemToBatch = (itemId: string, targetBatchId: string | undefined) => {
                      if (readOnly) return;
                      if (targetBatchId) {
                        const curCount = colItems.filter(
                          (it) => it.xpBatchId === targetBatchId && it.id !== itemId
                        ).length;
                        if (curCount >= 10) {
                          notify('Ce lot XP est déjà plein (10/10).');
                          return;
                        }
                      }
                      onUpdateSaleItem(itemId, { xpBatchId: targetBatchId });
                    };

                    const renderMiniCard = (item: SalePipelineItem) => {
                      const def = byDefId.get(item.defId);
                      const liveMount = item.mountId ? mountById.get(item.mountId) : undefined;
                      const estPrice =
                        item.askPrice ?? mountSalePrices[item.defId]?.priceLvl200 ?? null;
                      const sellability = mountSalePrices[item.defId]?.sellability;
                      const sellOpt = sellability
                        ? SELLABILITY_OPTIONS.find((o) => o.value === sellability)
                        : undefined;
                      return (
                        <div
                          key={item.id}
                          draggable={!readOnly}
                          onDragStart={(e) => {
                            setDraggingSaleId(item.id);
                            e.dataTransfer.setData('text/plain', item.id);
                            e.dataTransfer.effectAllowed = 'move';
                          }}
                          onDragEnd={() => {
                            setDraggingSaleId(null);
                            setDragOverBatchKey(null);
                          }}
                          className={`app-soft space-y-1.5 rounded-lg p-2 transition ${
                            !readOnly ? 'cursor-grab active:cursor-grabbing' : ''
                          } ${draggingSaleId === item.id ? 'opacity-50' : ''}`}
                        >
                          <div className="flex items-start justify-between gap-1.5">
                            <div className="flex min-w-0 items-center gap-1.5">
                              <MountAvatar species={species} name={def?.name ?? item.defId} size="xs" />
                              <div className="min-w-0">
                                <div className="truncate text-[11px] font-bold">
                                  {def?.name ?? item.defId}
                                </div>
                                <div className="flex flex-wrap items-center gap-1">
                                  {item.tagNumber ? (
                                    <span className="font-mono text-[10px] font-bold opacity-80">
                                      #{item.tagNumber}
                                    </span>
                                  ) : null}
                                  <SexBadge sex={item.sex} compact />
                                  {def && <GenBadge gen={def.gen} />}
                                  {liveMount && <StatePill state={liveMount.state} />}
                                </div>
                              </div>
                            </div>
                            {!readOnly && (
                              <button
                                type="button"
                                onClick={() => onRemoveSaleItem(item.id)}
                                title="Retirer du pipeline"
                                className="cursor-pointer rounded p-0.5 opacity-60 transition hover:bg-rose-500/15 hover:text-rose-400 hover:opacity-100"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            )}
                          </div>
                          <div className="flex items-center justify-between text-[10px]">
                            <span
                              className="font-mono font-bold"
                              style={sellOpt ? { color: sellOpt.activeFg } : undefined}
                            >
                              {formatKamas(estPrice)}
                            </span>
                            {!readOnly && (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() =>
                                    onUpdateSaleItem(item.id, { status: 'to_prepare', xpBatchId: undefined })
                                  }
                                  className="app-chip cursor-pointer rounded px-1.5 py-0.5 text-[10px]"
                                  title="Remettre en À préparer"
                                >
                                  <ArrowLeft className="h-2.5 w-2.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    onUpdateSaleItem(item.id, { status: 'listed', xpBatchId: undefined })
                                  }
                                  className="app-btn-primary cursor-pointer rounded px-1.5 py-0.5 text-[10px]"
                                  title="Passer en vente"
                                >
                                  <ArrowRight className="h-2.5 w-2.5" />
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    };

                    const renderDropBox = (
                      boxKey: string,
                      label: string,
                      itemsInBox: SalePipelineItem[],
                      batchId: string | undefined,
                      isBatchBox: boolean
                    ) => {
                      const isOver = dragOverBatchKey === boxKey;
                      const isFull = isBatchBox && itemsInBox.length >= 10;
                      return (
                        <div
                          key={boxKey}
                          onDragOver={(e) => {
                            if (readOnly) return;
                            e.preventDefault();
                            e.dataTransfer.dropEffect = 'move';
                            if (dragOverBatchKey !== boxKey) setDragOverBatchKey(boxKey);
                          }}
                          onDragLeave={() => {
                            if (dragOverBatchKey === boxKey) setDragOverBatchKey(null);
                          }}
                          onDrop={(e) => {
                            if (readOnly) return;
                            e.preventDefault();
                            const itemId = e.dataTransfer.getData('text/plain') || draggingSaleId;
                            setDragOverBatchKey(null);
                            setDraggingSaleId(null);
                            if (itemId) moveItemToBatch(itemId, batchId);
                          }}
                          className="space-y-1.5 rounded-xl border p-2 transition"
                          style={{
                            borderColor: isOver
                              ? 'var(--sp)'
                              : isFull
                                ? 'rgba(16, 185, 129, 0.45)'
                                : 'var(--border)',
                            backgroundColor: isOver
                              ? 'var(--sp-soft)'
                              : isFull
                                ? 'rgba(16, 185, 129, 0.06)'
                                : 'transparent',
                            borderStyle: isBatchBox ? 'solid' : 'dashed',
                          }}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                              {label}
                            </span>
                            <span
                              className="rounded-full px-1.5 py-0.5 font-mono text-[10px] font-bold"
                              style={
                                isFull
                                  ? { backgroundColor: 'rgba(16, 185, 129, 0.2)', color: '#059669' }
                                  : { backgroundColor: 'var(--surface-2)', color: 'var(--text-muted)' }
                              }
                            >
                              {isBatchBox ? `${itemsInBox.length}/10` : itemsInBox.length}
                            </span>
                          </div>
                          {itemsInBox.length === 0 ? (
                            <p className="py-2 text-center text-[10px]" style={{ color: 'var(--text-faint)' }}>
                              Glisser des montures ici
                            </p>
                          ) : (
                            <div className="space-y-1.5">{itemsInBox.map(renderMiniCard)}</div>
                          )}
                          {!readOnly && isBatchBox && itemsInBox.length > 0 && (
                            <div className="flex items-center justify-between gap-1 pt-1">
                              <button
                                type="button"
                                onClick={() => {
                                  for (const it of itemsInBox) {
                                    onUpdateSaleItem(it.id, { status: 'to_prepare', xpBatchId: undefined });
                                  }
                                }}
                                className="app-chip inline-flex cursor-pointer items-center gap-1 rounded px-2 py-0.5 text-[10px]"
                                title="Remettre tout le lot à préparer"
                              >
                                <ArrowLeft className="h-2.5 w-2.5" />
                                Lot
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  for (const it of itemsInBox) {
                                    onUpdateSaleItem(it.id, { status: 'listed', xpBatchId: undefined });
                                  }
                                }}
                                className="app-btn-primary inline-flex cursor-pointer items-center gap-1 rounded px-2 py-0.5 text-[10px] font-semibold"
                                title="Passer tout le lot en vente"
                              >
                                Lot en vente
                                <ArrowRight className="h-2.5 w-2.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    };

                    return (
                      <div className="space-y-2.5">
                        {batchIds.map((bid, bIdx) =>
                          renderDropBox(
                            `batch:${bid}`,
                            `Lot XP ${bIdx + 1}`,
                            colItems.filter((it) => it.xpBatchId === bid),
                            bid,
                            true
                          )
                        )}
                        {(unassigned.length > 0 || batchIds.length > 0) &&
                          renderDropBox('unassigned', 'À classer', unassigned, undefined, false)}
                        {!readOnly && (
                          <button
                            type="button"
                            onClick={() => {
                              const newId = `xp-${Date.now().toString(36)}-${batchIds.length + 1}`;
                              setExtraXpBatches((prev) => [...prev, newId]);
                            }}
                            className="app-chip inline-flex w-full cursor-pointer items-center justify-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-semibold"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            Nouveau lot XP (max 10)
                          </button>
                        )}
                      </div>
                    );
                  })()
                ) : (
                  <div className="space-y-2">
                    {colItems.map((item) => {
                      const def = byDefId.get(item.defId);
                      const liveMount = item.mountId ? mountById.get(item.mountId) : undefined;
                      const estPrice =
                        item.askPrice ?? mountSalePrices[item.defId]?.priceLvl200 ?? null;
                      const sellability = mountSalePrices[item.defId]?.sellability;
                      const sellOpt = sellability
                        ? SELLABILITY_OPTIONS.find((o) => o.value === sellability)
                        : undefined;
                      return (
                        <div key={item.id} className="app-soft space-y-2 rounded-xl p-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex min-w-0 items-center gap-2">
                              <MountAvatar species={species} name={def?.name ?? item.defId} size="sm" />
                              <div className="min-w-0">
                                <div className="truncate text-xs font-bold">
                                  {def?.name ?? item.defId}
                                </div>
                                <div className="mt-0.5 flex flex-wrap items-center gap-1">
                                  {item.tagNumber ? (
                                    <MountTagBadge
                                      mount={{
                                        tagNumber: item.tagNumber,
                                        code: liveMount?.code ?? (def ? `${def.genCode}${def.num}${item.sex === 'M' ? '1' : '2'}` : ''),
                                      }}
                                    />
                                  ) : null}
                                  <SexBadge sex={item.sex} compact />
                                  {def && <GenBadge gen={def.gen} />}
                                  {liveMount && <StatePill state={liveMount.state} />}
                                </div>
                              </div>
                            </div>
                            {!readOnly && (
                              <button
                                type="button"
                                onClick={() => onRemoveSaleItem(item.id)}
                                title="Retirer du pipeline"
                                className="cursor-pointer rounded p-1 opacity-60 transition hover:bg-rose-500/15 hover:text-rose-400 hover:opacity-100"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>

                          <div className="flex items-center justify-between text-xs">
                            <span style={{ color: 'var(--text-faint)' }}>
                              {col.id === 'sold' ? 'Vendue le ' + formatDateShort(item.soldAt) : 'Prix brut'}
                            </span>
                            {col.id === 'listed' && !readOnly ? (
                              <input
                                type="number"
                                min={0}
                                step={1000}
                                value={
                                  askPriceDrafts[item.id] !== undefined
                                    ? askPriceDrafts[item.id]
                                    : estPrice ?? ''
                                }
                                placeholder="kamas"
                                title={sellOpt ? `Prix de mise en vente · ${sellOpt.label}` : 'Prix de mise en vente'}
                                onChange={(e) =>
                                  setAskPriceDrafts((prev) => ({
                                    ...prev,
                                    [item.id]: e.target.value,
                                  }))
                                }
                                onBlur={() => commitAskPriceDraft(item)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') e.currentTarget.blur();
                                }}
                                className="app-input w-28 rounded-md px-2 py-0.5 text-right font-mono text-xs font-bold"
                                style={
                                  sellOpt
                                    ? {
                                        color: sellOpt.activeFg,
                                        borderColor: sellOpt.activeFg,
                                      }
                                    : undefined
                                }
                              />
                            ) : (
                              <span
                                className="font-mono font-bold"
                                style={sellOpt ? { color: sellOpt.activeFg } : undefined}
                                title={sellOpt ? `Vendabilité : ${sellOpt.label}` : undefined}
                              >
                                {col.id === 'sold'
                                  ? formatKamas(item.soldPrice ?? item.askPrice)
                                  : formatKamas(estPrice)}
                              </span>
                            )}
                          </div>

                          {!readOnly && col.id !== 'sold' && (
                            <div className="flex items-center justify-between gap-1.5 pt-1">
                              {col.prev ? (
                                <button
                                  type="button"
                                  onClick={() => onUpdateSaleItem(item.id, { status: col.prev })}
                                  className="app-chip inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[11px]"
                                  title="Étape précédente"
                                >
                                  <ArrowLeft className="h-3 w-3" />
                                </button>
                              ) : (
                                <span />
                              )}

                              {col.next ? (
                                <button
                                  type="button"
                                  onClick={() => onUpdateSaleItem(item.id, { status: col.next })}
                                  className="app-btn-primary inline-flex cursor-pointer items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold"
                                >
                                  {col.next === 'to_xp' ? 'À XP' : 'En vente'}
                                  <ArrowRight className="h-3 w-3" />
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setConfirmSoldItem({
                                      item,
                                      priceInput: String(estPrice ?? ''),
                                    })
                                  }
                                  className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-emerald-500"
                                >
                                  <CheckCircle2 className="h-3 w-3" />
                                  Vendue
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {/* CANDIDATES VIEW */}
      {subTab === 'candidates' && (
        <div className="space-y-3">
          <div className="app-card flex flex-wrap items-center gap-2 rounded-2xl p-3">
            <span className="text-xs font-medium" style={{ color: 'var(--text-faint)' }}>
              Filtres :
            </span>
            {(
              [
                ['saleable', 'Toutes à vendre'],
                ['sterile', 'Stériles prêtes'],
                ['confirmed_sellable', 'Marquées Vendables'],
                ['unsellable', 'Invendables'],
                ['all', 'Toutes'],
              ] as const
            ).map(([val, lbl]) => (
              <button
                key={val}
                type="button"
                onClick={() => setCandFilter(val)}
                className={`app-chip cursor-pointer rounded-md px-2.5 py-1 text-xs ${
                  candFilter === val ? 'app-chip-active' : ''
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          {candidates.length === 0 ? (
            <div className="app-soft rounded-2xl p-8 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
              Aucune monture cul-de-sac disponible avec ce filtre.
            </div>
          ) : (
            <div className="space-y-2">
              {candidates.map(({ mount, def, isSterile, price, sellability }) => (
                <div
                  key={mount.id}
                  className="app-card flex flex-wrap items-center justify-between gap-3 rounded-xl p-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <MountAvatar species={species} name={def?.name ?? mount.defId} size="md" />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <MountTagBadge mount={mount} />
                        <span className="font-bold text-sm">{def?.name ?? mount.defId}</span>
                        <SexBadge sex={mount.sex} />
                        {def && <GenBadge gen={def.gen} />}
                        <StatePill state={mount.state} />
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-semibold text-amber-500">
                          Cul-de-sac
                        </span>
                        <SellabilityBadge value={sellability} />
                        {sellability !== 'unsellable' && (
                          isSterile ? (
                            <span
                              className="rounded px-1.5 py-0.5 font-semibold"
                              style={{ backgroundColor: 'rgba(16, 185, 129, 0.14)', color: '#10b981' }}
                            >
                              Prête à vendre
                            </span>
                          ) : mount.state === 'feconde' ? (
                            <span
                              className="rounded px-1.5 py-0.5 font-medium"
                              style={{ backgroundColor: 'var(--sp-soft)', color: 'var(--sp-text)' }}
                            >
                              À accoupler (Stratégie)
                            </span>
                          ) : (
                            <span
                              className="rounded px-1.5 py-0.5 font-medium"
                              style={{ backgroundColor: 'var(--surface-2)', color: 'var(--text-muted)' }}
                            >
                              À mettre en enclos
                            </span>
                          )
                        )}
                        <span style={{ color: 'var(--text-faint)' }}>
                          Prix niv. 200 : <strong className="font-mono">{formatKamas(price)}</strong>
                        </span>
                      </div>
                    </div>
                  </div>

                  {!readOnly && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {sellability === 'unsellable' && onExtractMount && (
                        <button
                          type="button"
                          onClick={() => {
                            const gen = def?.gen ?? 1;
                            const extVal = computeExtractionValue(species, gen, resourcePrices);
                            if (
                              window.confirm(
                                `Extraire #${formatMountTag(mount)} (${def?.name ?? mount.defId}) pour ${gen}× ${extractResourceName} ? La monture sera supprimée du Trombinoscope.`
                              )
                            ) {
                              onExtractMount(mount.id);
                              notify(
                                `Extraction : #${formatMountTag(mount)} détruite → ${gen}× ${extractResourceName}${extVal !== null ? ` (≈ ${formatKamas(extVal)})` : ''}.`
                              );
                            }
                          }}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-400 transition hover:bg-rose-500/25"
                        >
                          <FlaskConical className="h-3.5 w-3.5" />
                          Extraire ({def?.gen ?? 1}×)
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleAddCandidateToPipeline(mount)}
                        className="app-btn-primary inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Ajouter au pipeline
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* PRICES VIEW */}
      {subTab === 'prices' && (
        <div className="space-y-3">
          {/* Extraction resources banner (shared in Commun) */}
          <div className="app-card grid grid-cols-1 gap-3 rounded-2xl p-3.5 lg:grid-cols-12">
            <div className="space-y-2 lg:col-span-7">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--sp-text)' }}>
                <FlaskConical className="h-3.5 w-3.5" />
                Ressources d&apos;extraction (partagées · Commun)
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {EXTRACTION_RESOURCES.map((res) => {
                  const val = resourcePrices[res.name] ?? 0;
                  return (
                    <label
                      key={res.name}
                      className="app-soft flex flex-col gap-1 rounded-xl p-2.5 text-xs"
                    >
                      <span className="truncate font-semibold" title={res.name}>
                        {res.name}
                      </span>
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          min={0}
                          step={100}
                          disabled={readOnly || !onSetResourcePrice}
                          value={val > 0 ? val : ''}
                          placeholder="0"
                          onChange={(e) =>
                            onSetResourcePrice?.(res.name, Math.max(0, Number(e.target.value) || 0))
                          }
                          className="app-input w-full rounded-md px-2 py-1 text-right font-mono text-xs"
                        />
                        <span style={{ color: 'var(--text-faint)' }}>₭</span>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col justify-between gap-1.5 border-t pt-3 text-xs lg:col-span-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-4" style={{ borderColor: 'var(--border)' }}>
              <div className="font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                Cycle XP niv. 200 (classique · {xpCycle.totalPoints.toLocaleString('fr-FR')} pts)
              </div>
              <div className="text-[11px]" style={{ color: 'var(--text-faint)' }}>
                Recharge type : 40k T3 + 60k T2 + 20k T1 ({xpCycle.recharges.toFixed(2)} recharges)
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px]">
                <span>
                  Durée : <strong>{formatCycleDuration(xpCycle.durationSec)}</strong> ({xpCycle.durationDays.toFixed(2)} j)
                </span>
                <span>
                  Enclos (10) : <strong>{formatKamas(xpCycle.costEnclos)}</strong>
                </span>
                <span>
                  Coût / monture : <strong className="text-amber-500">{formatKamas(xpCycle.costPerMount)}</strong>
                </span>
              </div>
            </div>
          </div>

          <div className="app-card flex flex-wrap items-center gap-2 rounded-2xl p-3">
            <div className="relative min-w-[190px] flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2"
                style={{ color: 'var(--text-faint)' }}
              />
              <input
                type="text"
                value={priceSearch}
                onChange={(e) => setPriceSearch(e.target.value)}
                placeholder="Rechercher variété ou GNN…"
                className="app-input w-full rounded-lg py-1.5 pr-3 pl-8 text-xs"
              />
            </div>

            <select
              value={priceGen}
              onChange={(e) => setPriceGen(e.target.value)}
              className="app-input rounded-lg px-2.5 py-1.5 text-xs"
            >
              <option value="all">Toutes générations</option>
              {gens.map((g) => (
                <option key={g} value={String(g)}>
                  Génération {g}
                </option>
              ))}
            </select>

            <select
              value={priceSort}
              onChange={(e) => setPriceSort(e.target.value as typeof priceSort)}
              className="app-input rounded-lg px-2.5 py-1.5 text-xs"
            >
              <option value="price-desc">Tri : Prix décroissant</option>
              <option value="gen-asc">Tri : Génération</option>
              <option value="name">Tri : Nom</option>
            </select>

            <select
              value={priceSellFilter}
              onChange={(e) => setPriceSellFilter(e.target.value as typeof priceSellFilter)}
              className="app-input rounded-lg px-2.5 py-1.5 text-xs"
            >
              <option value="all">Vendabilité : Toutes</option>
              <option value="sellable">Vendables</option>
              <option value="slow">Difficiles</option>
              <option value="unsellable">Invendables</option>
              <option value="unset">Non renseignées</option>
            </select>

            <button
              type="button"
              onClick={() => setPriceOnlyDeadEnds((v) => !v)}
              className={`app-chip cursor-pointer rounded-md px-2.5 py-1.5 text-xs ${
                priceOnlyDeadEnds ? 'app-chip-active' : ''
              }`}
            >
              Culs-de-sac uniquement
            </button>
          </div>

          <div className="app-card overflow-x-auto rounded-2xl">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b" style={{ borderColor: 'var(--border)', color: 'var(--text-faint)' }}>
                  <th className="px-3 py-2.5 font-semibold">Variété</th>
                  <th className="px-3 py-2.5 font-semibold">Gén.</th>
                  <th className="px-3 py-2.5 font-semibold">Utilité</th>
                  <th className="px-3 py-2.5 font-semibold">Se vend ?</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Prix niv. 200 (brut)</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Extraction</th>
                  <th className="px-3 py-2.5 text-center font-semibold">Balance</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Maj</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Objectif vente</th>
                </tr>
              </thead>
              <tbody>
                {filteredPricesCatalog.map((d) => {
                  const entry = mountSalePrices[d.id];
                  const isDeadEnd = utility.deadEndDefIds.has(d.id);
                  const draftVal =
                    priceDrafts[d.id] !== undefined
                      ? priceDrafts[d.id]
                      : entry?.priceLvl200
                        ? String(entry.priceLvl200)
                        : '';
                  return (
                    <tr key={d.id} className="border-b last:border-b-0" style={{ borderColor: 'var(--border)' }}>
                      <td className="px-3 py-2">
                        <div className="flex items-center gap-2">
                          <MountAvatar species={species} name={d.name} size="xs" />
                          <span className="font-semibold">{d.name}</span>
                        </div>
                      </td>
                      <td className="px-3 py-2">
                        <GenBadge gen={d.gen} />
                      </td>
                      <td className="px-3 py-2">
                        {isDeadEnd ? (
                          <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-500">
                            Cul-de-sac
                          </span>
                        ) : (
                          <span className="text-[11px]" style={{ color: 'var(--text-faint)' }}>
                            Active
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2">
                        {readOnly ? (
                          <SellabilityBadge value={entry?.sellability} />
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            {SELLABILITY_OPTIONS.map((opt) => {
                              const active = entry?.sellability === opt.value;
                              return (
                                <button
                                  key={opt.value}
                                  type="button"
                                  title={
                                    active
                                      ? 'Cliquer pour effacer le statut'
                                      : `Marquer comme ${opt.label}`
                                  }
                                  onClick={() =>
                                    onSetMountSellability(d.id, active ? null : opt.value)
                                  }
                                  className="cursor-pointer rounded-md border px-2 py-0.5 text-[10px] font-semibold transition"
                                  style={
                                    active
                                      ? {
                                          backgroundColor: opt.activeBg,
                                          borderColor: opt.activeFg,
                                          color: opt.activeFg,
                                        }
                                      : {
                                          borderColor: 'var(--border)',
                                          color: 'var(--text-faint)',
                                        }
                                  }
                                >
                                  {opt.label}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-2 text-right">
                        {readOnly ? (
                          <span className="font-mono font-semibold">{formatKamas(entry?.priceLvl200)}</span>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <input
                              type="number"
                              min={0}
                              step={1000}
                              value={draftVal}
                              placeholder="—"
                              onChange={(e) =>
                                setPriceDrafts((prev) => ({ ...prev, [d.id]: e.target.value }))
                              }
                              onBlur={() => commitPriceDraft(d.id)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.currentTarget.blur();
                                }
                              }}
                              className="app-input w-28 rounded-md px-2 py-1 text-right font-mono text-xs"
                            />
                            <span style={{ color: 'var(--text-faint)' }}>₭</span>
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-2 text-right font-mono text-[11px]" style={{ color: 'var(--text-faint)' }}>
                        {(() => {
                          const extVal = computeExtractionValue(species, d.gen, resourcePrices);
                          return (
                            <span title={`${d.gen}× ${extractResourceName}`}>
                              {extVal !== null ? formatKamas(extVal) : '—'}
                            </span>
                          );
                        })()}
                      </td>
                      <td className="px-3 py-2 text-center">
                        {(() => {
                          const extVal = computeExtractionValue(species, d.gen, resourcePrices);
                          const sellPrice = entry?.priceLvl200 ?? null;
                          if (entry?.sellability === 'unsellable') {
                            return (
                              <span
                                className="rounded px-2 py-0.5 text-[10px] font-semibold"
                                style={{ backgroundColor: 'rgba(244, 63, 94, 0.16)', color: '#f43f5e' }}
                              >
                                Extraire
                              </span>
                            );
                          }
                          if (entry?.sellability !== 'slow') {
                            return <span style={{ color: 'var(--text-faint)' }}>—</span>;
                          }
                          if (sellPrice === null || extVal === null || xpCycle.costPerMount === null) {
                            return (
                              <span className="text-[10px]" style={{ color: 'var(--text-faint)' }}>
                                Prix manq.
                              </span>
                            );
                          }
                          const netSale = sellPrice - xpCycle.costPerMount;
                          const kPerDay = Math.round(netSale / xpCycle.durationDays);
                          const preferSell = netSale > extVal;
                          return (
                            <div className="inline-flex flex-col items-center gap-0.5">
                              <span
                                className="rounded px-2 py-0.5 text-[10px] font-semibold"
                                style={
                                  preferSell
                                    ? { backgroundColor: 'rgba(16, 185, 129, 0.18)', color: '#10b981' }
                                    : { backgroundColor: 'rgba(244, 63, 94, 0.18)', color: '#f43f5e' }
                                }
                                title={`Net vente : ${formatKamas(netSale)} vs Extraction : ${formatKamas(extVal)}`}
                              >
                                {preferSell ? 'Vendre' : 'Extraire'}
                              </span>
                              <span className="font-mono text-[10px]" style={{ color: 'var(--text-faint)' }}>
                                {kPerDay.toLocaleString('fr-FR')} ₭/j
                              </span>
                            </div>
                          );
                        })()}
                      </td>
                      <td className="px-3 py-2 text-right font-mono text-[11px]" style={{ color: 'var(--text-faint)' }}>
                        {formatDateShort(entry?.updatedAt)}
                      </td>
                      <td className="px-3 py-2 text-right">
                        {!readOnly && (
                          <button
                            type="button"
                            onClick={() => setGoalDraft({ defId: d.id, qty: 1 })}
                            className="app-chip inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold"
                          >
                            <Target className="h-3 w-3" />
                            + Obj
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Goal creation modal */}
      {goalDraft && (() => {
        const def = byDefId.get(goalDraft.defId);
        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
            onClick={(e) => {
              if (e.target === e.currentTarget) setGoalDraft(null);
            }}
          >
            <div className="app-card w-full max-w-sm space-y-4 rounded-2xl p-5 shadow-xl">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold">Créer un objectif de vente</h3>
                <button
                  type="button"
                  onClick={() => setGoalDraft(null)}
                  className="cursor-pointer rounded p-1 opacity-70 hover:opacity-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="flex items-center gap-2.5">
                <MountAvatar species={species} name={def?.name ?? goalDraft.defId} size="md" />
                <div>
                  <div className="text-sm font-bold">{def?.name ?? goalDraft.defId}</div>
                  {def && <GenBadge gen={def.gen} />}
                </div>
              </div>
              <label className="block space-y-1">
                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Quantité souhaitée pour la vente
                </span>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={goalDraft.qty}
                  onChange={(e) =>
                    setGoalDraft({ ...goalDraft, qty: Number(e.target.value) || 1 })
                  }
                  className="app-input w-full rounded-lg px-3 py-2 text-sm font-mono"
                />
              </label>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setGoalDraft(null)}
                  className="app-chip cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium"
                >
                  Annuler
                </button>
                <button
                  type="button"
                  onClick={handleCreateSaleGoal}
                  className="app-btn-primary cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-semibold"
                >
                  Créer l'objectif Vente
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Confirm sold modal */}
      {confirmSoldItem && (() => {
        const def = byDefId.get(confirmSoldItem.item.defId);
        const hasLinkedMount = Boolean(confirmSoldItem.item.mountId && mountById.has(confirmSoldItem.item.mountId));
        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
            onClick={(e) => {
              if (e.target === e.currentTarget) setConfirmSoldItem(null);
            }}
          >
            <div className="app-card w-full max-w-sm space-y-4 rounded-2xl p-5 shadow-xl">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold">Confirmer la vente</h3>
                <button
                  type="button"
                  onClick={() => setConfirmSoldItem(null)}
                  className="cursor-pointer rounded p-1 opacity-70 hover:opacity-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Confirmer la vente de{' '}
                <strong>
                  {confirmSoldItem.item.tagNumber ? `#${confirmSoldItem.item.tagNumber} ` : ''}
                  {def?.name ?? confirmSoldItem.item.defId}
                </strong>{' '}
                ?
                {hasLinkedMount && (
                  <span className="mt-1.5 block font-semibold text-amber-500">
                    La monture sera définitivement retirée de ton Trombinoscope.
                  </span>
                )}
              </p>
              <label className="block space-y-1">
                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Prix de vente réel (brut, kamas)
                </span>
                <input
                  type="number"
                  min={0}
                  step={1000}
                  value={confirmSoldItem.priceInput}
                  onChange={(e) =>
                    setConfirmSoldItem({ ...confirmSoldItem, priceInput: e.target.value })
                  }
                  placeholder="ex: 350000"
                  className="app-input w-full rounded-lg px-3 py-2 font-mono text-sm"
                />
              </label>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmSoldItem(null)}
                  className="app-chip cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium"
                >
                  Annuler
                </button>
                <button
                  type="button"
                  onClick={handleConfirmSold}
                  className="cursor-pointer rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-500"
                >
                  Confirmer la vente
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}

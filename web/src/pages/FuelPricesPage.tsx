import { useMemo, useState } from 'react';
import { ArrowRight, Check, PackagePlus, Sparkles } from 'lucide-react';
import {
  BREEDING_ITEMS,
  BREEDING_SIZES,
  computeColumnTotals,
  effectToItemIndex,
  evaluateFuels,
  formatKamas,
  formatRatio,
  formatShortTimestamp,
  FUEL_EFFECTS,
  FUEL_TIER_FILTER_OPTIONS,
  fuelSizeToRowIndex,
  getBreederLevel,
  getFreshnessStyle,
  getOldestIngredientTimestamp,
  legacyRequiredTierToFilter,
  suggestInventorySeries,
  T1_THRESHOLD,
  T2_THRESHOLD,
  type FuelEffect,
  type FuelMarketPrice,
  type FuelSettings,
  type FuelTierFilter,
  type InventorySeries,
  type SharedState,
} from '../core/carburants';
import type { ProfileId } from '../core/profiles';
import { FUEL_DEFINITIONS } from '../data/shared';

interface Props {
  state: SharedState;
  readOnly?: boolean;
  onSetPrice: (
    fuelId: string,
    effect: FuelEffect,
    field: keyof FuelMarketPrice,
    value: number | null
  ) => void;
  onTouchRow: (fuelId: string, effect: FuelEffect) => void;
  onTouchEffect: (effect: FuelEffect) => void;
  onUpdateSettings: (patch: Partial<FuelSettings>) => void;
  onAddToInventory: (
    profileId: ProfileId,
    series: InventorySeries,
    rowIdx: number,
    colIdx: number,
    qty: number
  ) => number;
  onInspectIngredients?: (ingredients: string[], recipeLabel: string) => void;
}

export function FuelPricesPage({
  state,
  readOnly = false,
  onSetPrice,
  onTouchRow,
  onTouchEffect,
  onUpdateSettings,
  onAddToInventory,
  onInspectIngredients,
}: Props) {
  const {
    fuelSettings,
    fuelMarketPrices,
    fuelFieldTimestamps,
    resourcePrices,
    resourceTimestamps,
    effectTimestamps,
    professions,
  } = state;
  const breederLevel = getBreederLevel(professions, fuelSettings);

  const { rows, top, maxPrice, profitIfCraft } = useMemo(
    () => evaluateFuels(FUEL_DEFINITIONS, fuelMarketPrices, resourcePrices, fuelSettings, breederLevel),
    [fuelMarketPrices, resourcePrices, fuelSettings, breederLevel]
  );

  const eligibleCount = useMemo(() => rows.filter((r) => r.eligible).length, [rows]);

  // Quick-add inventory state
  const [addProfile, setAddProfile] = useState<ProfileId>(() =>
    fuelSettings.breederProfile === 'vincent' ? 'vincent' : 'louis'
  );
  const [addSeriesOverride, setAddSeriesOverride] = useState<InventorySeries | null>(null);
  const [addQty, setAddQty] = useState<string>('1');
  const [feedback, setFeedback] = useState<string | null>(null);

  const activeTierFilter: FuelTierFilter =
    fuelSettings.tierFilter ?? legacyRequiredTierToFilter(fuelSettings.requiredTier);

  const targetItemIdx = top ? effectToItemIndex(top.fuel.effect) : 3;
  const targetRowIdx = top ? fuelSizeToRowIndex(top.fuel.size) : 2;
  const targetSeries: InventorySeries =
    addSeriesOverride ?? (top ? suggestInventorySeries(top.fuel.tier) : 't1');
  const targetLabel = `${BREEDING_ITEMS[targetItemIdx]} ${BREEDING_SIZES[targetRowIdx].label}`;

  // Group consecutive rows by family (Extrait, Philtre, Potion, Élixir) for merged rowSpan column
  const groupedRows = useMemo(() => {
    const groups: Array<{ tier: string; items: typeof rows }> = [];
    for (const r of rows) {
      const last = groups[groups.length - 1];
      if (last && last.tier === r.fuel.tier) {
        last.items.push(r);
      } else {
        groups.push({ tier: r.fuel.tier, items: [r] });
      }
    }
    return groups;
  }, [rows]);

  function handleQuickAdd() {
    if (!top || readOnly) return;
    const qty = Math.max(1, Math.floor(Number(addQty) || 0));
    const newTotal = onAddToInventory(addProfile, targetSeries, targetRowIdx, targetItemIdx, qty);
    const name = addProfile === 'louis' ? 'Louis' : 'Vincent';
    setFeedback(`+${qty} ${targetLabel} ajouté à ${name} (${targetSeries.toUpperCase()}) — stock : ${newTotal}`);
    window.setTimeout(() => setFeedback(null), 4500);
  }

  return (
    <div className="space-y-4">
      {/* Settings bar */}
      <div className="app-card rounded-2xl p-4 space-y-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="space-y-1">
            <span className="block text-xs" style={{ color: 'var(--text-muted)' }}>
              Bourse disponible (₭)
            </span>
            <input
              type="number"
              min={0}
              step={50000}
              disabled={readOnly}
              value={fuelSettings.budget}
              onChange={(e) => onUpdateSettings({ budget: Math.max(0, Number(e.target.value) || 0) })}
              className="w-full rounded-lg border px-3 py-1.5 text-xs font-medium tabular-nums focus:outline-none"
              style={{
                backgroundColor: 'var(--surface-2)',
                borderColor: 'var(--border)',
                color: 'var(--text)',
              }}
            />
          </label>

          <label className="space-y-1">
            <span className="block text-xs" style={{ color: 'var(--text-muted)' }}>
              Filtre de tier
            </span>
            <select
              value={activeTierFilter}
              onChange={(e) =>
                onUpdateSettings({ tierFilter: e.target.value as FuelTierFilter })
              }
              className="w-full rounded-lg border px-3 py-1.5 text-xs font-medium focus:outline-none"
              style={{
                backgroundColor: 'var(--surface-2)',
                borderColor: 'var(--border)',
                color: 'var(--text)',
              }}
            >
              {FUEL_TIER_FILTER_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1">
            <span className="block text-xs" style={{ color: 'var(--text-muted)' }}>
              Profil Éleveur (auto)
            </span>
            <select
              disabled={readOnly}
              value={fuelSettings.breederProfile}
              onChange={(e) =>
                onUpdateSettings({
                  breederProfile: e.target.value as FuelSettings['breederProfile'],
                })
              }
              className="w-full rounded-lg border px-3 py-1.5 text-xs font-medium focus:outline-none"
              style={{
                backgroundColor: 'var(--surface-2)',
                borderColor: 'var(--border)',
                color: 'var(--text)',
              }}
            >
              <option value="louis">Louis (auto)</option>
              <option value="vincent">Vincent (auto)</option>
              <option value="max">Max (Louis / Vincent)</option>
              <option value="override">Override manuel</option>
            </select>
          </label>

          <label className="space-y-1">
            <span className="block text-xs" style={{ color: 'var(--text-muted)' }}>
              Niveau Éleveur appliqué
            </span>
            <input
              type="number"
              min={1}
              max={200}
              disabled={readOnly || fuelSettings.breederProfile !== 'override'}
              value={breederLevel}
              onChange={(e) =>
                onUpdateSettings({
                  breederOverride: Math.max(1, Math.min(200, Number(e.target.value) || 1)),
                })
              }
              className="w-full rounded-lg border px-3 py-1.5 text-xs font-medium tabular-nums disabled:opacity-70 focus:outline-none"
              style={{
                backgroundColor: 'var(--surface-2)',
                borderColor: 'var(--border)',
                color: 'var(--text)',
              }}
            />
          </label>
        </div>

        {/* Effect pills + timestamps */}
        <div
          className="flex flex-wrap gap-1.5 border-t pt-3"
          style={{ borderColor: 'var(--border)' }}
        >
          {FUEL_EFFECTS.map((effect) => {
            const active = fuelSettings.selectedEffect === effect;
            return (
              <button
                key={effect}
                type="button"
                onClick={() => {
                  onUpdateSettings({ selectedEffect: effect });
                  setAddSeriesOverride(null);
                  setFeedback(null);
                }}
                className="flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs transition"
                style={{
                  backgroundColor: active ? 'var(--sp-soft)' : 'var(--surface-2)',
                  borderColor: active ? 'var(--sp-border)' : 'var(--border)',
                  color: active ? 'var(--sp-text)' : 'var(--text-muted)',
                  fontWeight: active ? 600 : 500,
                }}
              >
                <span>{effect}</span>
                <span className="tabular-nums text-[11px] opacity-75">
                  {formatShortTimestamp(effectTimestamps[effect])}
                </span>
              </button>
            );
          })}
        </div>

        {/* Stock breakdown by profile for the selected effect */}
        {(() => {
          const colIdx = effectToItemIndex(fuelSettings.selectedEffect);
          const profiles: Array<{ id: ProfileId; name: string }> = [
            { id: 'louis', name: 'Louis' },
            { id: 'vincent', name: 'Vincent' },
          ];
          return (
            <div
              className="grid grid-cols-1 gap-2 border-t pt-3 sm:grid-cols-2"
              style={{ borderColor: 'var(--border)' }}
            >
              {profiles.map((prof) => {
                const inv = state.inventories[prof.id];
                const t1 = computeColumnTotals(inv.t1, colIdx);
                const t2 = computeColumnTotals(inv.t2, colIdx);
                const t3 = computeColumnTotals(inv.t3, colIdx);
                const ok1 = t1.weighted >= T1_THRESHOLD;
                const ok23 = t2.weighted + t3.weighted >= T2_THRESHOLD;
                return (
                  <div
                    key={prof.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs"
                    style={{
                      backgroundColor: 'var(--surface-2)',
                      borderColor: 'var(--border)',
                    }}
                  >
                    <span className="font-semibold">
                      Stock {fuelSettings.selectedEffect} — {prof.name}
                    </span>
                    <div className="flex flex-wrap items-center gap-3 tabular-nums">
                      <span className={`inline-flex items-center gap-1.5 font-medium ${ok1 ? 'text-emerald-500' : 'text-rose-400'}`}>
                        <span className={`h-2 w-2 shrink-0 rounded-full ${ok1 ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                        T1 : {formatKamas(t1.pts)}
                      </span>
                      <span style={{ color: 'var(--text-muted)' }}>
                        T2 : {formatKamas(t2.pts)}
                      </span>
                      <span style={{ color: 'var(--text-muted)' }}>
                        T3 : {formatKamas(t3.pts)}
                      </span>
                      <span className={`inline-flex items-center gap-1.5 font-medium ${ok23 ? 'text-emerald-500' : 'text-rose-400'}`}>
                        <span className={`h-2 w-2 shrink-0 rounded-full ${ok23 ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                        T2+T3 : {formatKamas(t2.pts + t3.pts)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })()}
      </div>

      {/* Recommendation Card */}
      <div
        className="app-card rounded-2xl p-4 space-y-3"
        style={{ borderColor: top ? 'var(--sp-border)' : 'var(--border)' }}
      >
        {!top ? (
          <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
            Aucun achat ou craft éligible avec ces filtres (bourse / tier / niveau Éleveur).
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 items-center gap-3 sm:grid-cols-5">
              <div className="col-span-2 sm:col-span-1">
                <div className="flex items-center gap-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                  <Sparkles className="h-3.5 w-3.5" style={{ color: 'var(--sp-text)' }} />
                  Recommandation
                </div>
                <div className="mt-0.5 text-sm font-semibold">
                  {top.fuel.size} {top.fuel.tier}
                </div>
              </div>

              <div>
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Mode
                </div>
                <span
                  className="mt-0.5 inline-block rounded-md px-2 py-0.5 text-xs font-semibold"
                  style={{
                    backgroundColor:
                      top.best?.mode === 'CRAFT' ? 'rgba(16,185,129,0.2)' : 'var(--sp-soft)',
                    color: top.best?.mode === 'CRAFT' ? '#10b981' : 'var(--sp-text)',
                  }}
                >
                  {top.best?.mode}
                </span>
              </div>

              <div>
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Prix actuel
                </div>
                <div className="mt-0.5 text-sm font-semibold tabular-nums">
                  {top.best ? `${formatKamas(top.best.price)} ₭` : '—'}
                </div>
              </div>

              <div>
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Prix max rentable
                </div>
                <div className="mt-0.5 text-sm font-semibold tabular-nums">
                  {maxPrice !== null ? `${formatKamas(maxPrice)} ₭` : '—'}
                </div>
              </div>

              <div>
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Profit si craft
                </div>
                <div
                  className="mt-0.5 text-sm font-semibold tabular-nums"
                  style={{
                    color:
                      profitIfCraft !== null && profitIfCraft > 0 ? '#10b981' : 'var(--text)',
                  }}
                >
                  {profitIfCraft !== null
                    ? `${profitIfCraft >= 0 ? '+' : ''}${formatKamas(profitIfCraft)} ₭`
                    : '—'}
                </div>
              </div>
            </div>

            {/* Ingredients breakdown when CRAFT */}
            {top.best?.mode === 'CRAFT' && (
              <div
                className="flex flex-wrap items-center gap-2 border-t pt-3 text-xs"
                style={{ borderColor: 'var(--border)' }}
              >
                <span className="font-medium" style={{ color: 'var(--text-muted)' }}>
                  Ingrédients du craft :
                </span>
                {top.fuel.ingredients.map((ing) => {
                  const ingFresh = getFreshnessStyle(resourceTimestamps[ing], Date.now(), 'resource');
                  return (
                    <span
                      key={ing}
                      title={ingFresh.tooltip}
                      className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1"
                      style={{
                        backgroundColor: ingFresh.backgroundColor,
                        borderColor: ingFresh.borderColor,
                      }}
                    >
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: ingFresh.dotColor }}
                      />
                      <span className="font-medium">{ing}</span>
                      <span className="tabular-nums" style={{ color: 'var(--text-muted)' }}>
                        {formatKamas(resourcePrices[ing] ?? 0)} ₭
                      </span>
                    </span>
                  );
                })}
                <div className="ml-auto flex flex-wrap items-center gap-2">
                  <span className="font-semibold tabular-nums">
                    Total : {top.craftCost !== null ? `${formatKamas(top.craftCost)} ₭` : '—'}
                  </span>
                  {onInspectIngredients && (
                    <button
                      type="button"
                      onClick={() =>
                        onInspectIngredients(
                          top.fuel.ingredients,
                          `${top.fuel.size} ${top.fuel.tier} (${top.fuel.effect})`
                        )
                      }
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition hover:opacity-85"
                      style={{
                        backgroundColor: 'var(--surface-2)',
                        borderColor: 'var(--sp-border)',
                        color: 'var(--sp-text)',
                      }}
                    >
                      Voir ces ingrédients
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Quick-add to inventory */}
            {!readOnly && (
              <div
                className="flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-xs"
                style={{ borderColor: 'var(--border)' }}
              >
                <div
                  className="flex flex-wrap items-center gap-2"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <span>Ajouter à l&apos;inventaire :</span>
                  <span className="font-medium" style={{ color: 'var(--text)' }}>
                    {targetLabel}
                  </span>
                  <select
                    value={addProfile}
                    onChange={(e) => setAddProfile(e.target.value as ProfileId)}
                    className="rounded-lg border px-2 py-1 text-xs focus:outline-none"
                    style={{
                      backgroundColor: 'var(--surface-2)',
                      borderColor: 'var(--border)',
                      color: 'var(--text)',
                    }}
                  >
                    <option value="louis">Louis</option>
                    <option value="vincent">Vincent</option>
                  </select>
                  <select
                    value={targetSeries}
                    onChange={(e) => setAddSeriesOverride(e.target.value as InventorySeries)}
                    className="rounded-lg border px-2 py-1 text-xs focus:outline-none"
                    style={{
                      backgroundColor: 'var(--surface-2)',
                      borderColor: 'var(--border)',
                      color: 'var(--text)',
                    }}
                  >
                    <option value="t1">T1</option>
                    <option value="t2">T2</option>
                    <option value="t3">T3</option>
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    value={addQty}
                    onChange={(e) => setAddQty(e.target.value)}
                    className="w-20 rounded-lg border px-2 py-1 text-right text-xs tabular-nums focus:outline-none"
                    style={{
                      backgroundColor: 'var(--surface-2)',
                      borderColor: 'var(--border)',
                      color: 'var(--text)',
                    }}
                  />
                  <button
                    type="button"
                    onClick={handleQuickAdd}
                    className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition hover:opacity-90"
                    style={{ backgroundColor: 'var(--sp)', color: 'var(--sp-ink)' }}
                  >
                    <PackagePlus className="h-3.5 w-3.5" />
                    Ajouter au stock
                  </button>
                </div>
              </div>
            )}

            {feedback && (
              <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-500">
                <Check className="h-3.5 w-3.5" />
                {feedback}
              </div>
            )}
          </>
        )}
      </div>

      {/* Price table */}
      <div className="app-card overflow-hidden rounded-2xl">
        <div
          className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5"
          style={{ borderColor: 'var(--border)' }}
        >
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-semibold">
              {fuelSettings.selectedEffect} — {rows.length} carburants
            </span>
            <span
              className="hidden items-center gap-2 text-[11px] sm:inline-flex"
              style={{ color: 'var(--text-muted)' }}
              title="Couleur des champs selon l'âge de la dernière actualisation"
            >
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: 'rgb(16,185,129)' }} />
                &lt; 24h
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: 'rgb(245,158,11)' }} />
                3j
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: 'rgb(244,63,94)' }} />
                ≥ 7j
              </span>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {eligibleCount} / {rows.length} éligibles
            </span>
            {!readOnly && (
              <button
                type="button"
                onClick={() => onTouchEffect(fuelSettings.selectedEffect)}
                title="Marquer tous les prix renseignés de cet effet comme vérifiés maintenant"
                className="app-chip inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium"
              >
                <Check className="h-3 w-3 text-emerald-500" />
                Tout actualiser
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead
              className="border-b"
              style={{
                backgroundColor: 'var(--surface-2)',
                borderColor: 'var(--border)',
                color: 'var(--text-muted)',
              }}
            >
              <tr>
                <th className="px-3 py-2 text-left font-medium">Famille</th>
                <th className="px-3 py-2 text-left font-medium">Taille</th>
                <th className="px-2 py-2 text-right font-medium">Niv</th>
                <th className="px-2 py-2 text-right font-medium">Qté</th>
                <th className="px-2 py-2 text-right font-medium">x1</th>
                <th className="px-2 py-2 text-right font-medium">x10</th>
                <th className="px-2 py-2 text-right font-medium">x100</th>
                <th className="px-2 py-2 text-right font-medium">x1000</th>
                <th className="px-2 py-2 text-right font-medium">Craft x1</th>
                <th className="px-2 py-2 text-right font-medium">Qté / ₭</th>
                <th className="px-3 py-2 text-center font-medium">Meilleur</th>
                {!readOnly && (
                  <th className="px-2 py-2 text-center font-medium" title="Marquer la ligne comme vérifiée">
                    OK
                  </th>
                )}
              </tr>
            </thead>
            <tbody style={{ borderColor: 'var(--border)' }}>
              {groupedRows.map((group, groupIdx) =>
                group.items.map((row, itemIdx) => {
                  const isFirstInGroup = itemIdx === 0;
                  const isTop = top?.fuel.id === row.fuel.id;
                  const rowTs = fuelFieldTimestamps[row.fuel.id];
                  const oldestIng = getOldestIngredientTimestamp(
                    row.fuel.ingredients,
                    resourceTimestamps
                  );
                  const craftFresh = getFreshnessStyle(oldestIng.iso, Date.now(), 'resource');
                  const hasAnyPrice = Boolean(
                    row.prices.p1 || row.prices.p10 || row.prices.p100 || row.prices.p1000
                  );
                  const priceInput = (field: keyof FuelMarketPrice) => {
                    const hasValue = Boolean(row.prices[field] && row.prices[field]! > 0);
                    const fresh = hasValue ? getFreshnessStyle(rowTs?.[field]) : null;
                    return (
                      <input
                        type="number"
                        min={0}
                        disabled={readOnly}
                        placeholder="—"
                        title={fresh?.tooltip}
                        value={row.prices[field] ?? ''}
                        onChange={(e) => {
                          const raw = e.target.value;
                          onSetPrice(
                            row.fuel.id,
                            row.fuel.effect,
                            field,
                            raw === '' ? null : Number(raw)
                          );
                        }}
                        className="w-20 rounded border px-1.5 py-1 text-right text-xs tabular-nums focus:outline-none disabled:opacity-70"
                        style={{
                          backgroundColor: fresh ? fresh.backgroundColor : 'var(--surface-2)',
                          borderColor: fresh ? fresh.borderColor : 'var(--border)',
                          color: 'var(--text)',
                        }}
                      />
                    );
                  };

                  return (
                    <tr
                      key={row.fuel.id}
                      style={{
                        backgroundColor: isTop ? 'var(--sp-soft)' : undefined,
                        borderTop:
                          isFirstInGroup && groupIdx > 0
                            ? '2px solid var(--border-strong)'
                            : '1px solid var(--border)',
                      }}
                    >
                      {isFirstInGroup && (
                        <td
                          rowSpan={group.items.length}
                          className="whitespace-nowrap border-r px-3 py-2 align-middle text-center font-semibold"
                          style={{
                            backgroundColor: 'var(--surface-2)',
                            borderColor: 'var(--border-strong)',
                            color: 'var(--sp-text)',
                          }}
                        >
                          {group.tier}
                        </td>
                      )}
                      <td className="whitespace-nowrap px-3 py-2 font-medium">
                        <div>{row.fuel.size}</div>
                        <div
                          className="max-w-xs truncate text-[11px] font-normal"
                          style={{ color: 'var(--text-faint)' }}
                          title={row.fuel.ingredients.join(' + ')}
                        >
                          {row.fuel.ingredients.join(' + ')}
                        </div>
                      </td>
                      <td
                        className="px-2 py-2 text-right tabular-nums"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {row.fuel.level}
                      </td>
                      <td className="px-2 py-2 text-right tabular-nums">
                        {formatKamas(row.fuel.qty)}
                      </td>
                      <td className="px-2 py-2 text-right">{priceInput('p1')}</td>
                      <td className="px-2 py-2 text-right">{priceInput('p10')}</td>
                      <td className="px-2 py-2 text-right">{priceInput('p100')}</td>
                      <td className="px-2 py-2 text-right">{priceInput('p1000')}</td>
                      <td
                        className={`whitespace-nowrap px-2 py-2 text-right tabular-nums ${
                          !row.canCraftByLevel ? 'line-through opacity-50' : ''
                        }`}
                        title={
                          row.missingIngredients.length > 0
                            ? `Prix manquant : ${row.missingIngredients.join(', ')}`
                            : !row.canCraftByLevel
                            ? `Requiert Éleveur niv. ${row.fuel.level}`
                            : oldestIng.ingredient
                            ? `Ingrédient le plus ancien : ${oldestIng.ingredient} (${craftFresh.label})`
                            : undefined
                        }
                      >
                        {row.craftCost !== null ? (
                          <span className="inline-flex items-center justify-end gap-1.5">
                            <span
                              className="h-1.5 w-1.5 shrink-0 rounded-full"
                              style={{ backgroundColor: craftFresh.dotColor }}
                            />
                            {formatKamas(row.craftCost)} ₭
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td
                        className="px-2 py-2 text-right font-medium tabular-nums"
                        style={{ color: isTop ? 'var(--sp-text)' : 'var(--text)' }}
                      >
                        {row.best ? formatRatio(row.best.ratio) : '—'}
                      </td>
                      <td className="px-3 py-2 text-center">
                        {row.best ? (
                          row.best.mode === 'CRAFT' && onInspectIngredients ? (
                            <button
                              type="button"
                              onClick={() =>
                                onInspectIngredients(
                                  row.fuel.ingredients,
                                  `${row.fuel.size} ${row.fuel.tier} (${row.fuel.effect})`
                                )
                              }
                              title="Ouvrir les ingrédients de cette recette dans Ressources"
                              className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium transition hover:opacity-85"
                              style={{
                                backgroundColor: 'rgba(16,185,129,0.2)',
                                color: '#10b981',
                              }}
                            >
                              {row.best.mode}
                              {row.craftRatioVsMarket !== null && row.craftRatioVsMarket > 1 && (
                                <span className="text-[11px] opacity-80">
                                  ×{formatRatio(row.craftRatioVsMarket)}
                                </span>
                              )}
                            </button>
                          ) : (
                            <span
                              className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium"
                              style={{
                                backgroundColor:
                                  row.best.mode === 'CRAFT'
                                    ? 'rgba(16,185,129,0.2)'
                                    : 'var(--sp-soft)',
                                color: row.best.mode === 'CRAFT' ? '#10b981' : 'var(--sp-text)',
                              }}
                            >
                              {row.best.mode}
                              {row.craftRatioVsMarket !== null && row.craftRatioVsMarket > 1 && (
                                <span className="text-[11px] opacity-80">
                                  ×{formatRatio(row.craftRatioVsMarket)}
                                </span>
                              )}
                            </span>
                          )
                        ) : (
                          <span style={{ color: 'var(--text-faint)' }}>—</span>
                        )}
                      </td>
                      {!readOnly && (
                        <td className="px-2 py-2 text-center">
                          <button
                            type="button"
                            disabled={!hasAnyPrice}
                            onClick={() => onTouchRow(row.fuel.id, row.fuel.effect)}
                            title="Confirmer les prix de cette ligne comme actualisés"
                            className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md border transition hover:bg-emerald-500/15 disabled:cursor-not-allowed disabled:opacity-30"
                            style={{
                              borderColor: 'var(--border)',
                              color: '#10b981',
                            }}
                          >
                            <Check className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

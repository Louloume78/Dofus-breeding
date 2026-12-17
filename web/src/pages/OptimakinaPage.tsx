import { useMemo, useState } from 'react';
import { Check, Search } from 'lucide-react';
import {
  computeOptimakinaCraftCost,
  formatKamas,
  formatShortTimestamp,
  getFreshnessStyle,
  getOldestIngredientTimestamp,
  type OptimakinaMarketPrice,
  type SharedState,
} from '../core/carburants';
import { normalizeText } from '../core/codes';
import type { Species } from '../core/types';
import { OPTIMAKINA_DEFINITIONS } from '../data/shared';

interface Props {
  state: SharedState;
  readOnly?: boolean;
  onSetPrice: (
    resultId: string,
    field: keyof OptimakinaMarketPrice,
    value: number | null
  ) => void;
  onTouchRow: (resultId: string) => void;
  onInspectIngredients?: (ingredients: string[], recipeLabel: string) => void;
}

const SPECIES_FILTERS: Array<{ id: 'all' | Species; label: string }> = [
  { id: 'all', label: 'Toutes' },
  { id: 'dragodinde', label: 'Dragodinde' },
  { id: 'muldo', label: 'Muldo' },
  { id: 'volkorne', label: 'Volkorne' },
];

const SPECIES_BADGE: Record<Species, { label: string; cls: string }> = {
  dragodinde: { label: 'DD', cls: 'bg-amber-500/15 text-amber-400 border-amber-500/30' },
  muldo: { label: 'ML', cls: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30' },
  volkorne: { label: 'VK', cls: 'bg-violet-500/15 text-violet-400 border-violet-500/30' },
};

export function OptimakinaPage({
  state,
  readOnly = false,
  onSetPrice,
  onTouchRow,
  onInspectIngredients,
}: Props) {
  const [speciesFilter, setSpeciesFilter] = useState<'all' | Species>('all');
  const [search, setSearch] = useState('');

  const { resourcePrices, resourceTimestamps } = state;
  const marketPrices = state.optimakinaMarketPrices ?? {};
  const fieldTimestamps = state.optimakinaFieldTimestamps ?? {};

  const rows = useMemo(() => {
    const q = normalizeText(search);
    return OPTIMAKINA_DEFINITIONS.filter((def) => {
      if (speciesFilter !== 'all' && def.species !== speciesFilter) return false;
      if (
        q &&
        !normalizeText(`${def.name} g${def.gen} ${def.ingredients.map((i) => i.name).join(' ')}`).includes(q)
      ) {
        return false;
      }
      return true;
    }).map((def) => {
      const key = String(def.resultId);
      const mp = marketPrices[key] ?? { p1: null, p10: null };
      const ts = fieldTimestamps[key] ?? {};
      const craft = computeOptimakinaCraftCost(def, resourcePrices);
      const ingNames = def.ingredients.map((i) => i.name);
      const oldestIng = getOldestIngredientTimestamp(ingNames, resourceTimestamps);

      const unitP1 = mp.p1 && mp.p1 > 0 ? mp.p1 : null;
      const unitP10 = mp.p10 && mp.p10 > 0 ? Math.round(mp.p10 / 10) : null;
      let bestBuy: number | null = null;
      let bestBuyLabel = '';
      if (unitP1 !== null && (unitP10 === null || unitP1 <= unitP10)) {
        bestBuy = unitP1;
        bestBuyLabel = 'x1';
      } else if (unitP10 !== null) {
        bestBuy = unitP10;
        bestBuyLabel = 'x10';
      }

      const craftTotal = craft.total;
      let diff: number | null = null;
      let diffPct: number | null = null;
      if (bestBuy !== null && craftTotal !== null && bestBuy > 0) {
        diff = bestBuy - craftTotal;
        diffPct = (diff / bestBuy) * 100;
      }

      return {
        def,
        key,
        mp,
        ts,
        craft,
        oldestIng,
        bestBuy,
        bestBuyLabel,
        diff,
        diffPct,
      };
    });
  }, [speciesFilter, search, marketPrices, fieldTimestamps, resourcePrices, resourceTimestamps]);

  return (
    <div className="space-y-4">
      <div className="app-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {SPECIES_FILTERS.map((f) => {
            const active = speciesFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setSpeciesFilter(f.id)}
                className="cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium transition"
                style={{
                  backgroundColor: active ? 'var(--sp-soft)' : 'transparent',
                  color: active ? 'var(--sp-text)' : 'var(--text-muted)',
                  border: active ? '1px solid var(--sp-border)' : '1px solid transparent',
                }}
              >
                {f.label}
              </button>
            );
          })}
        </div>

        <label className="relative min-w-[220px] flex-1 sm:max-w-xs">
          <Search
            className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2"
            style={{ color: 'var(--text-muted)' }}
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher Optimakina ou ingrédient…"
            className="w-full rounded-lg border py-1.5 pr-3 pl-8 text-xs focus:outline-none"
            style={{
              backgroundColor: 'var(--surface-2)',
              borderColor: 'var(--border)',
              color: 'var(--text)',
            }}
          />
        </label>
      </div>

      <div className="app-card overflow-hidden rounded-2xl">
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
                <th className="px-3 py-2.5 text-left font-medium">Optimakina</th>
                <th className="px-2 py-2.5 text-center font-medium">Niv.</th>
                <th className="px-2 py-2.5 text-right font-medium">HDV x1 (₭)</th>
                <th className="px-2 py-2.5 text-right font-medium">HDV x10 (₭)</th>
                <th className="px-2 py-2.5 text-right font-medium">Coût Craft</th>
                <th className="px-3 py-2.5 text-right font-medium">Comparaison (Craft vs HDV)</th>
                <th className="px-2 py-2.5 text-center font-medium">MAJ</th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: 'var(--border)' }}>
              {rows.map(({ def, key, mp, ts, craft, oldestIng, bestBuy, bestBuyLabel, diff, diffPct }) => {
                const spBadge = SPECIES_BADGE[def.species];
                const freshP1 = getFreshnessStyle(ts.p1);
                const freshP10 = getFreshnessStyle(ts.p10);
                const freshCraft = getFreshnessStyle(oldestIng.iso);
                const hasAnyMarket = Boolean((mp.p1 && mp.p1 > 0) || (mp.p10 && mp.p10 > 0));
                const ingSummary = def.ingredients.map((i) => `${i.qty}× ${i.name}`).join(', ');

                return (
                  <tr key={key}>
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded border px-1.5 py-0.5 text-[10px] font-bold ${spBadge.cls}`}
                        >
                          {spBadge.label}
                        </span>
                        <span className="rounded bg-white/5 px-1.5 py-0.5 font-mono text-[10px] font-semibold">
                          G{def.gen}
                        </span>
                        <span className="font-medium">{def.name}</span>
                      </div>
                      <div
                        className="mt-0.5 max-w-xs truncate text-[10px]"
                        style={{ color: 'var(--text-faint)' }}
                        title={ingSummary}
                      >
                        {ingSummary}
                      </div>
                    </td>

                    <td className="px-2 py-2 text-center font-mono" style={{ color: 'var(--text-muted)' }}>
                      {def.level}
                    </td>

                    <td className="px-2 py-1.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {mp.p1 && mp.p1 > 0 && (
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: freshP1.dotColor }}
                            title={freshP1.tooltip}
                          />
                        )}
                        <input
                          type="number"
                          min={0}
                          disabled={readOnly}
                          value={mp.p1 ?? ''}
                          placeholder="—"
                          onChange={(e) => {
                            const raw = e.target.value;
                            onSetPrice(key, 'p1', raw === '' ? null : Number(raw));
                          }}
                          className="w-24 rounded border px-2 py-1 text-right text-xs tabular-nums focus:outline-none disabled:opacity-70"
                          style={{
                            backgroundColor: 'var(--surface-2)',
                            borderColor: 'var(--border)',
                            color: 'var(--text)',
                          }}
                        />
                      </div>
                    </td>

                    <td className="px-2 py-1.5 text-right">
                      <div className="inline-flex flex-col items-end">
                        <div className="inline-flex items-center gap-1.5">
                          {mp.p10 && mp.p10 > 0 && (
                            <span
                              className="h-2 w-2 rounded-full"
                              style={{ backgroundColor: freshP10.dotColor }}
                              title={freshP10.tooltip}
                            />
                          )}
                          <input
                            type="number"
                            min={0}
                            disabled={readOnly}
                            value={mp.p10 ?? ''}
                            placeholder="—"
                            onChange={(e) => {
                              const raw = e.target.value;
                              onSetPrice(key, 'p10', raw === '' ? null : Number(raw));
                            }}
                            className="w-24 rounded border px-2 py-1 text-right text-xs tabular-nums focus:outline-none disabled:opacity-70"
                            style={{
                              backgroundColor: 'var(--surface-2)',
                              borderColor: 'var(--border)',
                              color: 'var(--text)',
                            }}
                          />
                        </div>
                        {mp.p10 && mp.p10 > 0 && (
                          <span className="text-[10px] tabular-nums" style={{ color: 'var(--text-faint)' }}>
                            {formatKamas(Math.round(mp.p10 / 10))} ₭/u
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="px-2 py-2 text-right">
                      {craft.total !== null ? (
                        <button
                          type="button"
                          onClick={() =>
                            onInspectIngredients?.(
                              def.ingredients.map((i) => i.name),
                              def.name
                            )
                          }
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded px-1.5 py-0.5 font-semibold tabular-nums transition hover:bg-white/5"
                          title={`Voir les ${def.ingredients.length} ingrédients (${freshCraft.tooltip})`}
                        >
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: freshCraft.dotColor }}
                          />
                          {formatKamas(craft.total)} ₭
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            onInspectIngredients?.(
                              def.ingredients.map((i) => i.name),
                              def.name
                            )
                          }
                          className="cursor-pointer rounded px-1.5 py-0.5 text-[11px] text-amber-400 underline-offset-2 hover:underline"
                          title={`Manquant : ${craft.missing.join(', ')}`}
                        >
                          {craft.missing.length} manquant{craft.missing.length > 1 ? 's' : ''}
                        </button>
                      )}
                    </td>

                    <td className="px-3 py-2 text-right tabular-nums">
                      {diff !== null && diffPct !== null && bestBuy !== null ? (
                        <div className="inline-flex flex-col items-end">
                          <span
                            className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                              diff > 0
                                ? 'bg-emerald-500/15 text-emerald-400'
                                : diff < 0
                                  ? 'bg-rose-500/15 text-rose-400'
                                  : 'bg-slate-500/15 text-slate-300'
                            }`}
                          >
                            {diff > 0
                              ? `Craft +rentable (${formatKamas(diff)} ₭ / ${diffPct.toFixed(0)}%)`
                              : diff < 0
                                ? `HDV ${bestBuyLabel} -cher (${formatKamas(Math.abs(diff))} ₭)`
                                : 'Équivalent'}
                          </span>
                          <span className="mt-0.5 text-[10px]" style={{ color: 'var(--text-faint)' }}>
                            Meilleur HDV ({bestBuyLabel}) : {formatKamas(bestBuy)} ₭
                          </span>
                        </div>
                      ) : (
                        <span style={{ color: 'var(--text-faint)' }}>—</span>
                      )}
                    </td>

                    <td className="px-2 py-2 text-center">
                      {!readOnly && hasAnyMarket ? (
                        <button
                          type="button"
                          onClick={() => onTouchRow(key)}
                          title={`Valider le prix actuel (MAJ ${formatShortTimestamp(ts.p1 ?? ts.p10)})`}
                          className="inline-flex cursor-pointer items-center justify-center rounded-md border p-1 transition hover:bg-emerald-500/15 hover:text-emerald-400"
                          style={{
                            borderColor: 'var(--border)',
                            color: 'var(--text-muted)',
                          }}
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                      ) : (
                        <span style={{ color: 'var(--text-faint)' }}>—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

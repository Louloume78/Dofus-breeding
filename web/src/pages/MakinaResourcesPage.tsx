import { useMemo, useState } from 'react';
import { Check, Search, X } from 'lucide-react';
import {
  computeOptimakinaCraftCost,
  formatKamas,
  formatShortTimestamp,
  getFreshnessStyle,
  getOldestIngredientTimestamp,
  type SharedState,
} from '../core/carburants';
import { normalizeText } from '../core/codes';
import type { Species } from '../core/types';
import { MAKINA_RESOURCE_DEFINITIONS, OPTIMAKINA_DEFINITIONS } from '../data/shared';

const SPECIES_FILTERS: Array<{ id: 'all' | Species; label: string }> = [
  { id: 'all', label: 'Toutes' },
  { id: 'dragodinde', label: 'DD' },
  { id: 'muldo', label: 'ML' },
  { id: 'volkorne', label: 'VK' },
];

const RESOURCE_SPECIES_MAP: Map<string, Set<Species>> = (() => {
  const map = new Map<string, Set<Species>>();
  for (const def of OPTIMAKINA_DEFINITIONS) {
    for (const ing of def.ingredients) {
      let set = map.get(ing.name);
      if (!set) {
        set = new Set<Species>();
        map.set(ing.name, set);
      }
      set.add(def.species);
    }
  }
  return map;
})();

interface Props {
  state: SharedState;
  readOnly?: boolean;
  onSetResourcePrice: (name: string, price: number) => void;
  onTouchResource: (name: string) => void;
  recipeFilter?: { label: string; ingredients: string[] } | null;
  onClearRecipeFilter?: () => void;
}

export function MakinaResourcesPage({
  state,
  readOnly = false,
  onSetResourcePrice,
  onTouchResource,
  recipeFilter = null,
  onClearRecipeFilter,
}: Props) {
  const [view, setView] = useState<'base' | 'recipes'>('base');
  const [speciesFilter, setSpeciesFilter] = useState<'all' | Species>('all');
  const [search, setSearch] = useState('');
  const [onlyMissing, setOnlyMissing] = useState(false);

  const query = normalizeText(search);
  const recipeIngredientSet = useMemo(
    () => (recipeFilter ? new Set(recipeFilter.ingredients) : null),
    [recipeFilter]
  );

  const filteredResources = useMemo(() => {
    return MAKINA_RESOURCE_DEFINITIONS.filter((r) => {
      if (speciesFilter !== 'all' && !RESOURCE_SPECIES_MAP.get(r.name)?.has(speciesFilter)) {
        return false;
      }
      if (recipeIngredientSet && !recipeIngredientSet.has(r.name)) return false;
      const price = state.resourcePrices[r.name] ?? 0;
      if (onlyMissing && price > 0) return false;
      if (query && !normalizeText(r.name).includes(query)) return false;
      return true;
    });
  }, [speciesFilter, onlyMissing, query, state.resourcePrices, recipeIngredientSet]);

  const filteredRecipes = useMemo(() => {
    return OPTIMAKINA_DEFINITIONS.filter((def) => {
      if (speciesFilter !== 'all' && def.species !== speciesFilter) return false;
      const cost = computeOptimakinaCraftCost(def, state.resourcePrices);
      if (onlyMissing && cost.total !== null) return false;
      if (
        query &&
        !normalizeText(`${def.name} ${def.ingredients.map((i) => i.name).join(' ')}`).includes(query)
      ) {
        return false;
      }
      return true;
    });
  }, [speciesFilter, onlyMissing, query, state.resourcePrices]);

  return (
    <div className="space-y-4">
      {recipeFilter && (
        <div
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs"
          style={{
            backgroundColor: 'var(--sp-soft)',
            borderColor: 'var(--sp-border)',
            color: 'var(--sp-text)',
          }}
        >
          <span>
            Filtré sur les ingrédients de la recette : <strong>{recipeFilter.label}</strong> (
            {recipeFilter.ingredients.length} ingrédients)
          </span>
          {onClearRecipeFilter && (
            <button
              type="button"
              onClick={onClearRecipeFilter}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition hover:opacity-85"
              style={{
                backgroundColor: 'var(--surface)',
                borderColor: 'var(--sp-border)',
                color: 'var(--text)',
              }}
            >
              <X className="h-3.5 w-3.5" />
              Afficher tout
            </button>
          )}
        </div>
      )}

      <div className="app-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setView('base')}
            className="cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium transition"
            style={{
              backgroundColor: view === 'base' ? 'var(--sp-soft)' : 'transparent',
              color: view === 'base' ? 'var(--sp-text)' : 'var(--text-muted)',
            }}
          >
            Ressources Optimakina ({MAKINA_RESOURCE_DEFINITIONS.length})
          </button>
          <button
            type="button"
            onClick={() => setView('recipes')}
            className="cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium transition"
            style={{
              backgroundColor: view === 'recipes' ? 'var(--sp-soft)' : 'transparent',
              color: view === 'recipes' ? 'var(--sp-text)' : 'var(--text-muted)',
            }}
          >
            Recettes Optimakina ({OPTIMAKINA_DEFINITIONS.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-lg border p-0.5" style={{ borderColor: 'var(--border)' }}>
            {SPECIES_FILTERS.map((f) => {
              const active = speciesFilter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setSpeciesFilter(f.id)}
                  className="cursor-pointer rounded-md px-2 py-1 text-xs font-medium transition"
                  style={{
                    backgroundColor: active ? 'var(--sp-soft)' : 'transparent',
                    color: active ? 'var(--sp-text)' : 'var(--text-muted)',
                  }}
                >
                  {f.label}
                </button>
              );
            })}
          </div>

          <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs">
            <input
              type="checkbox"
              checked={onlyMissing}
              onChange={(e) => setOnlyMissing(e.target.checked)}
              className="rounded"
            />
            <span style={{ color: 'var(--text-muted)' }}>Prix manquants</span>
          </label>

          <label className="relative min-w-[200px]">
            <Search
              className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2"
              style={{ color: 'var(--text-muted)' }}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher…"
              className="w-full rounded-lg border py-1.5 pr-3 pl-8 text-xs focus:outline-none"
              style={{
                backgroundColor: 'var(--surface-2)',
                borderColor: 'var(--border)',
                color: 'var(--text)',
              }}
            />
          </label>
        </div>
      </div>

      {view === 'base' ? (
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
                  <th className="px-3 py-2.5 text-left font-medium">Ressource</th>
                  <th className="px-2 py-2.5 text-center font-medium">Niv. min</th>
                  <th className="px-2 py-2.5 text-right font-medium">Prix unitaire (₭)</th>
                  <th className="px-3 py-2.5 text-right font-medium">MAJ</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--border)' }}>
                {filteredResources.map((r) => {
                  const price = state.resourcePrices[r.name] ?? 0;
                  const iso = state.resourceTimestamps[r.name];
                  const fresh = getFreshnessStyle(iso);
                  return (
                    <tr key={r.name}>
                      <td className="px-3 py-2 font-medium">{r.name}</td>
                      <td className="px-2 py-2 text-center font-mono" style={{ color: 'var(--text-muted)' }}>
                        {r.craftLvl}
                      </td>
                      <td className="px-2 py-1.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {price > 0 && (
                            <span
                              className="h-2 w-2 rounded-full"
                              style={{ backgroundColor: fresh.dotColor }}
                              title={fresh.tooltip}
                            />
                          )}
                          <input
                            type="number"
                            min={0}
                            disabled={readOnly}
                            value={price || ''}
                            placeholder="0"
                            onChange={(e) => onSetResourcePrice(r.name, Number(e.target.value) || 0)}
                            className="w-28 rounded border px-2 py-1 text-right text-xs tabular-nums focus:outline-none disabled:opacity-70"
                            style={{
                              backgroundColor: 'var(--surface-2)',
                              borderColor: 'var(--border)',
                              color: 'var(--text)',
                            }}
                          />
                        </div>
                      </td>
                      <td className="px-3 py-2 text-right">
                        <div className="inline-flex items-center gap-2">
                          <span className="text-[11px]" style={{ color: 'var(--text-faint)' }}>
                            {formatShortTimestamp(iso)}
                          </span>
                          {!readOnly && price > 0 && (
                            <button
                              type="button"
                              onClick={() => onTouchResource(r.name)}
                              title="Confirmer le prix actuel"
                              className="inline-flex cursor-pointer items-center justify-center rounded border p-1 transition hover:bg-emerald-500/15 hover:text-emerald-400"
                              style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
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
                  <th className="px-2 py-2.5 text-left font-medium">Ingrédients</th>
                  <th className="px-3 py-2.5 text-right font-medium">Coût Craft</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--border)' }}>
                {filteredRecipes.map((def) => {
                  const cost = computeOptimakinaCraftCost(def, state.resourcePrices);
                  const oldest = getOldestIngredientTimestamp(
                    def.ingredients.map((i) => i.name),
                    state.resourceTimestamps
                  );
                  const fresh = getFreshnessStyle(oldest.iso);
                  return (
                    <tr key={def.resultId}>
                      <td className="px-3 py-2 font-medium">{def.name}</td>
                      <td className="px-2 py-2" style={{ color: 'var(--text-muted)' }}>
                        {def.ingredients.map((i) => `${i.qty}× ${i.name}`).join(' · ')}
                      </td>
                      <td className="px-3 py-2 text-right font-semibold tabular-nums">
                        {cost.total !== null ? (
                          <span className="inline-flex items-center gap-1.5" title={fresh.tooltip}>
                            <span
                              className="h-2 w-2 rounded-full"
                              style={{ backgroundColor: fresh.dotColor }}
                            />
                            {formatKamas(cost.total)} ₭
                          </span>
                        ) : (
                          <span className="text-amber-400">
                            {cost.missing.length} manquant{cost.missing.length > 1 ? 's' : ''}
                          </span>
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
    </div>
  );
}

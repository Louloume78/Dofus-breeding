import { useMemo, useState } from 'react';
import { Check, Search, X } from 'lucide-react';
import {
  computeCraftCost,
  formatKamas,
  FUEL_EFFECTS,
  getFreshnessStyle,
  getOldestIngredientTimestamp,
  type SharedState,
} from '../core/carburants';
import { normalizeText } from '../core/codes';
import { FUEL_DEFINITIONS, RESOURCE_DEFINITIONS } from '../data/shared';

interface Props {
  state: SharedState;
  readOnly?: boolean;
  onSetResourcePrice: (name: string, price: number) => void;
  onTouchResource: (name: string) => void;
  recipeFilter?: { label: string; ingredients: string[] } | null;
  onClearRecipeFilter?: () => void;
}

export function ResourcesPage({
  state,
  readOnly = false,
  onSetResourcePrice,
  onTouchResource,
  recipeFilter = null,
  onClearRecipeFilter,
}: Props) {
  const [view, setView] = useState<'base' | 'recipes'>('base');
  const [search, setSearch] = useState('');
  const [effectFilter, setEffectFilter] = useState<string>('all');
  const [onlyMissing, setOnlyMissing] = useState(false);
  const [sortBy, setSortBy] = useState<
    'effect-alpha' | 'alpha' | 'lvl-asc' | 'lvl-desc' | 'price-desc' | 'oldest'
  >('effect-alpha');

  const query = normalizeText(search);
  const recipeIngredientSet = useMemo(
    () => (recipeFilter ? new Set(recipeFilter.ingredients) : null),
    [recipeFilter]
  );

  const filteredResources = useMemo(() => {
    const list = RESOURCE_DEFINITIONS.filter((r) => {
      if (recipeIngredientSet && !recipeIngredientSet.has(r.name)) return false;
      if (!recipeIngredientSet && effectFilter !== 'all' && r.effect !== effectFilter) return false;
      const price = state.resourcePrices[r.name] ?? 0;
      if (onlyMissing && price > 0) return false;
      if (query && !normalizeText(r.name).includes(query)) return false;
      return true;
    });
    return [...list].sort((a, b) => {
      switch (sortBy) {
        case 'effect-alpha':
          return a.effect.localeCompare(b.effect, 'fr') || a.name.localeCompare(b.name, 'fr');
        case 'alpha':
          return a.name.localeCompare(b.name, 'fr');
        case 'lvl-asc':
          return a.craftLvl - b.craftLvl || a.name.localeCompare(b.name, 'fr');
        case 'lvl-desc':
          return b.craftLvl - a.craftLvl || a.name.localeCompare(b.name, 'fr');
        case 'price-desc':
          return (
            (state.resourcePrices[b.name] ?? 0) - (state.resourcePrices[a.name] ?? 0) ||
            a.name.localeCompare(b.name, 'fr')
          );
        case 'oldest': {
          const ta = state.resourceTimestamps[a.name]
            ? new Date(state.resourceTimestamps[a.name]).getTime()
            : 0;
          const tb = state.resourceTimestamps[b.name]
            ? new Date(state.resourceTimestamps[b.name]).getTime()
            : 0;
          return ta - tb || a.name.localeCompare(b.name, 'fr');
        }
        default:
          return 0;
      }
    });
  }, [effectFilter, onlyMissing, query, state.resourcePrices, state.resourceTimestamps, recipeIngredientSet, sortBy]);

  const filteredRecipes = useMemo(() => {
    return FUEL_DEFINITIONS.filter((f) => {
      if (effectFilter !== 'all' && f.effect !== effectFilter) return false;
      const cost = computeCraftCost(f, state.resourcePrices);
      if (onlyMissing && cost.total !== null) return false;
      if (
        query &&
        !normalizeText(`${f.size} ${f.tier} ${f.effect} ${f.job} ${f.ingredients.join(' ')}`)
          .includes(query)
      ) {
        return false;
      }
      return true;
    });
  }, [effectFilter, onlyMissing, query, state.resourcePrices]);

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
            Filtré sur les ingrédients de la recette :{' '}
            <strong>{recipeFilter.label}</strong> ({recipeFilter.ingredients.length} ingrédients)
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
            className="rounded-lg px-3 py-1.5 text-xs font-medium transition"
            style={{
              backgroundColor: view === 'base' ? 'var(--sp-soft)' : 'transparent',
              color: view === 'base' ? 'var(--sp-text)' : 'var(--text-muted)',
            }}
          >
            Base ressources ({RESOURCE_DEFINITIONS.length})
          </button>
          <button
            type="button"
            onClick={() => setView('recipes')}
            className="rounded-lg px-3 py-1.5 text-xs font-medium transition"
            style={{
              backgroundColor: view === 'recipes' ? 'var(--sp-soft)' : 'transparent',
              color: view === 'recipes' ? 'var(--sp-text)' : 'var(--text-muted)',
            }}
          >
            Recettes carburants ({FUEL_DEFINITIONS.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={effectFilter}
            onChange={(e) => setEffectFilter(e.target.value)}
            className="rounded-lg border px-2.5 py-1.5 text-xs focus:outline-none"
            style={{
              backgroundColor: 'var(--surface-2)',
              borderColor: 'var(--border)',
              color: 'var(--text)',
            }}
          >
            <option value="all">Tous les effets</option>
            {FUEL_EFFECTS.map((ef) => (
              <option key={ef} value={ef}>
                {ef}
              </option>
            ))}
          </select>

          {view === 'base' && (
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="rounded-lg border px-2.5 py-1.5 text-xs focus:outline-none"
              style={{
                backgroundColor: 'var(--surface-2)',
                borderColor: 'var(--border)',
                color: 'var(--text)',
              }}
              aria-label="Trier les ressources"
            >
              <option value="effect-alpha">Tri : Famille puis A→Z</option>
              <option value="alpha">Tri : A→Z</option>
              <option value="lvl-asc">Tri : Niv craft ↑</option>
              <option value="lvl-desc">Tri : Niv craft ↓</option>
              <option value="price-desc">Tri : Prix ↓</option>
              <option value="oldest">Tri : Plus anciens</option>
            </select>
          )}

          <label
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs"
            style={{
              backgroundColor: onlyMissing ? 'var(--sp-soft)' : 'var(--surface-2)',
              borderColor: onlyMissing ? 'var(--sp-border)' : 'var(--border)',
              color: onlyMissing ? 'var(--sp-text)' : 'var(--text-muted)',
            }}
          >
            <input
              type="checkbox"
              checked={onlyMissing}
              onChange={(e) => setOnlyMissing(e.target.checked)}
              className="accent-emerald-500"
            />
            Prix manquants
          </label>

          <div className="relative">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2"
              style={{ color: 'var(--text-faint)' }}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher…"
              className="w-44 rounded-lg border py-1.5 pl-8 pr-2.5 text-xs focus:outline-none sm:w-56"
              style={{
                backgroundColor: 'var(--surface-2)',
                borderColor: 'var(--border)',
                color: 'var(--text)',
              }}
            />
          </div>
        </div>
      </div>

      {view === 'base' ? (
        <div className="app-card overflow-hidden rounded-2xl">
          <div
            className="flex items-center justify-between border-b px-4 py-2.5 text-xs"
            style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
          >
            <span>
              Modifier un prix met à jour immédiatement le <strong style={{ color: 'var(--text)' }}>Prix Craft x1</strong> dans <em>Prix Carburants</em>.
            </span>
            <span className="tabular-nums">{filteredResources.length} lignes</span>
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
                  <th className="px-3 py-2 text-left font-medium">Ressource</th>
                  <th className="px-3 py-2 text-left font-medium">Effet</th>
                  <th className="px-3 py-2 text-right font-medium">Niv craft</th>
                  <th className="px-3 py-2 text-right font-medium">Prix unitaire (₭)</th>
                  <th className="px-3 py-2 text-right font-medium">Actualisé</th>
                  {!readOnly && (
                    <th className="px-2 py-2 text-center font-medium" title="Confirmer comme vérifié">
                      OK
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--border)' }}>
                {filteredResources.map((res) => {
                  const price = state.resourcePrices[res.name] ?? 0;
                  const fresh = getFreshnessStyle(state.resourceTimestamps[res.name], Date.now(), 'resource');
                  return (
                    <tr key={res.name}>
                      <td className="px-3 py-2 font-medium">{res.name}</td>
                      <td className="px-3 py-2" style={{ color: 'var(--text-muted)' }}>
                        {res.effect}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">{res.craftLvl}</td>
                      <td className="px-3 py-1.5 text-right">
                        <input
                          type="number"
                          min={0}
                          disabled={readOnly}
                          title={fresh.tooltip}
                          value={price}
                          onChange={(e) => onSetResourcePrice(res.name, Number(e.target.value) || 0)}
                          className="w-24 rounded border px-2 py-1 text-right text-xs tabular-nums focus:outline-none disabled:opacity-70"
                          style={{
                            backgroundColor: price <= 0 ? 'rgba(244,63,94,0.1)' : fresh.backgroundColor,
                            borderColor: price <= 0 ? 'rgba(244,63,94,0.5)' : fresh.borderColor,
                            color: 'var(--text)',
                          }}
                        />
                      </td>
                      <td
                        className="whitespace-nowrap px-3 py-2 text-right text-[11px] tabular-nums"
                        style={{ color: 'var(--text-muted)' }}
                        title={fresh.tooltip}
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <span
                            className="h-1.5 w-1.5 rounded-full"
                            style={{ backgroundColor: fresh.dotColor }}
                          />
                          {fresh.label}
                        </span>
                      </td>
                      {!readOnly && (
                        <td className="px-2 py-1.5 text-center">
                          <button
                            type="button"
                            disabled={price <= 0}
                            onClick={() => onTouchResource(res.name)}
                            title="Marquer ce prix comme vérifié maintenant"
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
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="app-card overflow-hidden rounded-2xl">
          <div
            className="flex items-center justify-between border-b px-4 py-2.5 text-xs"
            style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
          >
            <span>Coût total recalculé en direct selon la base de ressources</span>
            <span className="tabular-nums">{filteredRecipes.length} recettes</span>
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
                  <th className="px-3 py-2 text-left font-medium">Carburant</th>
                  <th className="px-2 py-2 text-left font-medium">Effet</th>
                  <th className="px-2 py-2 text-left font-medium">Métier</th>
                  <th className="px-2 py-2 text-right font-medium">Craft / Récolte</th>
                  <th className="px-3 py-2 text-left font-medium">Ingrédients</th>
                  <th className="px-3 py-2 text-right font-medium">Total craft</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--border)' }}>
                {filteredRecipes.map((f) => {
                  const { total, missing } = computeCraftCost(f, state.resourcePrices);
                  const oldestIng = getOldestIngredientTimestamp(
                    f.ingredients,
                    state.resourceTimestamps
                  );
                  const totalFresh = getFreshnessStyle(oldestIng.iso, Date.now(), 'resource');
                  return (
                    <tr key={f.id}>
                      <td className="whitespace-nowrap px-3 py-2 font-medium">
                        {f.size} {f.tier}
                      </td>
                      <td className="whitespace-nowrap px-2 py-2" style={{ color: 'var(--text-muted)' }}>
                        {f.effect}
                      </td>
                      <td className="whitespace-nowrap px-2 py-2" style={{ color: 'var(--text-muted)' }}>
                        {f.job}
                      </td>
                      <td className="whitespace-nowrap px-2 py-2 text-right tabular-nums">
                        {f.level} / {f.harvestLevel}
                      </td>
                      <td className="px-3 py-2" style={{ color: 'var(--text-muted)' }}>
                        <div className="flex flex-wrap gap-1">
                          {f.ingredients.map((ing) => {
                            const p = state.resourcePrices[ing] ?? 0;
                            const ingFresh = getFreshnessStyle(state.resourceTimestamps[ing], Date.now(), 'resource');
                            return (
                              <span
                                key={ing}
                                title={ingFresh.tooltip}
                                className="inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[11px]"
                                style={{
                                  backgroundColor:
                                    p > 0 ? ingFresh.backgroundColor : 'rgba(244,63,94,0.1)',
                                  borderColor:
                                    p > 0 ? ingFresh.borderColor : 'rgba(244,63,94,0.45)',
                                }}
                              >
                                <span
                                  className="h-1.5 w-1.5 rounded-full"
                                  style={{ backgroundColor: ingFresh.dotColor }}
                                />
                                {ing} ({formatKamas(p)} ₭)
                              </span>
                            );
                          })}
                        </div>
                      </td>
                      <td
                        className="whitespace-nowrap px-3 py-2 text-right font-semibold tabular-nums"
                        title={
                          oldestIng.ingredient
                            ? `Ingrédient le plus ancien : ${oldestIng.ingredient} (${totalFresh.label})`
                            : undefined
                        }
                      >
                        {total !== null ? (
                          <span className="inline-flex items-center justify-end gap-1.5">
                            <span
                              className="h-1.5 w-1.5 rounded-full"
                              style={{ backgroundColor: totalFresh.dotColor }}
                            />
                            {formatKamas(total)} ₭
                          </span>
                        ) : (
                          <span
                            className="text-rose-400"
                            title={`Prix manquant : ${missing.join(', ')}`}
                          >
                            Incomplet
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

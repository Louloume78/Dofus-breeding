import {
  computeCraftCost,
  type FuelDefinition,
  type FuelMarketPrice,
  type FuelTier,
} from './carburants';
import type { Species } from './types';

export const EXTRACTION_RESOURCE_BY_SPECIES: Record<Species, string> = {
  dragodinde: 'Neurone de dragodinde',
  muldo: 'Ambre de muldo',
  volkorne: 'Corne de volkorne',
};

export const EXTRACTION_RESOURCES: ReadonlyArray<{ species: Species; name: string; label: string }> = [
  { species: 'dragodinde', name: 'Neurone de dragodinde', label: 'Dragodinde' },
  { species: 'muldo', name: 'Ambre de muldo', label: 'Muldo' },
  { species: 'volkorne', name: 'Corne de volkorne', label: 'Volkorne' },
];

export const XP_LEVEL_200_POINTS = 867_000;
export const XP_RECHARGE_PROFILE = {
  t1: 20_000,
  t2: 60_000,
  t3: 40_000,
} as const;
export const XP_RECHARGE_TOTAL_POINTS =
  XP_RECHARGE_PROFILE.t1 + XP_RECHARGE_PROFILE.t2 + XP_RECHARGE_PROFILE.t3; // 120 000 pts
export const XP_CYCLE_MOUNTS_PER_ENCLOS = 10;

export function computeExtractionValue(
  species: Species,
  gen: number,
  resourcePrices: Record<string, number>
): number | null {
  const resName = EXTRACTION_RESOURCE_BY_SPECIES[species];
  const unitPrice = resourcePrices[resName];
  if (typeof unitPrice !== 'number' || !Number.isFinite(unitPrice) || unitPrice <= 0) {
    return null;
  }
  return Math.round(gen * unitPrice);
}

export interface XpTierCostEstimate {
  tier: FuelTier;
  points: number;
  bestCostPerPoint: number | null;
  bestLabel: string | null;
  cost: number | null;
}

export interface XpCycleEstimate {
  totalPoints: number;
  recharges: number;
  durationSec: number;
  durationDays: number;
  tiers: {
    t1: XpTierCostEstimate;
    t2: XpTierCostEstimate;
    t3: XpTierCostEstimate;
  };
  costEnclos: number | null;
  costPerMount: number | null;
}

function bestCostPerPointForTier(
  tier: FuelTier,
  fuels: FuelDefinition[],
  marketPrices: Record<string, FuelMarketPrice>,
  resourcePrices: Record<string, number>,
  breederLevel: number
): { costPerPoint: number | null; label: string | null } {
  let bestCpp = Infinity;
  let bestLabel: string | null = null;

  for (const fuel of fuels) {
    if (fuel.effect !== 'Expérience' || fuel.tier !== tier || fuel.qty <= 0) continue;
    const p = marketPrices[fuel.id];
    const check = (price: number | null | undefined, qty: number, label: string) => {
      if (price && price > 0 && qty > 0) {
        const cpp = price / qty;
        if (cpp < bestCpp) {
          bestCpp = cpp;
          bestLabel = label;
        }
      }
    };
    if (p) {
      check(p.p1, fuel.qty, `${fuel.size} ${fuel.tier} (x1)`);
      check(p.p10, fuel.qty * 10, `${fuel.size} ${fuel.tier} (x10)`);
      check(p.p100, fuel.qty * 100, `${fuel.size} ${fuel.tier} (x100)`);
      check(p.p1000, fuel.qty * 1000, `${fuel.size} ${fuel.tier} (x1000)`);
    }
    if (fuel.level <= breederLevel) {
      const { total: craftCost } = computeCraftCost(fuel, resourcePrices);
      check(craftCost, fuel.qty, `${fuel.size} ${fuel.tier} (craft)`);
    }
  }

  return Number.isFinite(bestCpp)
    ? { costPerPoint: bestCpp, label: bestLabel }
    : { costPerPoint: null, label: null };
}

export function computeXpCycleEstimate(
  fuels: FuelDefinition[],
  marketPrices: Record<string, FuelMarketPrice>,
  resourcePrices: Record<string, number>,
  breederLevel: number
): XpCycleEstimate {
  const recharges = XP_LEVEL_200_POINTS / XP_RECHARGE_TOTAL_POINTS;
  const t1Pts = Math.round(recharges * XP_RECHARGE_PROFILE.t1); // 144 500
  const t2Pts = Math.round(recharges * XP_RECHARGE_PROFILE.t2); // 433 500
  const t3Pts = Math.round(recharges * XP_RECHARGE_PROFILE.t3); // 289 000

  const durationSec = Math.round(t1Pts / 1 + t2Pts / 2 + t3Pts / 3);
  const durationDays = durationSec / 86_400;

  const t1Best = bestCostPerPointForTier('Extrait', fuels, marketPrices, resourcePrices, breederLevel);
  const t2Best = bestCostPerPointForTier('Philtre', fuels, marketPrices, resourcePrices, breederLevel);
  const t3Best = bestCostPerPointForTier('Potion', fuels, marketPrices, resourcePrices, breederLevel);

  const t1Cost = t1Best.costPerPoint !== null ? t1Pts * t1Best.costPerPoint : null;
  const t2Cost = t2Best.costPerPoint !== null ? t2Pts * t2Best.costPerPoint : null;
  const t3Cost = t3Best.costPerPoint !== null ? t3Pts * t3Best.costPerPoint : null;

  const allComplete = t1Cost !== null && t2Cost !== null && t3Cost !== null;
  const costEnclos = allComplete ? Math.round(t1Cost + t2Cost + t3Cost) : null;
  const costPerMount = costEnclos !== null ? Math.round(costEnclos / XP_CYCLE_MOUNTS_PER_ENCLOS) : null;

  return {
    totalPoints: XP_LEVEL_200_POINTS,
    recharges,
    durationSec,
    durationDays,
    tiers: {
      t1: {
        tier: 'Extrait',
        points: t1Pts,
        bestCostPerPoint: t1Best.costPerPoint,
        bestLabel: t1Best.label,
        cost: t1Cost !== null ? Math.round(t1Cost) : null,
      },
      t2: {
        tier: 'Philtre',
        points: t2Pts,
        bestCostPerPoint: t2Best.costPerPoint,
        bestLabel: t2Best.label,
        cost: t2Cost !== null ? Math.round(t2Cost) : null,
      },
      t3: {
        tier: 'Potion',
        points: t3Pts,
        bestCostPerPoint: t3Best.costPerPoint,
        bestLabel: t3Best.label,
        cost: t3Cost !== null ? Math.round(t3Cost) : null,
      },
    },
    costEnclos,
    costPerMount,
  };
}

export function formatCycleDuration(durationSec: number): string {
  const s = Math.max(0, Math.round(durationSec));
  const d = Math.floor(s / 86_400);
  const h = Math.floor((s % 86_400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (d > 0) return `${d}j ${h}h ${String(m).padStart(2, '0')}min`;
  return `${h}h ${String(m).padStart(2, '0')}min`;
}

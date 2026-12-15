import type { ProfileId } from './profiles';

export type FuelEffect =
  | 'Maturité'
  | 'Sérénité +'
  | 'Sérénité -'
  | 'Endurance'
  | 'Amour'
  | 'Expérience';

export const FUEL_EFFECTS: readonly FuelEffect[] = [
  'Maturité',
  'Sérénité +',
  'Sérénité -',
  'Endurance',
  'Amour',
  'Expérience',
];

export type FuelTier = 'Extrait' | 'Philtre' | 'Potion' | 'Élixir';
export type FuelPurchaseMode = 'x1' | 'x10' | 'x100' | 'x1000' | 'CRAFT';

export interface FuelDefinition {
  id: string;
  tier: FuelTier;
  size: string;
  effect: FuelEffect;
  qty: number;
  level: number;
  maximum: number;
  job: string;
  harvestLevel: number;
  ingredients: string[];
}

export interface FuelMarketPrice {
  p1: number | null;
  p10: number | null;
  p100: number | null;
  p1000: number | null;
}

export interface ResourceEntry {
  name: string;
  effect: string;
  craftLvl: number;
  price: number;
}

export type ProfessionCategory = 'Récolte' | 'Artisanat' | 'Forgemagie';

export interface ProfessionEntry {
  name: string;
  type: ProfessionCategory;
  vincent: number;
  louis: number;
}

export interface XpLevelPoint {
  level: number;
  xp: number;
}

export interface FuelSettings {
  budget: number;
  requiredTier: number; // 0 = all, 1 = >0, 2 = >50, 3 = >100, 4 = >150
  selectedEffect: FuelEffect;
  breederProfile: ProfileId | 'max' | 'override';
  breederOverride: number;
}

export interface InventoryGridState {
  t1: number[][]; // 5 sizes x 6 item types
  t2: number[][]; // 5 sizes x 6 item types
}

export interface SharedState {
  version: 1;
  resourcePrices: Record<string, number>;
  resourceTimestamps: Record<string, string>;
  fuelMarketPrices: Record<string, FuelMarketPrice>;
  fuelFieldTimestamps: Record<string, Partial<Record<keyof FuelMarketPrice, string>>>;
  effectTimestamps: Partial<Record<FuelEffect, string>>;
  fuelSettings: FuelSettings;
  characterLevels: Record<ProfileId, number>;
  professions: ProfessionEntry[];
  inventories: Record<ProfileId, InventoryGridState>;
}

export const BREEDING_ITEMS = [
  'Baffeur',
  'Caresseur',
  'Foudroyeur',
  'Abreuvoir',
  'Dragofesse',
  'Mangeoire',
] as const;

export const BREEDING_SIZES = [
  { label: 'Mini', weight: 1, pts: 2 },
  { label: 'Petit', weight: 2, pts: 4 },
  { label: 'Normal', weight: 3, pts: 6 },
  { label: 'Grand', weight: 4, pts: 8 },
  { label: 'Gigantesque', weight: 5, pts: 10 },
] as const;

export const T1_THRESHOLD = 200;
export const T2_THRESHOLD = 100;

export function effectToItemIndex(effect: FuelEffect): number {
  switch (effect) {
    case 'Sérénité -':
      return 0; // Baffeur
    case 'Sérénité +':
      return 1; // Caresseur
    case 'Endurance':
      return 2; // Foudroyeur
    case 'Maturité':
      return 3; // Abreuvoir
    case 'Amour':
      return 4; // Dragofesse
    case 'Expérience':
      return 5; // Mangeoire
  }
}

export function fuelSizeToRowIndex(size: string): number {
  if (size === 'Minuscule') return 0;
  if (size === 'Petit') return 1;
  if (size === 'Grand') return 3;
  if (size === 'Gigantesque') return 4;
  return 2;
}

export function suggestInventorySeries(tier: FuelTier): 't1' | 't2' {
  return tier === 'Extrait' || tier === 'Philtre' ? 't1' : 't2';
}

export function computeCraftCost(
  fuel: FuelDefinition,
  resourcePrices: Record<string, number>
): { total: number | null; missing: string[] } {
  if (fuel.ingredients.length === 0) {
    return { total: null, missing: [] };
  }
  let sum = 0;
  const missing: string[] = [];
  for (const ing of fuel.ingredients) {
    const p = resourcePrices[ing];
    if (!p || p <= 0) {
      missing.push(ing);
    } else {
      sum += p;
    }
  }
  return { total: missing.length > 0 ? null : sum, missing };
}

export interface FuelCandidate {
  mode: FuelPurchaseMode;
  qty: number;
  price: number;
  ratio: number; // qty / kamas
}

export interface EvaluatedFuel {
  fuel: FuelDefinition;
  prices: FuelMarketPrice;
  craftCost: number | null;
  missingIngredients: string[];
  canCraftByLevel: boolean;
  best: FuelCandidate | null;
  bestMarketOnly: FuelCandidate | null;
  craftRatioVsMarket: number | null;
  eligible: boolean;
}

export function evaluateFuels(
  fuels: FuelDefinition[],
  marketPrices: Record<string, FuelMarketPrice>,
  resourcePrices: Record<string, number>,
  settings: FuelSettings,
  breederLevel: number
): {
  rows: EvaluatedFuel[];
  top: EvaluatedFuel | null;
  second: EvaluatedFuel | null;
  maxPrice: number | null;
  profitIfCraft: number | null;
} {
  const minLevel = settings.requiredTier > 0 ? (settings.requiredTier - 1) * 50 : 0;
  const budget = Math.max(0, settings.budget || 0);

  const rows: EvaluatedFuel[] = fuels
    .filter((f) => f.effect === settings.selectedEffect)
    .map((fuel) => {
      const prices: FuelMarketPrice = marketPrices[fuel.id] ?? {
        p1: null,
        p10: null,
        p100: null,
        p1000: null,
      };
      const { total: craftCost, missing: missingIngredients } = computeCraftCost(
        fuel,
        resourcePrices
      );
      const canCraftByLevel = fuel.level <= breederLevel;
      const meetsTier = fuel.level > minLevel;

      const marketCandidates: FuelCandidate[] = [];
      if (meetsTier) {
        if (prices.p1 && prices.p1 > 0 && prices.p1 <= budget) {
          marketCandidates.push({ mode: 'x1', qty: fuel.qty, price: prices.p1, ratio: fuel.qty / prices.p1 });
        }
        if (prices.p10 && prices.p10 > 0 && prices.p10 <= budget) {
          marketCandidates.push({ mode: 'x10', qty: fuel.qty * 10, price: prices.p10, ratio: (fuel.qty * 10) / prices.p10 });
        }
        if (prices.p100 && prices.p100 > 0 && prices.p100 <= budget) {
          marketCandidates.push({ mode: 'x100', qty: fuel.qty * 100, price: prices.p100, ratio: (fuel.qty * 100) / prices.p100 });
        }
        if (prices.p1000 && prices.p1000 > 0 && prices.p1000 <= budget) {
          marketCandidates.push({ mode: 'x1000', qty: fuel.qty * 1000, price: prices.p1000, ratio: (fuel.qty * 1000) / prices.p1000 });
        }
      }

      const allCandidates: FuelCandidate[] = [...marketCandidates];
      if (meetsTier && canCraftByLevel && craftCost && craftCost > 0 && craftCost <= budget) {
        allCandidates.push({
          mode: 'CRAFT',
          qty: fuel.qty,
          price: craftCost,
          ratio: fuel.qty / craftCost,
        });
      }

      marketCandidates.sort((a, b) => b.ratio - a.ratio);
      allCandidates.sort((a, b) => b.ratio - a.ratio);

      const best = allCandidates[0] ?? null;
      const bestMarketOnly = marketCandidates[0] ?? null;

      let craftRatioVsMarket: number | null = null;
      if (best && best.mode === 'CRAFT' && craftCost && craftCost > 0) {
        const unitMarketPrices = [
          prices.p1 && prices.p1 > 0 ? prices.p1 : Infinity,
          prices.p10 && prices.p10 > 0 ? prices.p10 / 10 : Infinity,
          prices.p100 && prices.p100 > 0 ? prices.p100 / 100 : Infinity,
          prices.p1000 && prices.p1000 > 0 ? prices.p1000 / 1000 : Infinity,
        ];
        const minUnit = Math.min(...unitMarketPrices);
        if (Number.isFinite(minUnit)) {
          craftRatioVsMarket = minUnit / craftCost;
        }
      }

      return {
        fuel,
        prices,
        craftCost,
        missingIngredients,
        canCraftByLevel,
        best,
        bestMarketOnly,
        craftRatioVsMarket,
        eligible: best !== null,
      };
    });

  const ranked = rows.filter((r) => r.best !== null).sort((a, b) => b.best!.ratio - a.best!.ratio);
  const top = ranked[0] ?? null;
  const second = ranked[1] ?? null;

  const maxPrice = top && second ? top.best!.qty / second.best!.ratio : null;
  const profitIfCraft =
    top && top.best!.mode === 'CRAFT' && maxPrice !== null
      ? maxPrice - top.best!.price
      : null;

  return { rows, top, second, maxPrice, profitIfCraft };
}

export function getBreederLevel(
  professions: ProfessionEntry[],
  settings: FuelSettings
): number {
  if (settings.breederProfile === 'override') {
    return Math.max(1, Math.min(200, Math.floor(settings.breederOverride || 1)));
  }
  const breeder = professions.find((p) => p.name === 'Éleveur');
  if (!breeder) return 1;
  if (settings.breederProfile === 'louis') return breeder.louis;
  if (settings.breederProfile === 'vincent') return breeder.vincent;
  return Math.max(breeder.louis, breeder.vincent);
}

export function getXpForLevel(xpTable: XpLevelPoint[], level: number): number {
  const exact = xpTable.find((p) => p.level === level);
  return exact ? exact.xp : 0;
}

export function formatKamas(n: number): string {
  return Math.round(n).toLocaleString('fr-FR');
}

export function formatRatio(n: number): string {
  return n.toLocaleString('fr-FR', { maximumFractionDigits: 2 });
}

export function formatShortTimestamp(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  return `${dd}/${mm} ${hh}:${mi}`;
}

export function computeColumnTotals(grid: number[][], colIdx: number): { weighted: number; pts: number } {
  let weighted = 0;
  let pts = 0;
  for (let r = 0; r < BREEDING_SIZES.length; r++) {
    const qty = grid[r]?.[colIdx] ?? 0;
    weighted += qty * BREEDING_SIZES[r].weight;
    pts += qty * BREEDING_SIZES[r].pts;
  }
  return { weighted, pts };
}

export interface FreshnessStyle {
  ageHours: number | null;
  label: string;
  tooltip: string;
  borderColor: string;
  backgroundColor: string;
  dotColor: string;
}

function lerp(a: number, b: number, t: number): number {
  return Math.round(a + (b - a) * t);
}

export function formatRelativeAge(iso?: string, nowMs = Date.now()): string {
  if (!iso) return 'non daté';
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return 'non daté';
  const diffMin = Math.max(0, Math.floor((nowMs - t) / 60_000));
  if (diffMin < 1) return "à l'instant";
  if (diffMin < 60) return `il y a ${diffMin} min`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `il y a ${diffHours} h`;
  const diffDays = Math.floor(diffHours / 24);
  return `il y a ${diffDays} j`;
}

export function getFreshnessStyle(iso?: string, nowMs = Date.now()): FreshnessStyle {
  if (!iso) {
    return {
      ageHours: null,
      label: 'non daté',
      tooltip: 'Jamais actualisé depuis la migration',
      borderColor: 'rgba(244, 63, 94, 0.45)',
      backgroundColor: 'rgba(244, 63, 94, 0.08)',
      dotColor: 'rgb(244, 63, 94)',
    };
  }
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) {
    return {
      ageHours: null,
      label: 'non daté',
      tooltip: 'Date invalide',
      borderColor: 'rgba(244, 63, 94, 0.45)',
      backgroundColor: 'rgba(244, 63, 94, 0.08)',
      dotColor: 'rgb(244, 63, 94)',
    };
  }

  const ageHours = Math.max(0, (nowMs - t) / 3_600_000);
  const label = formatRelativeAge(iso, nowMs);
  const tooltip = `Actualisé le ${formatShortTimestamp(iso)} (${label})`;

  // Gradient stops:
  //   0..24h   -> emerald (16, 185, 129)
  //   24..72h  -> emerald -> amber (245, 158, 11)
  //   72..168h -> amber -> rose (244, 63, 94)
  //   >= 168h  -> rose (244, 63, 94)
  let r = 16;
  let g = 185;
  let b = 129;
  let bgAlpha = 0.08;
  let bdAlpha = 0.38;

  if (ageHours <= 24) {
    const k = ageHours / 24;
    bgAlpha = 0.05 + 0.04 * k;
    bdAlpha = 0.30 + 0.12 * k;
  } else if (ageHours <= 72) {
    const k = (ageHours - 24) / 48;
    r = lerp(16, 245, k);
    g = lerp(185, 158, k);
    b = lerp(129, 11, k);
    bgAlpha = 0.09 + 0.05 * k;
    bdAlpha = 0.42 + 0.1 * k;
  } else if (ageHours <= 168) {
    const k = (ageHours - 72) / 96;
    r = lerp(245, 244, k);
    g = lerp(158, 63, k);
    b = lerp(11, 94, k);
    bgAlpha = 0.14 + 0.04 * k;
    bdAlpha = 0.52 + 0.08 * k;
  } else {
    r = 244;
    g = 63;
    b = 94;
    bgAlpha = 0.18;
    bdAlpha = 0.6;
  }

  return {
    ageHours,
    label,
    tooltip,
    borderColor: `rgba(${r}, ${g}, ${b}, ${bdAlpha.toFixed(2)})`,
    backgroundColor: `rgba(${r}, ${g}, ${b}, ${bgAlpha.toFixed(2)})`,
    dotColor: `rgb(${r}, ${g}, ${b})`,
  };
}

export function getOldestIngredientTimestamp(
  ingredients: string[],
  resourceTimestamps: Record<string, string>
): { iso: string | undefined; ingredient: string | null } {
  if (ingredients.length === 0) return { iso: undefined, ingredient: null };
  let oldestIso: string | undefined;
  let oldestTime = Infinity;
  let oldestIng: string | null = null;

  for (const ing of ingredients) {
    const iso = resourceTimestamps[ing];
    if (!iso) {
      return { iso: undefined, ingredient: ing };
    }
    const t = new Date(iso).getTime();
    if (Number.isNaN(t)) {
      return { iso: undefined, ingredient: ing };
    }
    if (t < oldestTime) {
      oldestTime = t;
      oldestIso = iso;
      oldestIng = ing;
    }
  }
  return { iso: oldestIso, ingredient: oldestIng };
}

import carburantsSeed from './carburants-seed.json';
import resourcesSeed from './resources-seed.json';
import professionsSeed from './professions-seed.json';
import breedingItemsSeed from './breeding-items-seed.json';
import optimakinasSeed from './optimakinas-seed.json';
import type {
  FuelDefinition,
  FuelEffect,
  FuelMarketPrice,
  InventoryGridState,
  OptimakinaDefinition,
  OptimakinaIngredient,
  ProfessionEntry,
  ResourceEntry,
  SharedState,
  XpLevelPoint,
} from '../core/carburants';
import type { ProfileId } from '../core/profiles';
import type { Species } from '../core/types';

export const FUEL_DEFINITIONS: FuelDefinition[] = carburantsSeed.fuels as FuelDefinition[];
export const RESOURCE_DEFINITIONS: ResourceEntry[] = resourcesSeed as ResourceEntry[];
export const XP_TABLE: XpLevelPoint[] = professionsSeed.xpTable as XpLevelPoint[];

function parseOptimakinaMeta(name: string): { species: Species; gen: number } {
  const lower = name.toLowerCase();
  const species: Species = lower.includes('muldo')
    ? 'muldo'
    : lower.includes('volkorne')
      ? 'volkorne'
      : 'dragodinde';
  const m = name.match(/(\d+)\s*$/);
  const gen = m ? Number(m[1]) : 2;
  return { species, gen };
}

export const OPTIMAKINA_DEFINITIONS: OptimakinaDefinition[] = (
  optimakinasSeed as Array<{
    resultId: number;
    name: string;
    level: number;
    job: string;
    ingredients: OptimakinaIngredient[];
  }>
).map((raw) => ({
  ...raw,
  ...parseOptimakinaMeta(raw.name),
}));

const baseResourceByName = new Map(RESOURCE_DEFINITIONS.map((r) => [r.name, r]));
const makinaResMap = new Map<string, ResourceEntry>();
for (const opt of OPTIMAKINA_DEFINITIONS) {
  for (const ing of opt.ingredients) {
    if (!makinaResMap.has(ing.name)) {
      const existing = baseResourceByName.get(ing.name);
      makinaResMap.set(
        ing.name,
        existing ?? {
          name: ing.name,
          effect: 'Optimakina',
          craftLvl: opt.level,
          price: 0,
        }
      );
    }
  }
}

export const MAKINA_RESOURCE_DEFINITIONS: ResourceEntry[] = Array.from(makinaResMap.values()).sort(
  (a, b) => a.craftLvl - b.craftLvl || a.name.localeCompare(b.name, 'fr')
);

function cloneGrid(grid: number[][]): number[][] {
  return Array.from({ length: 5 }, (_, r) =>
    Array.from({ length: 6 }, (_, c) => {
      const val = grid[r]?.[c];
      return typeof val === 'number' && Number.isFinite(val) && val > 0 ? Math.floor(val) : 0;
    })
  );
}

export function createDefaultSharedState(): SharedState {
  const resourcePrices: Record<string, number> = {};
  for (const r of RESOURCE_DEFINITIONS) {
    resourcePrices[r.name] = r.price;
  }

  const fuelMarketPrices: Record<string, FuelMarketPrice> = {};
  for (const [id, p] of Object.entries(carburantsSeed.marketPrices as Record<string, FuelMarketPrice>)) {
    fuelMarketPrices[id] = {
      p1: p.p1 ?? null,
      p10: p.p10 ?? null,
      p100: p.p100 ?? null,
      p1000: p.p1000 ?? null,
    };
  }

  const effectTimestamps: Partial<Record<FuelEffect, string>> = {
    ...(carburantsSeed.effectTimestamps as Partial<Record<FuelEffect, string>>),
  };

  // Seed individual fuel field timestamps from their effect's Excel date
  const fuelFieldTimestamps: Record<string, Partial<Record<keyof FuelMarketPrice, string>>> = {};
  for (const f of FUEL_DEFINITIONS) {
    const p = fuelMarketPrices[f.id];
    const ts = effectTimestamps[f.effect];
    if (!p || !ts) continue;
    const entry: Partial<Record<keyof FuelMarketPrice, string>> = {};
    if (p.p1 && p.p1 > 0) entry.p1 = ts;
    if (p.p10 && p.p10 > 0) entry.p10 = ts;
    if (p.p100 && p.p100 > 0) entry.p100 = ts;
    if (p.p1000 && p.p1000 > 0) entry.p1000 = ts;
    if (Object.keys(entry).length > 0) {
      fuelFieldTimestamps[f.id] = entry;
    }
  }

  const professions: ProfessionEntry[] = (professionsSeed.professions as ProfessionEntry[]).map(
    (p) => ({ ...p })
  );

  const emptyGrid = (): number[][] =>
    Array.from({ length: 5 }, () => Array.from({ length: 6 }, () => 0));

  const inventories: Record<ProfileId, InventoryGridState> = {
    louis: {
      t1: cloneGrid(breedingItemsSeed.louis.t1),
      t2: cloneGrid(breedingItemsSeed.louis.t2),
      t3: emptyGrid(),
    },
    vincent: {
      t1: cloneGrid(breedingItemsSeed.vincent.t1),
      t2: cloneGrid(breedingItemsSeed.vincent.t2),
      t3: emptyGrid(),
    },
  };

  return {
    version: 1,
    resourcePrices,
    resourceTimestamps: {},
    fuelMarketPrices,
    fuelFieldTimestamps,
    effectTimestamps,
    optimakinaMarketPrices: {},
    optimakinaFieldTimestamps: {},
    fuelSettings: {
      budget: 2_000_000,
      requiredTier: 0,
      tierFilter: 'all',
      selectedEffect: 'Sérénité -',
      breederProfile: 'louis',
      breederOverride: 146,
    },
    characterLevels: {
      louis: professionsSeed.characterLevels.louis,
      vincent: professionsSeed.characterLevels.vincent,
    },
    professions,
    inventories,
  };
}

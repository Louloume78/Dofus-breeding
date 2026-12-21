import type {
  FuelEffect,
  FuelMarketPrice,
  OptimakinaMarketPrice,
  SharedState,
} from './carburants';
import type { MountSalePrice, SalePipelineItem } from './types';

function toTime(iso?: string): number {
  if (!iso) return 0;
  const t = Date.parse(iso);
  return Number.isFinite(t) ? t : 0;
}

function stableJson(val: unknown): string {
  return JSON.stringify(val);
}

/**
 * Fusionne deux états partagés (`commun`) en cas de conflit CAS.
 * - Tous les champs horodatés sont fusionnés clé par clé (la valeur la plus récente gagne).
 * - Les champs non horodatés (characterLevels, professions, inventories) :
 *   - Si un seul côté les a modifiés par rapport à `base`, on garde ce côté.
 *   - Si les DEUX côtés les ont modifiés différemment, on signale un conflit réel
 *     (`hasNonTimestampedConflict: true`) sans écraser la base.
 */
export function mergeTimestampedSharedState(
  local: SharedState,
  remote: SharedState,
  base: SharedState | null
): { merged: SharedState; hasNonTimestampedConflict: boolean } {
  // 1. resourcePrices + resourceTimestamps (LWW par ressource)
  const resourcePrices: Record<string, number> = { ...remote.resourcePrices };
  const resourceTimestamps: Record<string, string> = { ...remote.resourceTimestamps };
  const allResources = new Set([
    ...Object.keys(remote.resourcePrices),
    ...Object.keys(local.resourcePrices),
  ]);
  for (const name of allResources) {
    const lt = toTime(local.resourceTimestamps[name]);
    const rt = toTime(remote.resourceTimestamps[name]);
    if (lt > rt) {
      resourcePrices[name] = local.resourcePrices[name];
      if (local.resourceTimestamps[name]) {
        resourceTimestamps[name] = local.resourceTimestamps[name];
      }
    }
  }

  // 2. fuelMarketPrices + fuelFieldTimestamps (LWW par carburant × lot)
  const fuelMarketPrices: Record<string, FuelMarketPrice> = {};
  const fuelFieldTimestamps: Record<string, Partial<Record<keyof FuelMarketPrice, string>>> = {};
  const allFuels = new Set([
    ...Object.keys(remote.fuelMarketPrices),
    ...Object.keys(local.fuelMarketPrices),
  ]);
  for (const fuelId of allFuels) {
    const rp = remote.fuelMarketPrices[fuelId] ?? { p1: null, p10: null, p100: null, p1000: null };
    const lp = local.fuelMarketPrices[fuelId] ?? { p1: null, p10: null, p100: null, p1000: null };
    const rts = remote.fuelFieldTimestamps[fuelId] ?? {};
    const lts = local.fuelFieldTimestamps[fuelId] ?? {};
    const nextPrice: FuelMarketPrice = { ...rp };
    const nextTs: Partial<Record<keyof FuelMarketPrice, string>> = { ...rts };
    for (const f of ['p1', 'p10', 'p100', 'p1000'] as const) {
      const lt = toTime(lts[f]);
      const rt = toTime(rts[f]);
      if (lt > rt) {
        nextPrice[f] = lp[f];
        if (lts[f]) nextTs[f] = lts[f];
      }
    }
    fuelMarketPrices[fuelId] = nextPrice;
    fuelFieldTimestamps[fuelId] = nextTs;
  }

  // 3. effectTimestamps (plus récent gagne)
  const effectTimestamps: Partial<Record<FuelEffect, string>> = { ...remote.effectTimestamps };
  const allEffects = new Set<FuelEffect>([
    ...(Object.keys(remote.effectTimestamps) as FuelEffect[]),
    ...(Object.keys(local.effectTimestamps) as FuelEffect[]),
  ]);
  for (const eff of allEffects) {
    if (toTime(local.effectTimestamps[eff]) > toTime(remote.effectTimestamps[eff])) {
      effectTimestamps[eff] = local.effectTimestamps[eff];
    }
  }

  // 4. optimakinaMarketPrices + optimakinaFieldTimestamps (LWW par item × lot)
  const localOpt = local.optimakinaMarketPrices ?? {};
  const remoteOpt = remote.optimakinaMarketPrices ?? {};
  const localOptTs = local.optimakinaFieldTimestamps ?? {};
  const remoteOptTs = remote.optimakinaFieldTimestamps ?? {};
  const optimakinaMarketPrices: Record<string, OptimakinaMarketPrice> = {};
  const optimakinaFieldTimestamps: Record<
    string,
    Partial<Record<keyof OptimakinaMarketPrice, string>>
  > = {};
  const allOptIds = new Set([...Object.keys(remoteOpt), ...Object.keys(localOpt)]);
  for (const id of allOptIds) {
    const rp = remoteOpt[id] ?? { p1: null, p10: null };
    const lp = localOpt[id] ?? { p1: null, p10: null };
    const rts = remoteOptTs[id] ?? {};
    const lts = localOptTs[id] ?? {};
    const nextPrice: OptimakinaMarketPrice = { ...rp };
    const nextTs: Partial<Record<keyof OptimakinaMarketPrice, string>> = { ...rts };
    for (const f of ['p1', 'p10'] as const) {
      const lt = toTime(lts[f]);
      const rt = toTime(rts[f]);
      if (lt > rt) {
        nextPrice[f] = lp[f];
        if (lts[f]) nextTs[f] = lts[f];
      }
    }
    optimakinaMarketPrices[id] = nextPrice;
    optimakinaFieldTimestamps[id] = nextTs;
  }

  // 5. mountSalePrices (LWW par defId via updatedAt)
  const localSale = local.mountSalePrices ?? {};
  const remoteSale = remote.mountSalePrices ?? {};
  const mountSalePrices: Record<string, MountSalePrice> = { ...remoteSale };
  const allDefIds = new Set([...Object.keys(remoteSale), ...Object.keys(localSale)]);
  for (const defId of allDefIds) {
    const lv = localSale[defId];
    const rv = remoteSale[defId];
    if (!lv) continue;
    if (!rv || toTime(lv.updatedAt) > toTime(rv.updatedAt)) {
      mountSalePrices[defId] = lv;
    }
  }

  // 6. Champs non horodatés : détection 3-way avec `base`
  let hasNonTimestampedConflict = false;

  const pickNonTimestamped = <K extends 'characterLevels' | 'professions' | 'inventories'>(
    key: K
  ): SharedState[K] => {
    const lJson = stableJson(local[key]);
    const rJson = stableJson(remote[key]);
    if (lJson === rJson) return remote[key];
    if (!base) {
      hasNonTimestampedConflict = true;
      return remote[key];
    }
    const bJson = stableJson(base[key]);
    const localChanged = lJson !== bJson;
    const remoteChanged = rJson !== bJson;
    if (localChanged && !remoteChanged) {
      return local[key];
    }
    if (!localChanged && remoteChanged) {
      return remote[key];
    }
    // Les deux ont modifié le même champ non horodaté
    hasNonTimestampedConflict = true;
    return remote[key];
  };

  const merged: SharedState = {
    version: 1,
    resourcePrices,
    resourceTimestamps,
    fuelMarketPrices,
    fuelFieldTimestamps,
    effectTimestamps,
    optimakinaMarketPrices,
    optimakinaFieldTimestamps,
    mountSalePrices,
    fuelSettings: local.fuelSettings,
    characterLevels: pickNonTimestamped('characterLevels'),
    professions: pickNonTimestamped('professions'),
    inventories: pickNonTimestamped('inventories'),
  };

  return { merged, hasNonTimestampedConflict };
}

/**
 * Fusionne deux listes `salePipeline` par `id` en conservant l'item le plus récent (`updatedAt`).
 */
export function mergeSalePipeline(
  localItems: SalePipelineItem[],
  remoteItems: SalePipelineItem[]
): SalePipelineItem[] {
  const byId = new Map<string, SalePipelineItem>();
  for (const item of remoteItems) {
    byId.set(item.id, item);
  }
  for (const item of localItems) {
    const existing = byId.get(item.id);
    if (!existing || toTime(item.updatedAt) > toTime(existing.updatedAt)) {
      byId.set(item.id, item);
    }
  }
  return Array.from(byId.values()).sort(
    (a, b) => toTime(b.createdAt) - toTime(a.createdAt)
  );
}

import type {
  BreedingEvent,
  BreedingStatEntry,
  BreedingStatOutcome,
  MountDefinition,
  MountInstance,
  Species,
} from './types';
import { simulateBreeding } from './genetics';

export interface GenStatBucket {
  maxParentGen: number;
  total: number;
  successCount: number;
  failCount: number;
  criticalFailCount: number;
  realSuccessPct: number;
  theoreticalSuccessPct: number;
  deltaPct: number;
}

export interface AggregatedBreedingStats {
  total: number;
  successCount: number;
  failCount: number;
  criticalFailCount: number;
  realSuccessPct: number;
  theoreticalSuccessPct: number;
  deltaPct: number;
  byGen: GenStatBucket[];
}

export function computeTheoreticalSuccessPct(
  p1DefId: string,
  p2DefId: string,
  catalog: MountDefinition[]
): number {
  const p1Def = catalog.find((d) => d.id === p1DefId);
  const p2Def = catalog.find((d) => d.id === p2DefId);
  if (!p1Def || !p2Def) return 0;

  const maxParentGen = Math.max(p1Def.gen, p2Def.gen);
  const sim = simulateBreeding({ defId: p1DefId }, { defId: p2DefId }, catalog);
  if (!sim) return 0;

  const pct = sim.outcomes
    .filter((o) => o.gen > maxParentGen)
    .reduce((sum, o) => sum + o.probability, 0);

  return Math.max(0, Math.min(100, Math.round(pct * 100) / 100));
}

export function classifyOutcome(
  maxParentGen: number,
  babyGens: number[]
): { outcome: BreedingStatOutcome; bestBabyGen: number; hasGen1Baby: boolean } {
  const bestBabyGen = babyGens.length > 0 ? Math.max(...babyGens) : 0;
  const hasGen1Baby = babyGens.some((g) => g === 1);

  if (bestBabyGen > maxParentGen) {
    return { outcome: 'success', bestBabyGen, hasGen1Baby };
  }
  if (hasGen1Baby && maxParentGen >= 2) {
    return { outcome: 'critical_fail', bestBabyGen, hasGen1Baby };
  }
  return { outcome: 'fail', bestBabyGen, hasGen1Baby };
}

export function buildBreedingStatEntry(params: {
  eventId: string;
  species: Species;
  p1DefId: string;
  p2DefId: string;
  babyDefIds: string[];
  catalog: MountDefinition[];
  createdAt: string;
}): BreedingStatEntry | null {
  const { eventId, species, p1DefId, p2DefId, babyDefIds, catalog, createdAt } = params;
  const byDefId = new Map(catalog.map((d) => [d.id, d]));
  const p1Def = byDefId.get(p1DefId);
  const p2Def = byDefId.get(p2DefId);
  if (!p1Def || !p2Def) return null;

  const maxParentGen = Math.max(p1Def.gen, p2Def.gen);
  const babyGens = babyDefIds
    .map((id) => byDefId.get(id)?.gen)
    .filter((g): g is number => typeof g === 'number');

  const { outcome, bestBabyGen, hasGen1Baby } = classifyOutcome(maxParentGen, babyGens);
  const theoreticalSuccessPct = computeTheoreticalSuccessPct(p1DefId, p2DefId, catalog);

  return {
    eventId,
    species,
    maxParentGen,
    bestBabyGen,
    hasGen1Baby,
    babyCount: babyDefIds.length,
    outcome,
    theoreticalSuccessPct,
    createdAt,
  };
}

export function backfillBreedingStats(
  history: BreedingEvent[],
  existingStats: BreedingStatEntry[],
  mounts: MountInstance[],
  getCatalog: (species: Species) => MountDefinition[]
): BreedingStatEntry[] {
  const existingIds = new Set(existingStats.map((s) => s.eventId));
  const byMountId = new Map(mounts.map((m) => [m.id, m]));
  const added: BreedingStatEntry[] = [];

  for (const ev of history) {
    if (existingIds.has(ev.id)) continue;
    const p1 = byMountId.get(ev.p1Id);
    const p2 = byMountId.get(ev.p2Id);
    if (!p1 || !p2) continue;

    const babyDefIds = ev.babyIds
      .map((id) => byMountId.get(id)?.defId)
      .filter((id): id is string => Boolean(id));
    if (babyDefIds.length === 0) continue;

    const entry = buildBreedingStatEntry({
      eventId: ev.id,
      species: ev.species,
      p1DefId: p1.defId,
      p2DefId: p2.defId,
      babyDefIds,
      catalog: getCatalog(ev.species),
      createdAt: ev.createdAt,
    });
    if (entry) added.push(entry);
  }

  return added.length > 0 ? [...added, ...existingStats] : existingStats;
}

export function aggregateBreedingStats(
  entries: BreedingStatEntry[],
  species: Species
): AggregatedBreedingStats {
  const filtered = entries.filter((e) => e.species === species);
  const total = filtered.length;

  if (total === 0) {
    return {
      total: 0,
      successCount: 0,
      failCount: 0,
      criticalFailCount: 0,
      realSuccessPct: 0,
      theoreticalSuccessPct: 0,
      deltaPct: 0,
      byGen: [],
    };
  }

  let successCount = 0;
  let failCount = 0;
  let criticalFailCount = 0;
  let theoreticalSum = 0;

  const genMap = new Map<
    number,
    { total: number; successCount: number; failCount: number; criticalFailCount: number; theoSum: number }
  >();

  for (const e of filtered) {
    const isSuccess = e.outcome === 'success';
    const isCritical = e.outcome === 'critical_fail';
    if (isSuccess) successCount += 1;
    else failCount += 1;
    if (isCritical) criticalFailCount += 1;
    theoreticalSum += e.theoreticalSuccessPct;

    const bucket = genMap.get(e.maxParentGen) ?? {
      total: 0,
      successCount: 0,
      failCount: 0,
      criticalFailCount: 0,
      theoSum: 0,
    };
    bucket.total += 1;
    if (isSuccess) bucket.successCount += 1;
    else bucket.failCount += 1;
    if (isCritical) bucket.criticalFailCount += 1;
    bucket.theoSum += e.theoreticalSuccessPct;
    genMap.set(e.maxParentGen, bucket);
  }

  const realSuccessPct = (successCount / total) * 100;
  const theoreticalSuccessPct = theoreticalSum / total;

  const byGen: GenStatBucket[] = Array.from(genMap.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([maxParentGen, b]) => {
      const real = (b.successCount / b.total) * 100;
      const theo = b.theoSum / b.total;
      return {
        maxParentGen,
        total: b.total,
        successCount: b.successCount,
        failCount: b.failCount,
        criticalFailCount: b.criticalFailCount,
        realSuccessPct: real,
        theoreticalSuccessPct: theo,
        deltaPct: real - theo,
      };
    });

  return {
    total,
    successCount,
    failCount,
    criticalFailCount,
    realSuccessPct,
    theoreticalSuccessPct,
    deltaPct: realSuccessPct - theoreticalSuccessPct,
    byGen,
  };
}

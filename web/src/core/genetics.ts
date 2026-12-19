import type {
  BreedInput,
  BreedingResult,
  MountDefinition,
  MountInstance,
  OutcomeProbability,
} from './types';

export interface ResolvedInstanceGps {
  gp1: MountDefinition | null;
  gp2: MountDefinition | null;
  isFallback: boolean;
  isEmpty: boolean;
}

/**
 * Résout les 2 grands-parents (parents directs de l'instance) à afficher
 * pour différencier deux montures de même variété et de même sexe.
 */
export function resolveInstanceGps(
  inst: MountInstance,
  byInstId: Map<string, MountInstance>,
  byDefId: Map<string, MountDefinition>
): ResolvedInstanceGps {
  let gp1Id = inst.p1DefId;
  let gp2Id = inst.p2DefId;
  if (!gp1Id && inst.p1Id) gp1Id = byInstId.get(inst.p1Id)?.defId;
  if (!gp2Id && inst.p2Id) gp2Id = byInstId.get(inst.p2Id)?.defId;

  const g1 = gp1Id ? byDefId.get(gp1Id) ?? null : null;
  const g2 = gp2Id ? byDefId.get(gp2Id) ?? null : null;
  if (g1 || g2) {
    return { gp1: g1 ?? g2, gp2: g2 ?? g1, isFallback: false, isEmpty: false };
  }

  const def = byDefId.get(inst.defId);
  if (def?.parents) {
    const r1 = byDefId.get(def.parents[0]) ?? null;
    const r2 = byDefId.get(def.parents[1]) ?? null;
    if (r1 || r2) {
      return { gp1: r1, gp2: r2, isFallback: true, isEmpty: false };
    }
  }

  return { gp1: null, gp2: null, isFallback: false, isEmpty: true };
}

/**
 * Paramètres calibrables du moteur génétique (Refonte Dofus 3.3+)
 * Isolés ici pour permettre un ajustement simple quand de nouvelles
 * captures de jeu seront disponibles.
 */
export const GENETICS_CONFIG = {
  /** Base officielle du devblog 3.3 : 30 % */
  BASE_TARGET_PCT: 30,
  /** Bonus officiel par niveau de monture : +0,15 % */
  LEVEL_BONUS_PER_LVL: 0.15,
  /** Hypothèse projet : toutes les montures sont niveau 1 -> 30,30 % */
  ASSUMED_LEVEL: 1,
  /** Poids d'un parent direct dans sa lignée (observé : 8:3 = (5+3):3 et 15:9:2) */
  PARENT_WEIGHT: 5,
  /** Poids d'un grand-parent dans sa lignée */
  GP_WEIGHT: 3,
  /** Facteur d'un grand-parent pur vs hybride (observé sur DD 4022/6021 : 9:2, mais 1:1 sur VK 2012) */
  PURE_GP_FACTOR: 1,
  HYBRID_GP_FACTOR: 2 / 9,
  /** Pondération entre lignées hors cible (observé 1:1 sur DD 6011×4022 et 6021×1012 ; 3:2 sur VK 1051×2012) */
  PURE_SIDE_BOOST: 1,
  /** Poids des croisements entre lignées */
  CROSS_WEIGHT: 1,
} as const;

export function getTargetTotalPct(level1 = GENETICS_CONFIG.ASSUMED_LEVEL, level2 = GENETICS_CONFIG.ASSUMED_LEVEL): number {
  return Math.min(
    100,
    Math.round(
      (GENETICS_CONFIG.BASE_TARGET_PCT +
        GENETICS_CONFIG.LEVEL_BONUS_PER_LVL * (level1 + level2)) *
        100
    ) / 100
  );
}

export function buildRecipeLookup(catalog: MountDefinition[]): Map<string, MountDefinition> {
  const map = new Map<string, MountDefinition>();
  for (const def of catalog) {
    if (def.parents) {
      const [a, b] = def.parents;
      map.set([a, b].sort().join('|'), def);
    }
    if (def.altParents) {
      for (const [a, b] of def.altParents) {
        map.set([a, b].sort().join('|'), def);
      }
    }
  }
  return map;
}

export function findCrossRecipe(
  defA: string,
  defB: string,
  recipeLookup: Map<string, MountDefinition>
): MountDefinition | undefined {
  return recipeLookup.get([defA, defB].sort().join('|'));
}

function resolveGPs(
  def: MountDefinition,
  input: BreedInput,
  byId: Map<string, MountDefinition>
): { gps: [MountDefinition | null, MountDefinition | null]; usedFallback: boolean } {
  const g1 = input.gpDefIds?.[0] ? byId.get(input.gpDefIds[0]) ?? null : null;
  const g2 = input.gpDefIds?.[1] ? byId.get(input.gpDefIds[1]) ?? null : null;
  if (g1 || g2) {
    return {
      gps: [g1 ?? g2, g2 ?? g1],
      usedFallback: false,
    };
  }
  // Wild mount fallback verified on screenshot 3 ("Orchidée sauvage"):
  // missing parents fall back to the mount's crossing recipe parents.
  if (def.parents) {
    return {
      gps: [byId.get(def.parents[0]) ?? null, byId.get(def.parents[1]) ?? null],
      usedFallback: true,
    };
  }
  return { gps: [null, null], usedFallback: false };
}

/**
 * Poids intrinsèque d'une variété dans sa lignée (observé sur 3 captures Dragodinde :
 * Amande/Pourpre/Ivoire/Turquoise = 1, Dorée (`dd:002`) et hybrides = 2/9).
 */
function getMountWeightFactor(def: MountDefinition): number {
  if (!def.isPure || def.id === 'dd:002') {
    return GENETICS_CONFIG.HYBRID_GP_FACTOR;
  }
  return GENETICS_CONFIG.PURE_GP_FACTOR;
}

function buildLineageWeights(
  parent: MountDefinition,
  gps: [MountDefinition | null, MountDefinition | null]
): Map<string, number> {
  const w = new Map<string, number>();
  const add = (id: string, val: number) => w.set(id, (w.get(id) ?? 0) + val);

  add(parent.id, GENETICS_CONFIG.PARENT_WEIGHT * getMountWeightFactor(parent));

  const validGps = gps.filter((g): g is MountDefinition => g !== null);
  for (const gp of validGps) {
    add(gp.id, GENETICS_CONFIG.GP_WEIGHT * getMountWeightFactor(gp));
  }
  return w;
}

function normalizeMap(m: Map<string, number>): Map<string, number> {
  let sum = 0;
  for (const v of m.values()) sum += v;
  const out = new Map<string, number>();
  if (sum <= 0) return out;
  for (const [k, v] of m.entries()) {
    if (v > 0) out.set(k, v / sum);
  }
  return out;
}

/**
 * Calcule la distribution complète des bébés possibles pour un couple (P1, P2)
 * et leurs grands-parents (arbre à 6 ancêtres).
 */
export function simulateBreeding(
  input1: BreedInput,
  input2: BreedInput,
  catalog: MountDefinition[]
): BreedingResult | null {
  const byId = new Map(catalog.map((d) => [d.id, d]));
  const p1 = byId.get(input1.defId);
  const p2 = byId.get(input2.defId);
  if (!p1 || !p2) return null;

  const recipeLookup = buildRecipeLookup(catalog);
  const { gps: gp1, usedFallback: p1UsedRecipeFallback } = resolveGPs(p1, input1, byId);
  const { gps: gp2, usedFallback: p2UsedRecipeFallback } = resolveGPs(p2, input2, byId);

  // Raw lineage pools (including parent & GPs)
  const w1Raw = buildLineageWeights(p1, gp1);
  const w2Raw = buildLineageWeights(p2, gp2);

  // Collect all candidate colors from the 6 ancestors
  const allColors1 = Array.from(w1Raw.keys());
  const allColors2 = Array.from(w2Raw.keys());

  // Build raw score map for every reachable outcome + track source
  const scores = new Map<string, number>();
  const sources = new Map<string, Set<'parent' | 'gp' | 'cross'>>();
  const addScore = (id: string, val: number, src: 'parent' | 'gp' | 'cross') => {
    if (val <= 0) return;
    scores.set(id, (scores.get(id) ?? 0) + val);
    if (!sources.has(id)) sources.set(id, new Set());
    sources.get(id)!.add(src);
  };

  // Side totals with pure-side boost observed in screenshots 2 & 3 (32:27)
  const s1Boost = p1.isPure && !p2.isPure ? GENETICS_CONFIG.PURE_SIDE_BOOST : 1;
  const s2Boost = p2.isPure && !p1.isPure ? GENETICS_CONFIG.PURE_SIDE_BOOST : 1;

  // 1) Direct inheritance from P1 lineage
  const n1 = normalizeMap(w1Raw);
  for (const [id, frac] of n1.entries()) {
    const src = id === p1.id ? 'parent' : 'gp';
    addScore(id, frac * s1Boost, src);
  }

  // 2) Direct inheritance from P2 lineage
  const n2 = normalizeMap(w2Raw);
  for (const [id, frac] of n2.entries()) {
    const src = id === p2.id ? 'parent' : 'gp';
    addScore(id, frac * s2Boost, src);
  }

  // 3) Cross recipes reachable from any pair (c1 in P1 lineage, c2 in P2 lineage)
  for (const c1 of allColors1) {
    for (const c2 of allColors2) {
      const child = findCrossRecipe(c1, c2, recipeLookup);
      if (!child) continue;
      const f1 = n1.get(c1) ?? 0;
      const f2 = n2.get(c2) ?? 0;
      addScore(child.id, f1 * f2 * GENETICS_CONFIG.CROSS_WEIGHT * 2.5, 'cross');
    }
  }

  // Identify target generation = highest generation reachable across all outcomes
  let targetGen = 1;
  for (const id of scores.keys()) {
    const d = byId.get(id);
    if (d && d.gen > targetGen) targetGen = d.gen;
  }

  // Split scores into target vs others
  const targetEntries: Array<[string, number]> = [];
  const otherEntries: Array<[string, number]> = [];
  for (const [id, sc] of scores.entries()) {
    const d = byId.get(id);
    if (!d) continue;
    if (d.gen === targetGen) targetEntries.push([id, sc]);
    else otherEntries.push([id, sc]);
  }

  const targetTotalPct = getTargetTotalPct();
  const hasOthers = otherEntries.length > 0;
  const effTargetPct = hasOthers ? targetTotalPct : 100;
  const effOtherPct = hasOthers ? Math.round((100 - targetTotalPct) * 100) / 100 : 0;

  const targetSum = targetEntries.reduce((a, [, v]) => a + v, 0);
  const otherSum = otherEntries.reduce((a, [, v]) => a + v, 0);

  const outcomes: OutcomeProbability[] = [];

  for (const [id, sc] of targetEntries) {
    const d = byId.get(id)!;
    const srcSet = sources.get(id)!;
    const source: OutcomeProbability['source'] =
      srcSet.size > 1 ? 'both' : Array.from(srcSet)[0];
    outcomes.push({
      defId: id,
      name: d.name,
      gen: d.gen,
      isPure: d.isPure,
      probability: targetSum > 0 ? (sc / targetSum) * effTargetPct : 0,
      isTarget: true,
      source,
    });
  }

  for (const [id, sc] of otherEntries) {
    const d = byId.get(id)!;
    const srcSet = sources.get(id)!;
    const source: OutcomeProbability['source'] =
      srcSet.size > 1 ? 'both' : Array.from(srcSet)[0];
    outcomes.push({
      defId: id,
      name: d.name,
      gen: d.gen,
      isPure: d.isPure,
      probability: otherSum > 0 ? (sc / otherSum) * effOtherPct : 0,
      isTarget: false,
      source,
    });
  }

  // Sort: target first (desc prob), then others (desc prob)
  outcomes.sort((a, b) => {
    if (a.isTarget !== b.isTarget) return a.isTarget ? -1 : 1;
    return b.probability - a.probability;
  });

  return {
    targetGen,
    targetTotalPct: effTargetPct,
    otherTotalPct: effOtherPct,
    outcomes,
    resolvedTree: {
      p1,
      gp1,
      p2,
      gp2,
      p1UsedRecipeFallback,
      p2UsedRecipeFallback,
    },
  };
}

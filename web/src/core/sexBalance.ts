import { buildRecipeTree, type RecipeNode } from './optimizer';
import type { Goal, MountDefinition, MountInstance, Sex } from './types';

export interface VarietyBalance {
  def: MountDefinition;
  malesCount: number;
  femalesCount: number;
  matchedMales: number;
  matchedFemales: number;
  unmatchedMales: number;
  unmatchedFemales: number;
  reserveMales: number;
  reserveFemales: number;
  surplusMales: number;
  surplusFemales: number;
  partnerDefIds: string[];
  partnerMalesInStock: number;
  partnerFemalesInStock: number;
  status: 'ok' | 'reserve' | 'surplus';
  isGoalRelevant: boolean;
}

export interface SellRecommendation {
  def: MountDefinition;
  sex: Sex;
  surplusCount: number;
  unmatchedCount: number;
  keepMarginCount: number;
  isGoalRelevant: boolean;
  partnerNames: string[];
}

export interface BuyExactRecommendation {
  def: MountDefinition;
  sex: Sex;
  recommendedQty: number;
  totalUnlockableCount: number;
  unlockedDefs: Array<{ defId: string; name: string; count: number }>;
  isGoalRelevant: boolean;
  bestChild?: { defId: string; name: string; gen: number; isGoal: boolean };
}

export interface BuyBudgetSuggestion {
  sex: Sex;
  gen: number;
  blockedCount: number;
  candidateDefNames: string[];
}

export interface SexBalanceReport {
  margin: number;
  includeFertile: boolean;
  eligibleCount: number;
  matchedPairsCount: number;
  totalUnmatchedMales: number;
  totalUnmatchedFemales: number;
  totalSurplusToSell: number;
  totalReserveCount: number;
  varieties: VarietyBalance[];
  sellRecommendations: SellRecommendation[];
  buyExactRecommendations: BuyExactRecommendation[];
  buyBudgetSuggestions: BuyBudgetSuggestion[];
}

function collectGoalDefs(
  node: RecipeNode,
  allRelevant: Set<string>,
  directTargets: Set<string>,
  depth = 0
) {
  allRelevant.add(node.def.id);
  if (depth === 0) directTargets.add(node.def.id);
  for (const p of node.parents) {
    collectGoalDefs(p, allRelevant, directTargets, depth + 1);
  }
}

/**
 * Analyse croisée de l'équilibre des sexes par graphe de compatibilité directe (`parents` / `altParents`).
 * Utilise un couplage biparti maximal (algorithme de Kuhn) pour ne jamais compter deux fois un même partenaire
 * et applique une marge de sécurité par variété avant de recommander une vente.
 */
export function analyzeSexBalance(
  stock: MountInstance[],
  catalog: MountDefinition[],
  goals: Goal[],
  options: { includeFertile: boolean; margin: number }
): SexBalanceReport {
  const margin = Math.max(0, Math.floor(options.margin));
  const includeFertile = options.includeFertile;
  const byDefId = new Map(catalog.map((d) => [d.id, d]));

  // 1. Direct recipe graph (parents & altParents)
  const partnersByDefId = new Map<string, Set<string>>();
  const childrenByPair = new Map<string, MountDefinition[]>();
  const addEdge = (a: string, b: string, child: MountDefinition) => {
    if (!partnersByDefId.has(a)) partnersByDefId.set(a, new Set());
    if (!partnersByDefId.has(b)) partnersByDefId.set(b, new Set());
    partnersByDefId.get(a)!.add(b);
    partnersByDefId.get(b)!.add(a);

    const key = [a, b].sort().join('|');
    if (!childrenByPair.has(key)) childrenByPair.set(key, []);
    const arr = childrenByPair.get(key)!;
    if (!arr.some((c) => c.id === child.id)) arr.push(child);
  };

  for (const def of catalog) {
    if (def.parents) addEdge(def.parents[0], def.parents[1], def);
    if (def.altParents) {
      for (const [a, b] of def.altParents) addEdge(a, b, def);
    }
  }

  // 2. Goal relevance
  const goalRelevantDefIds = new Set<string>();
  const directGoalDefIds = new Set<string>();
  for (const g of goals) {
    directGoalDefIds.add(g.targetDefId);
    const tree = buildRecipeTree(g.targetDefId, g.targetCount, stock, catalog, 4);
    if (tree) collectGoalDefs(tree, goalRelevantDefIds, directGoalDefIds);
  }

  // 3. Eligible mounts sorted by priority (goal-relevant, higher gen, feconde before fertile)
  const eligible = stock.filter(
    (m) => m.state === 'feconde' || (includeFertile && m.state === 'fertile')
  );

  const comparePriority = (a: MountInstance, b: MountInstance) => {
    const ga = goalRelevantDefIds.has(a.defId) ? 1 : 0;
    const gb = goalRelevantDefIds.has(b.defId) ? 1 : 0;
    if (ga !== gb) return gb - ga;
    const genA = byDefId.get(a.defId)?.gen ?? 0;
    const genB = byDefId.get(b.defId)?.gen ?? 0;
    if (genA !== genB) return genB - genA;
    if (a.state !== b.state) return a.state === 'feconde' ? -1 : 1;
    return a.defId.localeCompare(b.defId);
  };

  const males = eligible.filter((m) => m.sex === 'M').sort(comparePriority);
  const females = eligible.filter((m) => m.sex === 'F').sort(comparePriority);

  // Index females by defId for fast adjacency lookup
  const femalesByDefId = new Map<string, number[]>();
  females.forEach((f, idx) => {
    if (!femalesByDefId.has(f.defId)) femalesByDefId.set(f.defId, []);
    femalesByDefId.get(f.defId)!.push(idx);
  });

  // 4. Maximum bipartite matching (Kuhn's algorithm)
  const femaleMatch = new Int32Array(females.length).fill(-1);
  const maleMatched = new Uint8Array(males.length);

  const tryAugment = (mIdx: number, visited: Uint8Array): boolean => {
    const partners = partnersByDefId.get(males[mIdx].defId);
    if (!partners) return false;
    for (const pDefId of partners) {
      const fIndices = femalesByDefId.get(pDefId);
      if (!fIndices) continue;
      for (const fIdx of fIndices) {
        if (visited[fIdx]) continue;
        visited[fIdx] = 1;
        if (femaleMatch[fIdx] === -1 || tryAugment(femaleMatch[fIdx], visited)) {
          femaleMatch[fIdx] = mIdx;
          return true;
        }
      }
    }
    return false;
  };

  let matchedPairsCount = 0;
  for (let mIdx = 0; mIdx < males.length; mIdx++) {
    const visited = new Uint8Array(females.length);
    if (tryAugment(mIdx, visited)) {
      maleMatched[mIdx] = 1;
      matchedPairsCount++;
    }
  }

  const femaleMatched = new Uint8Array(females.length);
  for (let fIdx = 0; fIdx < females.length; fIdx++) {
    if (femaleMatch[fIdx] !== -1) femaleMatched[fIdx] = 1;
  }

  // 5. Aggregate counts per variety
  const totalMByDef = new Map<string, number>();
  const totalFByDef = new Map<string, number>();
  const matchedMByDef = new Map<string, number>();
  const matchedFByDef = new Map<string, number>();
  const presentDefIds = new Set<string>();

  males.forEach((m, i) => {
    presentDefIds.add(m.defId);
    totalMByDef.set(m.defId, (totalMByDef.get(m.defId) ?? 0) + 1);
    if (maleMatched[i]) matchedMByDef.set(m.defId, (matchedMByDef.get(m.defId) ?? 0) + 1);
  });
  females.forEach((f, i) => {
    presentDefIds.add(f.defId);
    totalFByDef.set(f.defId, (totalFByDef.get(f.defId) ?? 0) + 1);
    if (femaleMatched[i]) matchedFByDef.set(f.defId, (matchedFByDef.get(f.defId) ?? 0) + 1);
  });

  const varieties: VarietyBalance[] = [];
  const sellRecommendations: SellRecommendation[] = [];

  let totalUnmatchedMales = 0;
  let totalUnmatchedFemales = 0;
  let totalSurplusToSell = 0;
  let totalReserveCount = 0;

  for (const defId of presentDefIds) {
    const def = byDefId.get(defId);
    if (!def) continue;

    const malesCount = totalMByDef.get(defId) ?? 0;
    const femalesCount = totalFByDef.get(defId) ?? 0;
    const matchedMales = matchedMByDef.get(defId) ?? 0;
    const matchedFemales = matchedFByDef.get(defId) ?? 0;
    const unmatchedMales = malesCount - matchedMales;
    const unmatchedFemales = femalesCount - matchedFemales;

    const reserveMales = Math.min(unmatchedMales, margin);
    const reserveFemales = Math.min(unmatchedFemales, margin);
    const surplusMales = Math.max(0, unmatchedMales - margin);
    const surplusFemales = Math.max(0, unmatchedFemales - margin);

    totalUnmatchedMales += unmatchedMales;
    totalUnmatchedFemales += unmatchedFemales;
    totalReserveCount += reserveMales + reserveFemales;
    totalSurplusToSell += surplusMales + surplusFemales;

    const partnerDefIds = Array.from(partnersByDefId.get(defId) ?? []);
    let partnerMalesInStock = 0;
    let partnerFemalesInStock = 0;
    for (const pid of partnerDefIds) {
      partnerMalesInStock += totalMByDef.get(pid) ?? 0;
      partnerFemalesInStock += totalFByDef.get(pid) ?? 0;
    }

    const isGoalRelevant = goalRelevantDefIds.has(defId);
    const status: VarietyBalance['status'] =
      surplusMales > 0 || surplusFemales > 0
        ? 'surplus'
        : unmatchedMales > 0 || unmatchedFemales > 0
          ? 'reserve'
          : 'ok';

    varieties.push({
      def,
      malesCount,
      femalesCount,
      matchedMales,
      matchedFemales,
      unmatchedMales,
      unmatchedFemales,
      reserveMales,
      reserveFemales,
      surplusMales,
      surplusFemales,
      partnerDefIds,
      partnerMalesInStock,
      partnerFemalesInStock,
      status,
      isGoalRelevant,
    });

    const partnerNames = partnerDefIds
      .map((pid) => byDefId.get(pid)?.name)
      .filter((n): n is string => Boolean(n));

    if (surplusMales > 0) {
      sellRecommendations.push({
        def,
        sex: 'M',
        surplusCount: surplusMales,
        unmatchedCount: unmatchedMales,
        keepMarginCount: reserveMales,
        isGoalRelevant,
        partnerNames,
      });
    }
    if (surplusFemales > 0) {
      sellRecommendations.push({
        def,
        sex: 'F',
        surplusCount: surplusFemales,
        unmatchedCount: unmatchedFemales,
        keepMarginCount: reserveFemales,
        isGoalRelevant,
        partnerNames,
      });
    }
  }

  varieties.sort((a, b) => {
    const surpA = a.surplusMales + a.surplusFemales;
    const surpB = b.surplusMales + b.surplusFemales;
    if (surpA !== surpB) return surpB - surpA;
    const unmA = a.unmatchedMales + a.unmatchedFemales;
    const unmB = b.unmatchedMales + b.unmatchedFemales;
    if (unmA !== unmB) return unmB - unmA;
    return b.def.gen - a.def.gen;
  });

  // Sort sell list: safest to sell first (non-goal, lower gen, bigger surplus)
  sellRecommendations.sort((a, b) => {
    if (a.isGoalRelevant !== b.isGoalRelevant) return a.isGoalRelevant ? 1 : -1;
    if (a.def.gen !== b.def.gen) return a.def.gen - b.def.gen;
    return b.surplusCount - a.surplusCount;
  });

  // 6. Buy recommendations (exact high-leverage + budget by generation)
  interface UnmatchedSlot {
    id: string;
    def: MountDefinition;
    neededSex: Sex;
    partnerDefIds: string[];
  }
  const unmatchedSlots: UnmatchedSlot[] = [];
  males.forEach((m, i) => {
    if (maleMatched[i]) return;
    const def = byDefId.get(m.defId);
    if (!def) return;
    unmatchedSlots.push({
      id: m.id,
      def,
      neededSex: 'F',
      partnerDefIds: Array.from(partnersByDefId.get(m.defId) ?? []),
    });
  });
  females.forEach((f, i) => {
    if (femaleMatched[i]) return;
    const def = byDefId.get(f.defId);
    if (!def) return;
    unmatchedSlots.push({
      id: f.id,
      def,
      neededSex: 'M',
      partnerDefIds: Array.from(partnersByDefId.get(f.defId) ?? []),
    });
  });

  // Build candidate exact purchases: key = `${defId}|${sex}`
  interface CandidateInfo {
    def: MountDefinition;
    sex: Sex;
    slotIds: Set<string>;
    isGoalRelevant: boolean;
    bestChild?: { defId: string; name: string; gen: number; isGoal: boolean };
  }
  const candidates = new Map<string, CandidateInfo>();

  for (const slot of unmatchedSlots) {
    for (const pid of slot.partnerDefIds) {
      const pDef = byDefId.get(pid);
      if (!pDef) continue;
      const key = `${pid}|${slot.neededSex}`;
      let info = candidates.get(key);
      if (!info) {
        info = {
          def: pDef,
          sex: slot.neededSex,
          slotIds: new Set(),
          isGoalRelevant: goalRelevantDefIds.has(pid),
        };
        candidates.set(key, info);
      }
      info.slotIds.add(slot.id);

      const children = childrenByPair.get([slot.def.id, pid].sort().join('|')) ?? [];
      for (const ch of children) {
        const isGoal = directGoalDefIds.has(ch.id) || goalRelevantDefIds.has(ch.id);
        if (
          !info.bestChild ||
          (isGoal && !info.bestChild.isGoal) ||
          (isGoal === info.bestChild.isGoal && ch.gen > info.bestChild.gen)
        ) {
          info.bestChild = { defId: ch.id, name: ch.name, gen: ch.gen, isGoal };
        }
        if (isGoal) info.isGoalRelevant = true;
      }
    }
  }

  // Greedy set cover on unmatched slots: each purchase unlocks 1 slot, prioritized by highest remaining overlap
  const uncovered = new Set(unmatchedSlots.map((s) => s.id));
  const qtyByKey = new Map<string, number>();

  while (uncovered.size > 0) {
    let bestKey: string | null = null;
    let bestScore = 0;
    let bestSlotId: string | null = null;
    let bestInfo: CandidateInfo | null = null;

    for (const [key, info] of candidates.entries()) {
      let overlap = 0;
      let firstSlotId: string | null = null;
      for (const sid of info.slotIds) {
        if (uncovered.has(sid)) {
          overlap++;
          if (!firstSlotId) firstSlotId = sid;
        }
      }
      if (overlap === 0 || !firstSlotId) continue;

      const score =
        overlap * 100 +
        (info.bestChild?.isGoal ? 40 : info.isGoalRelevant ? 20 : 0) +
        (info.bestChild?.gen ?? info.def.gen);
      if (score > bestScore) {
        bestScore = score;
        bestKey = key;
        bestSlotId = firstSlotId;
        bestInfo = info;
      }
    }

    if (!bestKey || !bestSlotId || !bestInfo) break;
    uncovered.delete(bestSlotId);
    qtyByKey.set(bestKey, (qtyByKey.get(bestKey) ?? 0) + 1);
  }

  const slotById = new Map(unmatchedSlots.map((s) => [s.id, s]));
  const buyExactRecommendations: BuyExactRecommendation[] = [];
  for (const [key, info] of candidates.entries()) {
    const recommendedQty = qtyByKey.get(key) ?? 0;
    if (recommendedQty <= 0) continue;

    const countsByDef = new Map<string, { defId: string; name: string; count: number }>();
    for (const sid of info.slotIds) {
      const slot = slotById.get(sid);
      if (!slot) continue;
      const cur = countsByDef.get(slot.def.id);
      if (cur) cur.count++;
      else countsByDef.set(slot.def.id, { defId: slot.def.id, name: slot.def.name, count: 1 });
    }

    buyExactRecommendations.push({
      def: info.def,
      sex: info.sex,
      recommendedQty,
      totalUnlockableCount: info.slotIds.size,
      unlockedDefs: Array.from(countsByDef.values()).sort((a, b) => b.count - a.count),
      isGoalRelevant: info.isGoalRelevant,
      bestChild: info.bestChild,
    });
  }

  buyExactRecommendations.sort((a, b) => {
    if (a.isGoalRelevant !== b.isGoalRelevant) return a.isGoalRelevant ? -1 : 1;
    if (a.totalUnlockableCount !== b.totalUnlockableCount)
      return b.totalUnlockableCount - a.totalUnlockableCount;
    return (b.bestChild?.gen ?? b.def.gen) - (a.bestChild?.gen ?? a.def.gen);
  });

  // Budget / generic alternatives grouped by (neededSex, partner gen)
  const budgetMap = new Map<string, { sex: Sex; gen: number; count: number; names: Set<string> }>();
  for (const slot of unmatchedSlots) {
    const partnerDefs = slot.partnerDefIds
      .map((pid) => byDefId.get(pid))
      .filter((d): d is MountDefinition => Boolean(d));
    const targetGen =
      partnerDefs.length > 0
        ? Math.min(...partnerDefs.map((d) => d.gen))
        : slot.def.gen;
    const key = `${slot.neededSex}|${targetGen}`;
    let entry = budgetMap.get(key);
    if (!entry) {
      entry = { sex: slot.neededSex, gen: targetGen, count: 0, names: new Set() };
      budgetMap.set(key, entry);
    }
    entry.count++;
    for (const d of partnerDefs) {
      if (d.gen === targetGen) entry.names.add(d.name);
    }
  }

  const buyBudgetSuggestions: BuyBudgetSuggestion[] = Array.from(budgetMap.values())
    .map((e) => ({
      sex: e.sex,
      gen: e.gen,
      blockedCount: e.count,
      candidateDefNames: Array.from(e.names).sort(),
    }))
    .sort((a, b) => {
      if (a.blockedCount !== b.blockedCount) return b.blockedCount - a.blockedCount;
      return b.gen - a.gen;
    });

  return {
    margin,
    includeFertile,
    eligibleCount: eligible.length,
    matchedPairsCount,
    totalUnmatchedMales,
    totalUnmatchedFemales,
    totalSurplusToSell,
    totalReserveCount,
    varieties,
    sellRecommendations,
    buyExactRecommendations,
    buyBudgetSuggestions,
  };
}

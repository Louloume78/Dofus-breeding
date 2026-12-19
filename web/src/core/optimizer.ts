import { simulateBreeding } from './genetics';
import type {
  BreedingResult,
  Goal,
  MountDefinition,
  MountInstance,
  MountSalePrice,
  MountSellability,
} from './types';

export function sellabilityRank(sellability?: MountSellability): number {
  if (sellability === 'sellable') return 0;
  if (sellability === undefined) return 1;
  if (sellability === 'slow') return 2;
  return 3; // 'unsellable'
}

/**
 * Une monture est un « cul-de-sac à vendre » si elle n'est parent d'aucune recette
 * (définition statique) ET qu'elle n'est pas marquée « Invendable ».
 */
export function isDeadEndForSale(
  defId: string,
  deadEndDefIds: Set<string>,
  mountSalePrices: Record<string, MountSalePrice> = {}
): boolean {
  return deadEndDefIds.has(defId) && mountSalePrices[defId]?.sellability !== 'unsellable';
}

export interface StrategyPairing {
  male: MountInstance;
  female: MountInstance;
  priorityGroup: 'goal' | 'gen_up' | 'sale_breed' | 'other';
  goalId?: string;
  targetDefId: string;
  targetName: string;
  targetGen: number;
  maxParentGen: number;
  targetProbability: number; // % chance to obtain the target mount (or gen-up total)
  stepType: 'direct' | 'intermediate' | 'gen_up' | 'other';
  utilityReason?:
    | 'goal'
    | 'intermediate'
    | 'new_succes'
    | 'fallback_parent'
    | 'dead_end_sale'
    | 'dead_end';
  simulation: BreedingResult;
}

export interface RecipeUtilityInfo {
  childrenByParent: Map<string, Set<string>>;
  deadEndDefIds: Set<string>;
  goalRelevantDefIds: Set<string>;
  strictUsefulDefIds: Set<string>;
  fallbackParentDefIds: Set<string>;
  unlockedSet: Set<string>;
}

/**
 * Analyse le graphe de recettes par rapport aux succès cochés (`unlockedDefIds`),
 * aux objectifs actifs et au stock actuel (fertiles + fécondes).
 */
export function computeRecipeUtility(
  catalog: MountDefinition[],
  goals: Goal[],
  stock: MountInstance[],
  unlockedDefIds: string[] = []
): RecipeUtilityInfo {
  const unlockedSet = new Set(unlockedDefIds);
  const childrenByParent = new Map<string, Set<string>>();

  const addChild = (parentId: string, childId: string) => {
    if (!childrenByParent.has(parentId)) childrenByParent.set(parentId, new Set());
    childrenByParent.get(parentId)!.add(childId);
  };

  for (const def of catalog) {
    if (def.parents) {
      addChild(def.parents[0], def.id);
      addChild(def.parents[1], def.id);
    }
    if (def.altParents) {
      for (const [a, b] of def.altParents) {
        addChild(a, def.id);
        addChild(b, def.id);
      }
    }
  }

  const deadEndDefIds = new Set<string>();
  for (const def of catalog) {
    if ((childrenByParent.get(def.id)?.size ?? 0) === 0) {
      deadEndDefIds.add(def.id);
    }
  }

  // Available breeding stock count per variety (fertile + feconde)
  const ownedActiveCount = new Map<string, number>();
  for (const m of stock) {
    if (m.state === 'fertile' || m.state === 'feconde') {
      ownedActiveCount.set(m.defId, (ownedActiveCount.get(m.defId) ?? 0) + 1);
    }
  }

  // Goal targets & missing intermediate ancestors
  const goalRelevantDefIds = new Set<string>();
  const directGoalDefIds = new Set<string>();
  const missingGoalIntermediates = new Set<string>();

  for (const g of goals) {
    directGoalDefIds.add(g.targetDefId);
    goalRelevantDefIds.add(g.targetDefId);
    const tree = buildRecipeTree(g.targetDefId, g.targetCount, stock, catalog, 4);
    if (tree) {
      const inter = new Map<string, number>();
      collectIntermediateTargets(tree, inter);
      for (const [defId, missing] of inter.entries()) {
        goalRelevantDefIds.add(defId);
        if (missing > 0) missingGoalIntermediates.add(defId);
      }
    }
  }

  // Strict useful:
  // - not yet unlocked in succès (pas de succès = jamais obtenu)
  // - OR direct goal target
  // - OR missing intermediate for an active goal
  // - OR already unlocked parent needed by an unobtained child when we have 0 active in stock
  const strictUsefulDefIds = new Set<string>();
  const fallbackParentDefIds = new Set<string>();

  // Propagate backwards from every unobtained mount or goal to find useful parents
  const unobtainedOrGoal = new Set<string>(directGoalDefIds);
  for (const def of catalog) {
    if (!unlockedSet.has(def.id)) {
      unobtainedOrGoal.add(def.id);
      strictUsefulDefIds.add(def.id);
    }
  }
  for (const id of directGoalDefIds) strictUsefulDefIds.add(id);
  for (const id of missingGoalIntermediates) strictUsefulDefIds.add(id);

  // Ancestors that lead to at least one unobtained mount or goal
  const byDefId = new Map(catalog.map((d) => [d.id, d]));
  const queue = Array.from(unobtainedOrGoal);
  const leadsToTarget = new Set<string>(unobtainedOrGoal);
  while (queue.length > 0) {
    const curId = queue.shift()!;
    const def = byDefId.get(curId);
    if (!def) continue;
    const parentPairs: Array<[string, string]> = [];
    if (def.parents) parentPairs.push(def.parents);
    if (def.altParents) parentPairs.push(...def.altParents);
    for (const [a, b] of parentPairs) {
      for (const pid of [a, b]) {
        if (!leadsToTarget.has(pid)) {
          leadsToTarget.add(pid);
          queue.push(pid);
        }
        // Already unlocked parent leading to an unobtained/goal mount
        if (unlockedSet.has(pid) && !directGoalDefIds.has(pid)) {
          if ((ownedActiveCount.get(pid) ?? 0) === 0) {
            strictUsefulDefIds.add(pid);
          } else {
            fallbackParentDefIds.add(pid);
          }
        }
      }
    }
  }

  return {
    childrenByParent,
    deadEndDefIds,
    goalRelevantDefIds,
    strictUsefulDefIds,
    fallbackParentDefIds,
    unlockedSet,
  };
}

export interface RecipeNode {
  def: MountDefinition;
  ownedFertile: number;
  ownedFeconde: number;
  needed: number;
  missing: number;
  parents: RecipeNode[];
}

export function buildBreedInputFromInstance(
  inst: MountInstance,
  byInstId: Map<string, MountInstance>
) {
  let gp1 = inst.p1DefId;
  let gp2 = inst.p2DefId;
  if (!gp1 && inst.p1Id) gp1 = byInstId.get(inst.p1Id)?.defId;
  if (!gp2 && inst.p2Id) gp2 = byInstId.get(inst.p2Id)?.defId;
  return {
    defId: inst.defId,
    gpDefIds: gp1 || gp2 ? ([gp1, gp2] as [string | undefined, string | undefined]) : undefined,
  };
}

export function buildRecipeTree(
  targetDefId: string,
  needed: number,
  stock: MountInstance[],
  catalog: MountDefinition[],
  maxDepth = 3,
  depth = 0
): RecipeNode | null {
  const byId = new Map(catalog.map((d) => [d.id, d]));
  const def = byId.get(targetDefId);
  if (!def) return null;

  const matching = stock.filter((m) => m.defId === targetDefId);
  const ownedFertile = matching.filter((m) => m.state === 'fertile').length;
  const ownedFeconde = matching.filter((m) => m.state === 'feconde').length;
  const missing = Math.max(0, needed - (ownedFertile + ownedFeconde));

  const parents: RecipeNode[] = [];
  if (missing > 0 && def.parents && depth < maxDepth) {
    for (const pid of def.parents) {
      const node = buildRecipeTree(pid, missing, stock, catalog, maxDepth, depth + 1);
      if (node) parents.push(node);
    }
  }

  return {
    def,
    ownedFertile,
    ownedFeconde,
    needed,
    missing,
    parents,
  };
}

function collectIntermediateTargets(node: RecipeNode, out: Map<string, number>) {
  if (node.missing <= 0) return;
  for (const p of node.parents) {
    if (p.missing > 0) {
      out.set(p.def.id, (out.get(p.def.id) ?? 0) + p.missing);
    }
    collectIntermediateTargets(p, out);
  }
}

/**
 * Génère un plan d'accouplements disjoints (chaque monture utilisée une seule fois) :
 * - Priorité 1 : objectifs fixés (directs puis étapes intermédiaires)
 * - Priorité 2 : tous les accouplements restants permettant d'augmenter la génération
 *   en filtrant les culs-de-sac déjà obtenus en succès (sauf si `includeDeadEnds = true`).
 *   Un parent déjà obtenu mais menant à un succès non débloqué est proposé :
 *   - en priorité s'il n'y en a pas assez en stock
 *   - en dernier recours si aucun meilleur accouplement n'est possible.
 * - Option : inclure les paires sans montée de génération
 */
export function computeOptimalStrategy(
  goals: Goal[],
  stock: MountInstance[],
  catalog: MountDefinition[],
  includeFertile: boolean,
  includeNoGenUp = false,
  allowHigherGenForLower = false,
  unlockedDefIds: string[] = [],
  includeDeadEnds = false,
  mountSalePrices: Record<string, MountSalePrice> = {}
): StrategyPairing[] {
  const byDefId = new Map(catalog.map((d) => [d.id, d]));
  const byInstId = new Map(stock.map((m) => [m.id, m]));
  const utility = computeRecipeUtility(catalog, goals, stock, unlockedDefIds);

  const eligible = stock.filter(
    (m) => m.state === 'feconde' || (includeFertile && m.state === 'fertile')
  );
  const males = eligible.filter((m) => m.sex === 'M');
  const females = eligible.filter((m) => m.sex === 'F');

  const sortedGoals = [...goals].sort((a, b) => {
    if (a.priority !== b.priority) return a.priority === 'high' ? -1 : 1;
    const ga = byDefId.get(a.targetDefId)?.gen ?? 0;
    const gb = byDefId.get(b.targetDefId)?.gen ?? 0;
    return gb - ga;
  });

  const usedIds = new Set<string>();
  const pairings: StrategyPairing[] = [];

  // === PRIORITÉ 1 : Objectifs fixés ===
  for (const goal of sortedGoals) {
    const targetDef = byDefId.get(goal.targetDefId);
    if (!targetDef) continue;

    const tree = buildRecipeTree(goal.targetDefId, goal.targetCount, stock, catalog, 4);
    const interMap = new Map<string, number>();
    if (tree) collectIntermediateTargets(tree, interMap);

    const targets: Array<{ defId: string; stepType: 'direct' | 'intermediate'; weight: number }> = [
      { defId: goal.targetDefId, stepType: 'direct', weight: goal.priority === 'high' ? 3 : 2 },
    ];
    for (const [defId] of interMap.entries()) {
      targets.push({ defId, stepType: 'intermediate', weight: 1 });
    }

    const candidates: StrategyPairing[] = [];
    for (const male of males) {
      if (usedIds.has(male.id)) continue;
      for (const female of females) {
        if (usedIds.has(female.id)) continue;
        const sim = simulateBreeding(
          buildBreedInputFromInstance(male, byInstId),
          buildBreedInputFromInstance(female, byInstId),
          catalog
        );
        if (!sim) continue;

        const maxParentGen = Math.max(
          byDefId.get(male.defId)?.gen ?? 0,
          byDefId.get(female.defId)?.gen ?? 0
        );

        let bestScore = 0;
        let bestPairing: StrategyPairing | null = null;
        for (const t of targets) {
          const tDef = byDefId.get(t.defId);
          if (!tDef) continue;
          // Règle : ne jamais utiliser une monture de génération >= cible (ex: Gen 7 pour Gen 7 ou moins)
          if (!allowHigherGenForLower && maxParentGen >= tDef.gen) continue;

          const outcome = sim.outcomes.find((o) => o.defId === t.defId);
          if (!outcome || outcome.probability <= 0) continue;
          const score = outcome.probability * t.weight;
          if (score > bestScore) {
            bestScore = score;
            bestPairing = {
              male,
              female,
              priorityGroup: 'goal',
              goalId: goal.id,
              targetDefId: t.defId,
              targetName: tDef.name,
              targetGen: tDef.gen,
              maxParentGen,
              targetProbability: outcome.probability,
              stepType: t.stepType,
              utilityReason: t.stepType === 'direct' ? 'goal' : 'intermediate',
              simulation: sim,
            };
          }
        }
        if (bestPairing) candidates.push(bestPairing);
      }
    }

    candidates.sort((a, b) => {
      if (a.stepType !== b.stepType) return a.stepType === 'direct' ? -1 : 1;
      return b.targetProbability - a.targetProbability;
    });

    for (const c of candidates) {
      if (usedIds.has(c.male.id) || usedIds.has(c.female.id)) continue;
      usedIds.add(c.male.id);
      usedIds.add(c.female.id);
      pairings.push(c);
    }
  }

  // === PRIORITÉ 2 : Montée de génération (filtrée par utilité) ===
  const strictGenUpCandidates: StrategyPairing[] = [];
  const fallbackGenUpCandidates: StrategyPairing[] = [];
  const otherCandidates: StrategyPairing[] = [];

  for (const male of males) {
    if (usedIds.has(male.id)) continue;
    for (const female of females) {
      if (usedIds.has(female.id)) continue;
      const sim = simulateBreeding(
        buildBreedInputFromInstance(male, byInstId),
        buildBreedInputFromInstance(female, byInstId),
        catalog
      );
      if (!sim || sim.outcomes.length === 0) continue;

      const maxParentGen = Math.max(
        byDefId.get(male.defId)?.gen ?? 0,
        byDefId.get(female.defId)?.gen ?? 0
      );

      if (sim.targetGen > maxParentGen) {
        const genUpOutcomes = sim.outcomes.filter((o) => o.gen > maxParentGen && o.probability > 0);
        const strictBest = genUpOutcomes.find((o) => utility.strictUsefulDefIds.has(o.defId));
        const fallbackBest = genUpOutcomes.find((o) => utility.fallbackParentDefIds.has(o.defId));
        const topOutcome = strictBest ?? fallbackBest ?? sim.outcomes.find((o) => o.isTarget) ?? sim.outcomes[0];

        if (strictBest) {
          const isNewSucces = !utility.unlockedSet.has(strictBest.defId);
          const strictProb = genUpOutcomes
            .filter((o) => utility.strictUsefulDefIds.has(o.defId))
            .reduce((acc, o) => acc + o.probability, 0);
          strictGenUpCandidates.push({
            male,
            female,
            priorityGroup: 'gen_up',
            targetDefId: strictBest.defId,
            targetName: strictBest.name,
            targetGen: strictBest.gen,
            maxParentGen,
            targetProbability: Math.round(strictProb * 10) / 10,
            stepType: 'gen_up',
            utilityReason: isNewSucces ? 'new_succes' : 'intermediate',
            simulation: sim,
          });
        } else if (fallbackBest) {
          const fbProb = genUpOutcomes
            .filter((o) => utility.fallbackParentDefIds.has(o.defId))
            .reduce((acc, o) => acc + o.probability, 0);
          fallbackGenUpCandidates.push({
            male,
            female,
            priorityGroup: 'gen_up',
            targetDefId: fallbackBest.defId,
            targetName: fallbackBest.name,
            targetGen: fallbackBest.gen,
            maxParentGen,
            targetProbability: Math.round(fbProb * 10) / 10,
            stepType: 'gen_up',
            utilityReason: 'fallback_parent',
            simulation: sim,
          });
        } else if (includeDeadEnds) {
          otherCandidates.push({
            male,
            female,
            priorityGroup: 'other',
            targetDefId: topOutcome.defId,
            targetName: topOutcome.name,
            targetGen: sim.targetGen,
            maxParentGen,
            targetProbability: topOutcome.probability,
            stepType: 'other',
            utilityReason: 'dead_end',
            simulation: sim,
          });
        }
      } else if (includeNoGenUp) {
        const strictOther = sim.outcomes.find(
          (o) => utility.strictUsefulDefIds.has(o.defId) && o.probability > 0
        );
        const fallbackOther = sim.outcomes.find(
          (o) => utility.fallbackParentDefIds.has(o.defId) && o.probability > 0
        );
        const picked = strictOther ?? fallbackOther ?? (includeDeadEnds ? sim.outcomes[0] : undefined);
        if (!picked) continue;

        otherCandidates.push({
          male,
          female,
          priorityGroup: 'other',
          targetDefId: picked.defId,
          targetName: picked.name,
          targetGen: picked.gen,
          maxParentGen,
          targetProbability: picked.probability,
          stepType: 'other',
          utilityReason: strictOther
            ? (!utility.unlockedSet.has(strictOther.defId) ? 'new_succes' : 'intermediate')
            : fallbackOther
              ? 'fallback_parent'
              : 'dead_end',
          simulation: sim,
        });
      }
    }
  }

  const sortGenUp = (a: StrategyPairing, b: StrategyPairing) => {
    if (a.targetGen !== b.targetGen) return b.targetGen - a.targetGen;
    const gainA = a.targetGen - a.maxParentGen;
    const gainB = b.targetGen - b.maxParentGen;
    if (gainA !== gainB) return gainB - gainA;
    return b.targetProbability - a.targetProbability;
  };

  strictGenUpCandidates.sort(sortGenUp);
  for (const c of strictGenUpCandidates) {
    if (usedIds.has(c.male.id) || usedIds.has(c.female.id)) continue;
    usedIds.add(c.male.id);
    usedIds.add(c.female.id);
    pairings.push(c);
  }

  fallbackGenUpCandidates.sort(sortGenUp);
  for (const c of fallbackGenUpCandidates) {
    if (usedIds.has(c.male.id) || usedIds.has(c.female.id)) continue;
    usedIds.add(c.male.id);
    usedIds.add(c.female.id);
    pairings.push(c);
  }

  // === PRIORITÉ 3 : Reproduction vente (culs-de-sac fécondes non invendables) ===
  // Apparie en priorité deux culs-de-sac entre elles (les 2 parents deviennent stériles à vendre),
  // puis sinon une cul-de-sac avec une autre monture féconde restante, peu importe le bébé.
  const saleBreedCandidates: Array<{
    pairing: StrategyPairing;
    bothDeadEndSale: boolean;
    rankSum: number;
    priceSum: number;
  }> = [];

  for (const male of males) {
    if (usedIds.has(male.id)) continue;
    const maleSale = isDeadEndForSale(male.defId, utility.deadEndDefIds, mountSalePrices);
    for (const female of females) {
      if (usedIds.has(female.id)) continue;
      const femaleSale = isDeadEndForSale(female.defId, utility.deadEndDefIds, mountSalePrices);
      if (!maleSale && !femaleSale) continue;

      const sim = simulateBreeding(
        buildBreedInputFromInstance(male, byInstId),
        buildBreedInputFromInstance(female, byInstId),
        catalog
      );
      if (!sim || sim.outcomes.length === 0) continue;

      const maxParentGen = Math.max(
        byDefId.get(male.defId)?.gen ?? 0,
        byDefId.get(female.defId)?.gen ?? 0
      );
      const topOutcome = sim.outcomes.find((o) => o.isTarget) ?? sim.outcomes[0];
      const maleEntry = mountSalePrices[male.defId];
      const femaleEntry = mountSalePrices[female.defId];
      const rankSum =
        (maleSale ? sellabilityRank(maleEntry?.sellability) : 4) +
        (femaleSale ? sellabilityRank(femaleEntry?.sellability) : 4);
      const priceSum =
        (maleSale ? (maleEntry?.priceLvl200 ?? 0) : 0) +
        (femaleSale ? (femaleEntry?.priceLvl200 ?? 0) : 0);

      saleBreedCandidates.push({
        pairing: {
          male,
          female,
          priorityGroup: 'sale_breed',
          targetDefId: topOutcome.defId,
          targetName: topOutcome.name,
          targetGen: topOutcome.gen,
          maxParentGen,
          targetProbability: topOutcome.probability,
          stepType: 'other',
          utilityReason: 'dead_end_sale',
          simulation: sim,
        },
        bothDeadEndSale: maleSale && femaleSale,
        rankSum,
        priceSum,
      });
    }
  }

  saleBreedCandidates.sort((a, b) => {
    if (a.bothDeadEndSale !== b.bothDeadEndSale) return a.bothDeadEndSale ? -1 : 1;
    if (a.rankSum !== b.rankSum) return a.rankSum - b.rankSum;
    if (b.priceSum !== a.priceSum) return b.priceSum - a.priceSum;
    return b.pairing.maxParentGen - a.pairing.maxParentGen;
  });

  for (const c of saleBreedCandidates) {
    if (usedIds.has(c.pairing.male.id) || usedIds.has(c.pairing.female.id)) continue;
    usedIds.add(c.pairing.male.id);
    usedIds.add(c.pairing.female.id);
    pairings.push(c.pairing);
  }

  if (includeNoGenUp || includeDeadEnds) {
    otherCandidates.sort((a, b) => {
      if (a.targetGen !== b.targetGen) return b.targetGen - a.targetGen;
      return b.targetProbability - a.targetProbability;
    });
    for (const c of otherCandidates) {
      if (usedIds.has(c.male.id) || usedIds.has(c.female.id)) continue;
      usedIds.add(c.male.id);
      usedIds.add(c.female.id);
      pairings.push(c);
    }
  }

  return pairings;
}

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

export interface UsefulOutcomeSummary {
  defId: string;
  name: string;
  gen: number;
  probability: number;
}

export interface ReservationInfo {
  reservedMountId: string;
  partner: MountInstance;
  partnerName: string;
  targetName: string;
  targetGen: number;
  probability: number;
  reason: string;
}

export type StrategyPoolMode = 'feconde' | 'feconde_fertile' | 'inventory' | 'sandbox';

export interface StrategyPairing {
  male: MountInstance;
  female: MountInstance;
  priorityGroup: 'goal' | 'gen_up' | 'sale_breed' | 'other';
  goalId?: string;
  targetDefId: string;
  targetName: string;
  targetGen: number;
  maxParentGen: number;
  targetProbability: number; // % chance totale d'issue positive (somme des usefulOutcomes)
  usefulOutcomes?: UsefulOutcomeSummary[]; // toutes les issues utiles qui composent targetProbability
  reservedBy?: ReservationInfo; // renseigné si une monture féconde a un meilleur couple potentiel avec une fertile
  isVirtual?: boolean; // true en mode Bac à sable (couples théoriques du catalogue)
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

/**
 * Un objectif est considéré atteint dès que le stock actif (fertile + feconde) >= targetCount.
 */
export function isGoalFulfilled(goal: Goal, stock: MountInstance[]): boolean {
  const activeCount = stock.filter(
    (m) => m.defId === goal.targetDefId && (m.state === 'fertile' || m.state === 'feconde')
  ).length;
  return activeCount >= goal.targetCount;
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
    if (isGoalFulfilled(g, stock)) continue;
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
  poolMode: StrategyPoolMode,
  includeNoGenUp = false,
  allowHigherGenForLower = false,
  unlockedDefIds: string[] = [],
  includeDeadEnds = false,
  mountSalePrices: Record<string, MountSalePrice> = {},
  includeFallbackParents = false,
  includeReserved = false
): StrategyPairing[] {
  const byDefId = new Map(catalog.map((d) => [d.id, d]));
  const isSandbox = poolMode === 'sandbox';
  const activeGoals = goals.filter((g) => !isGoalFulfilled(g, stock));
  const utility = computeRecipeUtility(catalog, activeGoals, stock, unlockedDefIds);

  const defOrderIndex = new Map<string, number>();
  catalog.forEach((d, idx) => defOrderIndex.set(d.id, idx));

  const virtualMounts: MountInstance[] = isSandbox
    ? catalog.flatMap((def) => {
        const sp = stock[0]?.species ?? goals[0]?.species ?? 'dd';
        const now = '';
        return [
          {
            id: `sandbox:M:${def.id}`,
            species: sp,
            defId: def.id,
            code: `${def.genCode}${def.num}1`,
            sex: 'M' as const,
            state: 'feconde' as const,
            isWild: false,
            createdAt: now,
          },
          {
            id: `sandbox:F:${def.id}`,
            species: sp,
            defId: def.id,
            code: `${def.genCode}${def.num}2`,
            sex: 'F' as const,
            state: 'feconde' as const,
            isWild: false,
            createdAt: now,
          },
        ];
      })
    : [];

  const eligible = isSandbox
    ? virtualMounts
    : stock.filter((m) => {
        if (poolMode === 'feconde') return m.state === 'feconde';
        if (poolMode === 'feconde_fertile') return m.state === 'feconde' || m.state === 'fertile';
        return true; // 'inventory' : fécondes + fertiles + stériles
      });
  const byInstId = new Map(eligible.map((m) => [m.id, m]));
  const males = eligible.filter((m) => m.sex === 'M');
  const females = eligible.filter((m) => m.sex === 'F');
  const shouldSkipSymmetric = (male: MountInstance, female: MountInstance) => {
    if (!isSandbox) return false;
    return (defOrderIndex.get(male.defId) ?? 0) > (defOrderIndex.get(female.defId) ?? 0);
  };
  const isDeadEndMismatch = (male: MountInstance, female: MountInstance) =>
    utility.deadEndDefIds.has(male.defId) !== utility.deadEndDefIds.has(female.defId);

  // === Analyse de réservation (coût d'opportunité) ===
  // Si on ne montre que les fécondes, on repère pour chaque monture féconde
  // son meilleur usage strictement supérieur avec une partenaire fertile encore à préparer.
  const bestPotentialByMount = new Map<
    string,
    { tier: number; partner: MountInstance; targetName: string; targetGen: number; probability: number; reason: string }
  >();
  if (poolMode === 'feconde') {
    const allActive = stock.filter((m) => m.state === 'feconde' || m.state === 'fertile');
    const allM = allActive.filter((m) => m.sex === 'M');
    const allF = allActive.filter((m) => m.sex === 'F');
    const directGoalSet = new Set(activeGoals.map((g) => g.targetDefId));
    const goalInterSet = new Set<string>();
    for (const g of activeGoals) {
      const tree = buildRecipeTree(g.targetDefId, g.targetCount, stock, catalog, 4);
      if (tree) {
        const inter = new Map<string, number>();
        collectIntermediateTargets(tree, inter);
        for (const [defId, missing] of inter.entries()) {
          if (missing > 0) goalInterSet.add(defId);
        }
      }
    }

    const recordPotential = (
      fecondeMount: MountInstance,
      fertilePartner: MountInstance,
      tier: number,
      targetName: string,
      targetGen: number,
      probability: number,
      reason: string
    ) => {
      const cur = bestPotentialByMount.get(fecondeMount.id);
      if (!cur || tier > cur.tier || (tier === cur.tier && probability > cur.probability)) {
        bestPotentialByMount.set(fecondeMount.id, {
          tier,
          partner: fertilePartner,
          targetName,
          targetGen,
          probability,
          reason,
        });
      }
    };

    for (const m of allM) {
      for (const f of allF) {
        if (isDeadEndMismatch(m, f)) continue;
        // On ne réserve qu'une monture féconde pour un partenaire fertile
        const isMFertileOnly = m.state === 'feconde' && f.state === 'fertile';
        const isFFertileOnly = f.state === 'feconde' && m.state === 'fertile';
        if (!isMFertileOnly && !isFFertileOnly) continue;

        const sim = simulateBreeding(
          buildBreedInputFromInstance(m, byInstId),
          buildBreedInputFromInstance(f, byInstId),
          catalog
        );
        if (!sim || sim.outcomes.length === 0) continue;
        const maxPG = Math.max(byDefId.get(m.defId)?.gen ?? 0, byDefId.get(f.defId)?.gen ?? 0);

        let bestTier = 0;
        let bestOut: (typeof sim.outcomes)[number] | null = null;
        let bestProb = 0;
        let bestReason = '';

        for (const o of sim.outcomes) {
          if (o.probability <= 0) continue;
          if (o.defId === m.defId || o.defId === f.defId) continue;

          if (directGoalSet.has(o.defId) && (allowHigherGenForLower || o.gen > maxPG)) {
            if (bestTier < 3) {
              bestTier = 3;
              bestOut = o;
              bestProb = o.probability;
              bestReason = 'objectif direct';
            } else if (bestTier === 3) {
              bestProb += o.probability;
            }
          } else if (goalInterSet.has(o.defId) && (allowHigherGenForLower || o.gen > maxPG)) {
            if (bestTier < 3) {
              bestTier = 3;
              bestOut = o;
              bestProb = o.probability;
              bestReason = 'étape objectif';
            } else if (bestTier === 3) {
              bestProb += o.probability;
            }
          } else if (o.gen > maxPG && utility.strictUsefulDefIds.has(o.defId)) {
            const isNew = !utility.unlockedSet.has(o.defId);
            const tier = isNew ? 2 : 1;
            if (bestTier < tier) {
              bestTier = tier;
              bestOut = o;
              bestProb = o.probability;
              bestReason = isNew ? 'nouveau succès' : 'parent manquant';
            } else if (bestTier === tier) {
              bestProb += o.probability;
            }
          }
        }

        if (bestTier > 0 && bestOut) {
          if (isMFertileOnly) {
            recordPotential(m, f, bestTier, bestOut.name, bestOut.gen, Math.round(bestProb * 10) / 10, bestReason);
          } else {
            recordPotential(f, m, bestTier, bestOut.name, bestOut.gen, Math.round(bestProb * 10) / 10, bestReason);
          }
        }
      }
    }
  }

  const getReservationFor = (
    male: MountInstance,
    female: MountInstance,
    pairingTier: number
  ): ReservationInfo | undefined => {
    if (poolMode !== 'feconde') return undefined;
    for (const mount of [male, female]) {
      const pot = bestPotentialByMount.get(mount.id);
      if (pot && pot.tier > pairingTier) {
        return {
          reservedMountId: mount.id,
          partner: pot.partner,
          partnerName: byDefId.get(pot.partner.defId)?.name ?? pot.partner.defId,
          targetName: pot.targetName,
          targetGen: pot.targetGen,
          probability: pot.probability,
          reason: pot.reason,
        };
      }
    }
    return undefined;
  };

  const sortedGoals = [...activeGoals].sort((a, b) => {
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
      if (!isSandbox && usedIds.has(male.id)) continue;
      for (const female of females) {
        if (!isSandbox && usedIds.has(female.id)) continue;
        if (shouldSkipSymmetric(male, female)) continue;
        if (isDeadEndMismatch(male, female)) continue;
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
          // Règle : ne jamais utiliser une monture X pour obtenir X
          if (t.defId === male.defId || t.defId === female.defId) continue;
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
              targetProbability: Math.round(outcome.probability * 10) / 10,
              usefulOutcomes: [
                {
                  defId: t.defId,
                  name: tDef.name,
                  gen: tDef.gen,
                  probability: Math.round(outcome.probability * 10) / 10,
                },
              ],
              stepType: t.stepType,
              utilityReason: t.stepType === 'direct' ? 'goal' : 'intermediate',
              isVirtual: isSandbox,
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

    if (isSandbox) {
      // En bac à sable, on garde le meilleur couple théorique par cible distincte
      const seenTargets = new Set<string>();
      for (const c of candidates) {
        if (seenTargets.has(c.targetDefId)) continue;
        seenTargets.add(c.targetDefId);
        pairings.push(c);
        if (seenTargets.size >= 8) break;
      }
    } else {
      for (const c of candidates) {
        if (usedIds.has(c.male.id) || usedIds.has(c.female.id)) continue;
        usedIds.add(c.male.id);
        usedIds.add(c.female.id);
        pairings.push(c);
      }
    }
  }

  // === PRIORITÉ 2 : Montée de génération (filtrée par utilité) ===
  const strictGenUpCandidates: StrategyPairing[] = [];
  const fallbackGenUpCandidates: StrategyPairing[] = [];
  const otherCandidates: StrategyPairing[] = [];

  for (const male of males) {
    if (!isSandbox && usedIds.has(male.id)) continue;
    for (const female of females) {
      if (!isSandbox && usedIds.has(female.id)) continue;
      if (shouldSkipSymmetric(male, female)) continue;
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
      const isNotParent = (defId: string) => defId !== male.defId && defId !== female.defId;

      if (sim.targetGen > maxParentGen) {
        const genUpOutcomes = sim.outcomes.filter(
          (o) => o.gen > maxParentGen && o.probability > 0 && isNotParent(o.defId)
        );
        const strictOutcomes = genUpOutcomes
          .filter((o) => utility.strictUsefulDefIds.has(o.defId))
          .sort((a, b) => b.probability - a.probability);
        const fallbackOutcomes = genUpOutcomes
          .filter((o) => utility.fallbackParentDefIds.has(o.defId))
          .sort((a, b) => b.probability - a.probability);

        const topOutcome =
          strictOutcomes[0] ??
          fallbackOutcomes[0] ??
          sim.outcomes.find((o) => o.isTarget && isNotParent(o.defId)) ??
          sim.outcomes.find((o) => isNotParent(o.defId)) ??
          sim.outcomes[0];

        if (strictOutcomes.length > 0) {
          const hasNewSucces = strictOutcomes.some((o) => !utility.unlockedSet.has(o.defId));
          const strictProb = strictOutcomes.reduce((acc, o) => acc + o.probability, 0);
          const maxGen = Math.max(...strictOutcomes.map((o) => o.gen));
          const tier = hasNewSucces ? 2 : 1;
          const reservedBy = getReservationFor(male, female, tier);
          if (!reservedBy || includeReserved) {
            strictGenUpCandidates.push({
              male,
              female,
              priorityGroup: 'gen_up',
              targetDefId: strictOutcomes[0].defId,
              targetName: strictOutcomes[0].name,
              targetGen: maxGen,
              maxParentGen,
              targetProbability: Math.round(strictProb * 10) / 10,
              usefulOutcomes: strictOutcomes.map((o) => ({
                defId: o.defId,
                name: o.name,
                gen: o.gen,
                probability: Math.round(o.probability * 10) / 10,
              })),
              reservedBy,
              stepType: 'gen_up',
              utilityReason: hasNewSucces ? 'new_succes' : 'intermediate',
              simulation: sim,
            });
          }
        } else if (fallbackOutcomes.length > 0 && includeFallbackParents) {
          const fbProb = fallbackOutcomes.reduce((acc, o) => acc + o.probability, 0);
          const maxGen = Math.max(...fallbackOutcomes.map((o) => o.gen));
          const reservedBy = getReservationFor(male, female, 0);
          if (!reservedBy || includeReserved) {
            fallbackGenUpCandidates.push({
              male,
              female,
              priorityGroup: 'gen_up',
              targetDefId: fallbackOutcomes[0].defId,
              targetName: fallbackOutcomes[0].name,
              targetGen: maxGen,
              maxParentGen,
              targetProbability: Math.round(fbProb * 10) / 10,
              usefulOutcomes: fallbackOutcomes.map((o) => ({
                defId: o.defId,
                name: o.name,
                gen: o.gen,
                probability: Math.round(o.probability * 10) / 10,
              })),
              reservedBy,
              stepType: 'gen_up',
              utilityReason: 'fallback_parent',
              simulation: sim,
            });
          }
        } else if (includeDeadEnds && isNotParent(topOutcome.defId)) {
          otherCandidates.push({
            male,
            female,
            priorityGroup: 'other',
            targetDefId: topOutcome.defId,
            targetName: topOutcome.name,
            targetGen: topOutcome.gen,
            maxParentGen,
            targetProbability: Math.round(topOutcome.probability * 10) / 10,
            usefulOutcomes: [
              {
                defId: topOutcome.defId,
                name: topOutcome.name,
                gen: topOutcome.gen,
                probability: Math.round(topOutcome.probability * 10) / 10,
              },
            ],
            stepType: 'other',
            utilityReason: 'dead_end',
            simulation: sim,
          });
        }
      } else if (includeNoGenUp) {
        const strictOther = sim.outcomes.find(
          (o) => isNotParent(o.defId) && utility.strictUsefulDefIds.has(o.defId) && o.probability > 0
        );
        const fallbackOther =
          includeFallbackParents
            ? sim.outcomes.find(
                (o) => isNotParent(o.defId) && utility.fallbackParentDefIds.has(o.defId) && o.probability > 0
              )
            : undefined;
        const deadEndPick = includeDeadEnds
          ? sim.outcomes.find((o) => isNotParent(o.defId) && o.probability > 0)
          : undefined;
        const picked = strictOther ?? fallbackOther ?? deadEndPick;
        if (!picked) continue;

        otherCandidates.push({
          male,
          female,
          priorityGroup: 'other',
          targetDefId: picked.defId,
          targetName: picked.name,
          targetGen: picked.gen,
          maxParentGen,
          targetProbability: Math.round(picked.probability * 10) / 10,
          usefulOutcomes: [
            {
              defId: picked.defId,
              name: picked.name,
              gen: picked.gen,
              probability: Math.round(picked.probability * 10) / 10,
            },
          ],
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

  // Classement : nouveaux succès > parents manquants > parents déjà obtenus,
  // puis score pondéré (probabilité totale positive × bonus de saut de génération),
  // puis génération cible décroissante.
  const utilityTier = (p: StrategyPairing) => {
    if (p.utilityReason === 'new_succes') return 2;
    if (p.utilityReason === 'intermediate') return 1;
    return 0;
  };
  const sortGenUp = (a: StrategyPairing, b: StrategyPairing) => {
    const resA = a.reservedBy ? 1 : 0;
    const resB = b.reservedBy ? 1 : 0;
    if (resA !== resB) return resA - resB;

    const tierA = utilityTier(a);
    const tierB = utilityTier(b);
    if (tierA !== tierB) return tierB - tierA;

    const gainA = Math.max(1, a.targetGen - a.maxParentGen);
    const gainB = Math.max(1, b.targetGen - b.maxParentGen);
    const scoreA = a.targetProbability * (1 + (gainA - 1) * 0.25);
    const scoreB = b.targetProbability * (1 + (gainB - 1) * 0.25);
    if (Math.abs(scoreB - scoreA) > 0.5) return scoreB - scoreA;

    if (a.targetGen !== b.targetGen) return b.targetGen - a.targetGen;
    return b.targetProbability - a.targetProbability;
  };

  strictGenUpCandidates.sort(sortGenUp);
  if (isSandbox) {
    const seenPairs = new Set<string>();
    let added = 0;
    for (const c of strictGenUpCandidates) {
      const k = `${c.targetDefId}:${c.male.defId}:${c.female.defId}`;
      if (seenPairs.has(k)) continue;
      seenPairs.add(k);
      pairings.push({ ...c, isVirtual: true });
      added += 1;
      if (added >= 40) break;
    }
  } else {
    for (const c of strictGenUpCandidates) {
      if (usedIds.has(c.male.id) || usedIds.has(c.female.id)) continue;
      usedIds.add(c.male.id);
      usedIds.add(c.female.id);
      pairings.push(c);
    }
  }

  fallbackGenUpCandidates.sort(sortGenUp);
  if (isSandbox) {
    let added = 0;
    for (const c of fallbackGenUpCandidates) {
      pairings.push({ ...c, isVirtual: true });
      added += 1;
      if (added >= 20) break;
    }
  } else {
    for (const c of fallbackGenUpCandidates) {
      if (usedIds.has(c.male.id) || usedIds.has(c.female.id)) continue;
      usedIds.add(c.male.id);
      usedIds.add(c.female.id);
      pairings.push(c);
    }
  }

  // === PRIORITÉ 3 : Reproduction vente (culs-de-sac fécondes non invendables) ===
  // Apparie en priorité deux culs-de-sac entre elles (les 2 parents deviennent stériles à vendre),
  // puis sinon une cul-de-sac avec une autre monture féconde restante, peu importe le bébé.
  if (!isSandbox) {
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
        if (!maleSale || !femaleSale) continue;

        const reservedBy = getReservationFor(male, female, 0);
        if (reservedBy && !includeReserved) continue;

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
            targetProbability: Math.round(topOutcome.probability * 10) / 10,
            reservedBy,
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
  }

  if (includeNoGenUp || includeDeadEnds) {
    otherCandidates.sort((a, b) => {
      if (a.targetGen !== b.targetGen) return b.targetGen - a.targetGen;
      return b.targetProbability - a.targetProbability;
    });
    if (isSandbox) {
      let added = 0;
      for (const c of otherCandidates) {
        pairings.push({ ...c, isVirtual: true });
        added += 1;
        if (added >= 40) break;
      }
    } else {
      for (const c of otherCandidates) {
        if (usedIds.has(c.male.id) || usedIds.has(c.female.id)) continue;
        usedIds.add(c.male.id);
        usedIds.add(c.female.id);
        pairings.push(c);
      }
    }
  }

  return pairings;
}

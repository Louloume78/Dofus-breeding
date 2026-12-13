import { simulateBreeding } from './genetics';
import type {
  BreedingResult,
  Goal,
  MountDefinition,
  MountInstance,
} from './types';

export interface StrategyPairing {
  male: MountInstance;
  female: MountInstance;
  priorityGroup: 'goal' | 'gen_up' | 'other';
  goalId?: string;
  targetDefId: string;
  targetName: string;
  targetGen: number;
  maxParentGen: number;
  targetProbability: number; // % chance to obtain the target mount (or gen-up total)
  stepType: 'direct' | 'intermediate' | 'gen_up' | 'other';
  simulation: BreedingResult;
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
 *   (génération cible la plus haute d'abord, puis meilleure probabilité)
 * - Option : inclure les paires sans montée de génération
 */
export function computeOptimalStrategy(
  goals: Goal[],
  stock: MountInstance[],
  catalog: MountDefinition[],
  includeFertile: boolean,
  includeNoGenUp = false,
  allowHigherGenForLower = false
): StrategyPairing[] {
  const byDefId = new Map(catalog.map((d) => [d.id, d]));
  const byInstId = new Map(stock.map((m) => [m.id, m]));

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

  // === PRIORITÉ 2 : Montée de génération (génération la plus haute d'abord) ===
  const genUpCandidates: StrategyPairing[] = [];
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
      const topOutcome = sim.outcomes.find((o) => o.isTarget) ?? sim.outcomes[0];

      if (sim.targetGen > maxParentGen) {
        genUpCandidates.push({
          male,
          female,
          priorityGroup: 'gen_up',
          targetDefId: topOutcome.defId,
          targetName: topOutcome.name,
          targetGen: sim.targetGen,
          maxParentGen,
          targetProbability: sim.targetTotalPct,
          stepType: 'gen_up',
          simulation: sim,
        });
      } else if (includeNoGenUp) {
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
          simulation: sim,
        });
      }
    }
  }

  genUpCandidates.sort((a, b) => {
    if (a.targetGen !== b.targetGen) return b.targetGen - a.targetGen;
    const gainA = a.targetGen - a.maxParentGen;
    const gainB = b.targetGen - b.maxParentGen;
    if (gainA !== gainB) return gainB - gainA;
    return b.targetProbability - a.targetProbability;
  });

  for (const c of genUpCandidates) {
    if (usedIds.has(c.male.id) || usedIds.has(c.female.id)) continue;
    usedIds.add(c.male.id);
    usedIds.add(c.female.id);
    pairings.push(c);
  }

  if (includeNoGenUp) {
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

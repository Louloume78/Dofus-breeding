import { computeRecipeUtility, isDeadEndForSale } from './optimizer';
import { analyzeSexBalance } from './sexBalance';
import type { FuelTierMix, Goal, MountDefinition, MountInstance, MountSalePrice } from './types';

export type EnclosPriorityCategory = 'goal' | 'gen_up' | 'dead_end_sale' | 'balance' | 'filler';

export interface RankedFertileMount {
  mount: MountInstance;
  category: EnclosPriorityCategory;
  rank: number; // 0 = goal, 1 = gen_up, 2 = dead_end_sale, 3 = balance, 4 = filler
  badge: string;
  reason: string;
  gen: number;
}

/**
 * Classe les montures fertiles disponibles pour la mise en enclos selon :
 * 1. Objectifs (directs ou intermédiaires)
 * 2. Montée de génération (utile à un succès non obtenu + partenaire compatible)
 * 3. Culs-de-sac à vendre (non invendables) pour les passer en féconde puis accoupler
 * 4. Équilibre des sexes (comble un manque sur les recettes directes)
 * 5. Remplissage (le reste, dont les culs-de-sac invendables)
 */
export function rankFertilesForEnclos(
  availableFertiles: MountInstance[],
  allSpeciesMounts: MountInstance[],
  catalog: MountDefinition[],
  goals: Goal[],
  unlockedDefIds: string[] = [],
  mountSalePrices: Record<string, MountSalePrice> = {}
): RankedFertileMount[] {
  const byDefId = new Map(catalog.map((d) => [d.id, d]));
  const utility = computeRecipeUtility(catalog, goals, allSpeciesMounts, unlockedDefIds);
  const balance = analyzeSexBalance(allSpeciesMounts, catalog, goals, {
    includeFertile: true,
    margin: 0,
  });

  // Direct recipe partners map
  const partnersByDef = new Map<string, Set<string>>();
  const addPartner = (a: string, b: string) => {
    if (!partnersByDef.has(a)) partnersByDef.set(a, new Set());
    if (!partnersByDef.has(b)) partnersByDef.set(b, new Set());
    partnersByDef.get(a)!.add(b);
    partnersByDef.get(b)!.add(a);
  };
  for (const def of catalog) {
    if (def.parents) addPartner(def.parents[0], def.parents[1]);
    if (def.altParents) {
      for (const [a, b] of def.altParents) addPartner(a, b);
    }
  }

  // Opposite-sex active mounts available (feconde or fertile) by defId
  const activeMalesByDef = new Map<string, number>();
  const activeFemalesByDef = new Map<string, number>();
  for (const m of allSpeciesMounts) {
    if (m.state !== 'feconde' && m.state !== 'fertile') continue;
    if (m.sex === 'M') activeMalesByDef.set(m.defId, (activeMalesByDef.get(m.defId) ?? 0) + 1);
    else activeFemalesByDef.set(m.defId, (activeFemalesByDef.get(m.defId) ?? 0) + 1);
  }

  // Needed defId|sex pairs from sex balance recommendations
  const balanceNeededKeys = new Set<string>();
  for (const rec of balance.buyExactRecommendations) {
    balanceNeededKeys.add(`${rec.def.id}|${rec.sex}`);
  }

  const ranked = availableFertiles.map((mount): RankedFertileMount => {
    const def = byDefId.get(mount.defId);
    const gen = def?.gen ?? 1;
    const isGoal = utility.goalRelevantDefIds.has(mount.defId);

    if (isGoal) {
      return {
        mount,
        category: 'goal',
        rank: 0,
        badge: 'Objectif',
        reason: 'Liée à un objectif actif (direct ou intermédiaire)',
        gen,
      };
    }

    // Check if mount can pair with an opposite-sex partner to produce a useful higher-gen child
    const partners = partnersByDef.get(mount.defId);
    let canUsefulGenUp = false;
    let isBalanceNeeded = balanceNeededKeys.has(`${mount.defId}|${mount.sex}`);

    if (partners) {
      const oppMap = mount.sex === 'M' ? activeFemalesByDef : activeMalesByDef;
      for (const pid of partners) {
        if ((oppMap.get(pid) ?? 0) <= 0) continue;
        // Look at children of (mount.defId, pid)
        const children = utility.childrenByParent.get(mount.defId);
        if (!children) continue;
        const pChildren = utility.childrenByParent.get(pid);
        if (!pChildren) continue;
        for (const cid of children) {
          if (!pChildren.has(cid)) continue;
          const cDef = byDefId.get(cid);
          const pDef = byDefId.get(pid);
          if (!cDef || !pDef) continue;
          const maxP = Math.max(gen, pDef.gen);
          if (cDef.gen > maxP && utility.strictUsefulDefIds.has(cid)) {
            canUsefulGenUp = true;
            break;
          }
        }
        if (canUsefulGenUp) break;
      }
    }

    // Fallback sex-balance check: variety has fewer of this sex than the opposite sex
    if (!isBalanceNeeded) {
      const v = balance.varieties.find((item) => item.def.id === mount.defId);
      if (v) {
        if (mount.sex === 'M' && v.malesCount < v.femalesCount) isBalanceNeeded = true;
        if (mount.sex === 'F' && v.femalesCount < v.malesCount) isBalanceNeeded = true;
      }
    }

    if (canUsefulGenUp) {
      return {
        mount,
        category: 'gen_up',
        rank: 1,
        badge: 'Montée gén.',
        reason: 'Partenaire dispo pour monter en gén. vers un succès non obtenu',
        gen,
      };
    }

    if (isDeadEndForSale(mount.defId, utility.deadEndDefIds, mountSalePrices)) {
      return {
        mount,
        category: 'dead_end_sale',
        rank: 2,
        badge: 'À vendre',
        reason: 'Cul-de-sac à passer en féconde puis accoupler pour obtenir une stérile à vendre',
        gen,
      };
    }

    if (isBalanceNeeded) {
      return {
        mount,
        category: 'balance',
        rank: 3,
        badge: 'Équilibre',
        reason: 'Rééquilibre les sexes (déficitaire ou utile en partenaire)',
        gen,
      };
    }

    return {
      mount,
      category: 'filler',
      rank: 4,
      badge: 'Remplissage',
      reason: 'Uniquement pour combler les places vides dans l’enclos',
      gen,
    };
  });

  ranked.sort((a, b) => {
    if (a.rank !== b.rank) return a.rank - b.rank;
    if (a.gen !== b.gen) return b.gen - a.gen;
    const nA = byDefId.get(a.mount.defId)?.name ?? a.mount.defId;
    const nB = byDefId.get(b.mount.defId)?.name ?? b.mount.defId;
    return nA.localeCompare(nB, 'fr');
  });

  return ranked;
}

export const ENCLOS_CAPACITY = 10;
export const BASE_GAUGE_POINTS = 20000; // 20 000 pts -> 5h33m20s at Tier 1 (10 pts / 10s)
export const FUEL_STEP_POINTS = 2000;   // Chaque unité de carburant vaut 2 000 pts
export const FUEL_MAX_UNITS = BASE_GAUGE_POINTS / FUEL_STEP_POINTS; // 10 unités pour 20 000 pts

/**
 * Normalise un mix stocké en % vers des quantités entières (multiples de 2 000 pts, total = 10).
 * Le Tier 1 est toujours le complément des Tiers 2, 3 et 4 pour atteindre 20 000 pts.
 */
export function fuelMixToUnits(mix: FuelTierMix): FuelTierMix {
  const totalPct = mix.tier1 + mix.tier2 + mix.tier3 + mix.tier4;
  if (totalPct <= 0) return { tier1: FUEL_MAX_UNITS, tier2: 0, tier3: 0, tier4: 0 };
  const toU = (pct: number) => Math.max(0, Math.round((pct / totalPct) * FUEL_MAX_UNITS));
  let tier4 = Math.min(FUEL_MAX_UNITS, toU(mix.tier4));
  let tier3 = Math.min(FUEL_MAX_UNITS - tier4, toU(mix.tier3));
  let tier2 = Math.min(FUEL_MAX_UNITS - tier4 - tier3, toU(mix.tier2));
  const tier1 = Math.max(0, FUEL_MAX_UNITS - (tier2 + tier3 + tier4));
  return { tier1, tier2, tier3, tier4 };
}

/**
 * Convertit des quantités (0..10) vers le format stocké (FuelTierMix).
 */
export function fuelUnitsToMix(units: FuelTierMix): FuelTierMix {
  const t4 = Math.max(0, Math.min(FUEL_MAX_UNITS, Math.round(units.tier4)));
  const t3 = Math.max(0, Math.min(FUEL_MAX_UNITS - t4, Math.round(units.tier3)));
  const t2 = Math.max(0, Math.min(FUEL_MAX_UNITS - t4 - t3, Math.round(units.tier2)));
  const t1 = Math.max(0, FUEL_MAX_UNITS - (t2 + t3 + t4));
  return {
    tier1: t1 * 10,
    tier2: t2 * 10,
    tier3: t3 * 10,
    tier4: t4 * 10,
  };
}

/**
 * Nombre d'enclos publics débloqués selon le niveau Éleveur (Devblog Dofus 3.3+) :
 * 0-39: 1 | 40-79: 2 | 80-119: 3 | 120-159: 4 | 160-199: 5 | 200: 6
 */
export function unlockedEnclosCount(breederLevel: number): number {
  const lvl = Math.max(0, Math.min(200, Math.floor(breederLevel)));
  if (lvl >= 200) return 6;
  return Math.min(6, Math.floor(lvl / 40) + 1);
}

/**
 * Calcule la durée (en secondes) pour remplir une jauge de 20 000 pts
 * selon le mix de tiers de carburant (Tier 1 = 1 pt/s -> 5h33min20s).
 */
export function computeFuelDurationSec(mix: FuelTierMix): number {
  const totalPct = mix.tier1 + mix.tier2 + mix.tier3 + mix.tier4;
  if (totalPct <= 0) return BASE_GAUGE_POINTS;
  const f1 = mix.tier1 / totalPct;
  const f2 = mix.tier2 / totalPct;
  const f3 = mix.tier3 / totalPct;
  const f4 = mix.tier4 / totalPct;
  // Somme des temps par portion de jauge : (20000 * fi) / vitesse_i
  const seconds =
    BASE_GAUGE_POINTS * (f1 / 1 + f2 / 2 + f3 / 3 + f4 / 4);
  return Math.round(seconds);
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h}h ${String(m).padStart(2, '0')}min`;
  if (m > 0) return `${m}min ${String(sec).padStart(2, '0')}s`;
  return `${sec}s`;
}

export function formatClockTime(epochMs: number): string {
  return new Date(epochMs).toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const DEFAULT_TIER_MIX: FuelTierMix = {
  tier1: 100,
  tier2: 0,
  tier3: 0,
  tier4: 0,
};

export const FUEL_PRESETS: Array<{ label: string; mix: FuelTierMix }> = [
  { label: 'Tier 1 (5h 33)', mix: { tier1: 100, tier2: 0, tier3: 0, tier4: 0 } },
  { label: 'Tier 2 (2h 47)', mix: { tier1: 0, tier2: 100, tier3: 0, tier4: 0 } },
  { label: 'Tier 3 (1h 51)', mix: { tier1: 0, tier2: 0, tier3: 100, tier4: 0 } },
  { label: 'Tier 4 (1h 23)', mix: { tier1: 0, tier2: 0, tier3: 0, tier4: 100 } },
  { label: 'Mix 5/5 T1-T2', mix: { tier1: 50, tier2: 50, tier3: 0, tier4: 0 } },
];

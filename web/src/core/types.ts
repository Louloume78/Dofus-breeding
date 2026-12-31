export type Species = 'dragodinde' | 'volkorne' | 'muldo';
export type Sex = 'M' | 'F';
export type FertilityState = 'fertile' | 'feconde' | 'sterile';

export interface StatBonus {
  value: string;
  label: string;
}

export interface MountDefinition {
  id: string;                 // e.g. "dd:001"
  species: Species;
  gen: number;                // 1..10
  genCode: number;            // 0..9 (used in GNNS)
  num: string;                // "01", "02", ...
  name: string;               // normalized display name
  isPure: boolean;            // true = monocolore, false = bicolore
  parents?: [string, string];           // primary recipe parent defIds
  altParents?: Array<[string, string]>; // additional valid recipes (Volkornes / Muldos)
  stats: StatBonus[];
}

export interface MountInstance {
  id: string;
  species: Species;
  defId: string;
  code: string;               // GNNS (4 chars, kept as secondary / input fallback)
  tagNumber?: number;         // incremental unique number per species (1, 2, 3...)
  sex: Sex;
  state: FertilityState;
  isWild?: boolean;
  p1Id?: string;
  p2Id?: string;
  p1DefId?: string;
  p2DefId?: string;
  note?: string;
  createdAt: string;
}

export interface Goal {
  id: string;
  species: Species;
  targetDefId: string;
  targetCount: number;
  priority: 'high' | 'normal';
  purpose?: 'elevage' | 'vente';
}

export type SaleStatus = 'to_prepare' | 'to_xp' | 'listed' | 'sold';

export type MountSellability = 'sellable' | 'slow' | 'unsellable';

export interface MountSalePrice {
  priceLvl200: number | null;
  sellability?: MountSellability;
  updatedAt?: string;
  updatedBy?: 'louis' | 'vincent';
}

export interface SalePipelineItem {
  id: string;
  mountId?: string;
  species: Species;
  defId: string;
  tagNumber?: number;
  sex: Sex;
  status: SaleStatus;
  xpBatchId?: string;
  askPrice?: number;
  soldPrice?: number;
  createdAt: string;
  updatedAt: string;
  soldAt?: string;
}

export interface BreedingEvent {
  id: string;
  species: Species;
  p1Id: string;
  p2Id: string;
  p1Code?: string;
  p2Code?: string;
  p1DefId?: string;
  p2DefId?: string;
  p1TagNumber?: number;
  p2TagNumber?: number;
  p1PrevState: FertilityState;
  p2PrevState: FertilityState;
  babyIds: string[];
  createdAt: string;
}

export type BreedingStatOutcome = 'success' | 'fail' | 'critical_fail';

export interface BreedingStatEntry {
  eventId: string;
  species: Species;
  maxParentGen: number;
  bestBabyGen: number;
  hasGen1Baby: boolean;
  babyCount: number;
  outcome: BreedingStatOutcome;
  /** Probabilité théorique (0..100) d'obtenir au moins un bébé > maxParentGen */
  theoreticalSuccessPct: number;
  createdAt: string;
}

export interface FuelTierMix {
  tier1: number; // % (0..100) — Extrait (10 pts / 10s = 1 pt/s) -> 5h33m base
  tier2: number; // % — Philtre (20 pts / 10s = 2 pt/s)
  tier3: number; // % — Potion (30 pts / 10s = 3 pt/s)
  tier4: number; // % — Élixir (40 pts / 10s = 4 pt/s)
}

export interface Enclos {
  id: number;           // 1..6
  label: string;
  mountIds: string[];   // max 10
  tierMix: FuelTierMix;
  durationSec: number;  // computed duration for this batch
  startedAt?: number;   // epoch ms (RTC)
  endAt?: number;       // epoch ms (RTC)
  notified?: boolean;   // browser notification already fired for current timer
  stage?: 1 | 2;        // 1 = 1er passage (2 jauges), 2 = 2e passage (3e jauge)
  isXp?: boolean;       // enclos actuellement utilisé pour l'XP (exclu des places d'élevage)
}

export interface BreedInput {
  defId: string;
  gpDefIds?: [string | undefined, string | undefined];
}

export interface OutcomeProbability {
  defId: string;
  name: string;
  gen: number;
  isPure: boolean;
  probability: number; // 0..100
  isTarget: boolean;
  source: 'parent' | 'gp' | 'cross' | 'both';
}

export interface BreedingResult {
  targetGen: number;
  targetTotalPct: number;
  otherTotalPct: number;
  outcomes: OutcomeProbability[];
  resolvedTree: {
    p1: MountDefinition;
    gp1: [MountDefinition | null, MountDefinition | null];
    p2: MountDefinition;
    gp2: [MountDefinition | null, MountDefinition | null];
    p1UsedRecipeFallback: boolean;
    p2UsedRecipeFallback: boolean;
  };
}

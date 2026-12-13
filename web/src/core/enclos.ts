import type { FuelTierMix } from './types';

export const ENCLOS_CAPACITY = 10;
export const BASE_GAUGE_POINTS = 20000; // 20 000 pts -> 5h33m20s at Tier 1 (10 pts / 10s)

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
  { label: 'Mix 50/50 T1-T2', mix: { tier1: 50, tier2: 50, tier3: 0, tier4: 0 } },
];

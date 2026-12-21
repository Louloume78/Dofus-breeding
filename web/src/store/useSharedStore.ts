import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  FuelEffect,
  FuelMarketPrice,
  FuelSettings,
  InventoryGridState,
  InventorySeries,
  OptimakinaMarketPrice,
  SharedState,
} from '../core/carburants';
import { BREEDING_SIZES, legacyRequiredTierToFilter } from '../core/carburants';
import type { FuelTierMix, MountSalePrice, MountSellability } from '../core/types';
import type { ProfileId } from '../core/profiles';
import {
  fetchRemoteStateWithVersion,
  isInvalidPinError,
  isSupabaseConfigured,
  pushRemoteStateCas,
} from '../core/supabase';
import { mergeTimestampedSharedState } from '../core/merge';
import { createDefaultSharedState, FUEL_DEFINITIONS } from '../data/shared';
import type { SyncStatus } from './useBreedingStore';

const SHARED_STORAGE_KEY = 'dofus-elevage-v1:commun';
const LOCAL_FUEL_SETTINGS_KEY = 'dofus-elevage-v1:commun-local-settings';

function loadLocalFuelSettings(fallback: FuelSettings): FuelSettings {
  try {
    const raw = localStorage.getItem(LOCAL_FUEL_SETTINGS_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<FuelSettings>;
    return {
      ...fallback,
      ...parsed,
      tierFilter: parsed.tierFilter ?? legacyRequiredTierToFilter(parsed.requiredTier ?? fallback.requiredTier),
    };
  } catch {
    return fallback;
  }
}

function saveLocalFuelSettings(settings: FuelSettings): void {
  try {
    localStorage.setItem(LOCAL_FUEL_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

function stripLocalSettings(s: SharedState): Omit<SharedState, 'fuelSettings'> {
  const { fuelSettings: _ignored, ...rest } = s;
  return rest;
}

function normalizeGrid(raw: unknown, fallback: number[][]): number[][] {
  if (!Array.isArray(raw)) return fallback;
  return Array.from({ length: 5 }, (_, r) =>
    Array.from({ length: 6 }, (_, c) => {
      const val = Array.isArray(raw[r]) ? raw[r][c] : undefined;
      return typeof val === 'number' && Number.isFinite(val) && val >= 0
        ? Math.floor(val)
        : (fallback[r]?.[c] ?? 0);
    })
  );
}

function normalizeSharedState(parsed: Partial<SharedState> | null | undefined): SharedState {
  const defaults = createDefaultSharedState();
  if (!parsed || typeof parsed !== 'object') return defaults;

  const resourcePrices: Record<string, number> = { ...defaults.resourcePrices };
  if (parsed.resourcePrices && typeof parsed.resourcePrices === 'object') {
    for (const [k, v] of Object.entries(parsed.resourcePrices)) {
      if (typeof v === 'number' && Number.isFinite(v) && v >= 0) {
        resourcePrices[k] = Math.round(v);
      }
    }
  }

  const fuelMarketPrices: Record<string, FuelMarketPrice> = { ...defaults.fuelMarketPrices };
  if (parsed.fuelMarketPrices && typeof parsed.fuelMarketPrices === 'object') {
    for (const [k, v] of Object.entries(parsed.fuelMarketPrices)) {
      if (v && typeof v === 'object') {
        const clean = (x: unknown): number | null =>
          typeof x === 'number' && Number.isFinite(x) && x > 0 ? Math.round(x) : null;
        fuelMarketPrices[k] = {
          p1: clean(v.p1),
          p10: clean(v.p10),
          p100: clean(v.p100),
          p1000: clean(v.p1000),
        };
      }
    }
  }

  const effectTimestamps = {
    ...defaults.effectTimestamps,
    ...(parsed.effectTimestamps ?? {}),
  };

  const resourceTimestamps: Record<string, string> = {};
  if (parsed.resourceTimestamps && typeof parsed.resourceTimestamps === 'object') {
    for (const [k, v] of Object.entries(parsed.resourceTimestamps)) {
      if (typeof v === 'string' && v.length > 0) {
        resourceTimestamps[k] = v;
      }
    }
  }

  const fuelFieldTimestamps: Record<string, Partial<Record<keyof FuelMarketPrice, string>>> = {
    ...defaults.fuelFieldTimestamps,
  };
  if (parsed.fuelFieldTimestamps && typeof parsed.fuelFieldTimestamps === 'object') {
    for (const [fuelId, entry] of Object.entries(parsed.fuelFieldTimestamps)) {
      if (entry && typeof entry === 'object') {
        const cleaned: Partial<Record<keyof FuelMarketPrice, string>> = {};
        for (const f of ['p1', 'p10', 'p100', 'p1000'] as const) {
          if (typeof entry[f] === 'string' && entry[f]!.length > 0) {
            cleaned[f] = entry[f];
          }
        }
        fuelFieldTimestamps[fuelId] = cleaned;
      }
    }
  }

  const fuelSettings: FuelSettings = loadLocalFuelSettings({
    ...defaults.fuelSettings,
    ...(parsed.fuelSettings ?? {}),
  });

  const characterLevels: Record<ProfileId, number> = {
    louis:
      typeof parsed.characterLevels?.louis === 'number'
        ? Math.max(1, Math.min(200, Math.floor(parsed.characterLevels.louis)))
        : defaults.characterLevels.louis,
    vincent:
      typeof parsed.characterLevels?.vincent === 'number'
        ? Math.max(1, Math.min(200, Math.floor(parsed.characterLevels.vincent)))
        : defaults.characterLevels.vincent,
  };

  const professions = defaults.professions.map((def) => {
    const found = Array.isArray(parsed.professions)
      ? parsed.professions.find((p) => p?.name === def.name)
      : undefined;
    if (!found) return def;
    return {
      ...def,
      louis:
        typeof found.louis === 'number' && Number.isFinite(found.louis)
          ? Math.max(1, Math.min(200, Math.floor(found.louis)))
          : def.louis,
      vincent:
        typeof found.vincent === 'number' && Number.isFinite(found.vincent)
          ? Math.max(1, Math.min(200, Math.floor(found.vincent)))
          : def.vincent,
    };
  });

  const inventories: Record<ProfileId, InventoryGridState> = {
    louis: {
      t1: normalizeGrid(parsed.inventories?.louis?.t1, defaults.inventories.louis.t1),
      t2: normalizeGrid(parsed.inventories?.louis?.t2, defaults.inventories.louis.t2),
      t3: normalizeGrid(parsed.inventories?.louis?.t3, defaults.inventories.louis.t3),
    },
    vincent: {
      t1: normalizeGrid(parsed.inventories?.vincent?.t1, defaults.inventories.vincent.t1),
      t2: normalizeGrid(parsed.inventories?.vincent?.t2, defaults.inventories.vincent.t2),
      t3: normalizeGrid(parsed.inventories?.vincent?.t3, defaults.inventories.vincent.t3),
    },
  };

  const optimakinaMarketPrices: Record<string, OptimakinaMarketPrice> = {};
  if (parsed.optimakinaMarketPrices && typeof parsed.optimakinaMarketPrices === 'object') {
    for (const [k, v] of Object.entries(parsed.optimakinaMarketPrices)) {
      if (v && typeof v === 'object') {
        const clean = (x: unknown): number | null =>
          typeof x === 'number' && Number.isFinite(x) && x > 0 ? Math.round(x) : null;
        optimakinaMarketPrices[k] = {
          p1: clean(v.p1),
          p10: clean(v.p10),
        };
      }
    }
  }

  const optimakinaFieldTimestamps: Record<string, Partial<Record<keyof OptimakinaMarketPrice, string>>> = {};
  if (parsed.optimakinaFieldTimestamps && typeof parsed.optimakinaFieldTimestamps === 'object') {
    for (const [id, entry] of Object.entries(parsed.optimakinaFieldTimestamps)) {
      if (entry && typeof entry === 'object') {
        const cleaned: Partial<Record<keyof OptimakinaMarketPrice, string>> = {};
        for (const f of ['p1', 'p10'] as const) {
          if (typeof entry[f] === 'string' && entry[f]!.length > 0) {
            cleaned[f] = entry[f];
          }
        }
        optimakinaFieldTimestamps[id] = cleaned;
      }
    }
  }

  const mountSalePrices: Record<string, MountSalePrice> = {};
  if (parsed.mountSalePrices && typeof parsed.mountSalePrices === 'object') {
    for (const [k, v] of Object.entries(parsed.mountSalePrices)) {
      if (v && typeof v === 'object') {
        const cleanPrice =
          typeof v.priceLvl200 === 'number' && Number.isFinite(v.priceLvl200) && v.priceLvl200 > 0
            ? Math.round(v.priceLvl200)
            : null;
        const cleanSellability: MountSellability | undefined =
          v.sellability === 'sellable' || v.sellability === 'slow' || v.sellability === 'unsellable'
            ? v.sellability
            : undefined;
        mountSalePrices[k] = {
          priceLvl200: cleanPrice,
          sellability: cleanSellability,
          updatedAt: typeof v.updatedAt === 'string' ? v.updatedAt : undefined,
          updatedBy: v.updatedBy === 'louis' || v.updatedBy === 'vincent' ? v.updatedBy : undefined,
        };
      }
    }
  }

  return {
    version: 1,
    resourcePrices,
    resourceTimestamps,
    fuelMarketPrices,
    fuelFieldTimestamps,
    effectTimestamps,
    optimakinaMarketPrices,
    optimakinaFieldTimestamps,
    mountSalePrices,
    fuelSettings,
    characterLevels,
    professions,
    inventories,
  };
}

function loadLocalShared(): SharedState {
  try {
    const raw = localStorage.getItem(SHARED_STORAGE_KEY);
    if (!raw) return createDefaultSharedState();
    return normalizeSharedState(JSON.parse(raw) as Partial<SharedState>);
  } catch {
    return createDefaultSharedState();
  }
}

export function useSharedStore(
  pin: string | null,
  onInvalidPin?: () => void,
  readOnly = false
) {
  const [state, setState] = useState<SharedState>(loadLocalShared);
  const stateRef = useRef(state);
  stateRef.current = state;
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(
    isSupabaseConfigured && pin ? 'loading' : 'local'
  );
  const [conflictUpdatedAt, setConflictUpdatedAt] = useState<string | null>(null);
  const remoteReadyRef = useRef(!isSupabaseConfigured || !pin);
  const remoteUpdatedAtRef = useRef<string | null>(null);
  const baseSyncedRef = useRef<SharedState | null>(null);
  const lastPushedRef = useRef<string>('');
  const dirtyRef = useRef(false);
  const skipNextPushRef = useRef(false);
  const inFlightPushRef = useRef(false);
  const debounceTimerRef = useRef<number | null>(null);
  const onInvalidPinRef = useRef(onInvalidPin);
  onInvalidPinRef.current = onInvalidPin;

  const applyRemoteSnapshot = useCallback((normalized: SharedState, updatedAt: string | null) => {
    const merged: SharedState = {
      ...normalized,
      fuelSettings: loadLocalFuelSettings(stateRef.current.fuelSettings),
    };
    const syncedPayload = stripLocalSettings(merged);
    lastPushedRef.current = JSON.stringify(syncedPayload);
    baseSyncedRef.current = merged;
    remoteUpdatedAtRef.current = updatedAt;
    dirtyRef.current = false;
    skipNextPushRef.current = true;
    setConflictUpdatedAt(null);
    try {
      localStorage.setItem(SHARED_STORAGE_KEY, JSON.stringify(merged));
    } catch {
      // ignore
    }
    setState(merged);
  }, []);

  const pullRemote = useCallback(
    async (forceReplace = false) => {
      if (!isSupabaseConfigured || !pin) return;
      if (!forceReplace && dirtyRef.current) return;
      try {
        const env = await fetchRemoteStateWithVersion<Partial<SharedState>>('commun', pin);
        if (!forceReplace && dirtyRef.current) return;
        if (env) {
          const isNewer = forceReplace || env.updatedAt !== remoteUpdatedAtRef.current;
          if (isNewer) {
            applyRemoteSnapshot(normalizeSharedState(env.data), env.updatedAt);
          }
          remoteReadyRef.current = true;
          setConflictUpdatedAt(null);
          setSyncStatus('synced');
        } else {
          // Ligne distante absente
          remoteUpdatedAtRef.current = null;
          baseSyncedRef.current = null;
          remoteReadyRef.current = true;
          if (readOnly) {
            dirtyRef.current = false;
            setSyncStatus('synced');
          } else {
            lastPushedRef.current = '';
            dirtyRef.current = true;
            setSyncStatus('saving');
          }
        }
      } catch (err) {
        if (isInvalidPinError(err)) {
          onInvalidPinRef.current?.();
          return;
        }
        console.error('Supabase shared fetch failed:', err);
        setSyncStatus('error');
      }
    },
    [pin, readOnly, applyRemoteSnapshot]
  );

  const flushPush = useCallback(
    async (allowRetry = true) => {
      if (readOnly || !isSupabaseConfigured || !pin || !remoteReadyRef.current) return;
      if (inFlightPushRef.current) return;
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }

      const current = stateRef.current;
      const syncedPayload = stripLocalSettings(current);
      const syncedSerialized = JSON.stringify(syncedPayload);
      if (!dirtyRef.current && syncedSerialized === lastPushedRef.current) return;

      inFlightPushRef.current = true;
      setSyncStatus('saving');
      try {
        const res = await pushRemoteStateCas(
          'commun',
          pin,
          syncedPayload,
          remoteUpdatedAtRef.current
        );
        if (res.ok) {
          remoteUpdatedAtRef.current = res.updatedAt;
          baseSyncedRef.current = current;
          lastPushedRef.current = syncedSerialized;
          dirtyRef.current = JSON.stringify(stripLocalSettings(stateRef.current)) !== syncedSerialized;
          setConflictUpdatedAt(null);
          setSyncStatus(dirtyRef.current ? 'saving' : 'synced');
          return;
        }

        // Conflit CAS : ne jamais écraser la DB aveuglément
        if (!res.data || !res.updatedAt) {
          setConflictUpdatedAt(res.updatedAt);
          setSyncStatus('conflict');
          return;
        }

        const remoteNormalized = normalizeSharedState(res.data);
        const { merged, hasNonTimestampedConflict } = mergeTimestampedSharedState(
          stateRef.current,
          remoteNormalized,
          baseSyncedRef.current
        );

        if (hasNonTimestampedConflict || !allowRetry) {
          remoteUpdatedAtRef.current = res.updatedAt;
          setConflictUpdatedAt(res.updatedAt);
          setSyncStatus('conflict');
          return;
        }

        // Tous les conflits étaient sur des champs horodatés (ou un seul côté a modifié le reste)
        // → fusion automatique transparente puis 1 retry CAS avec le nouvel updatedAt
        const mergedPayload = stripLocalSettings(merged);
        const retryRes = await pushRemoteStateCas(
          'commun',
          pin,
          mergedPayload,
          res.updatedAt
        );
        if (retryRes.ok) {
          applyRemoteSnapshot(merged, retryRes.updatedAt);
          setSyncStatus('synced');
        } else {
          remoteUpdatedAtRef.current = retryRes.updatedAt;
          setConflictUpdatedAt(retryRes.updatedAt);
          setSyncStatus('conflict');
        }
      } catch (err) {
        if (isInvalidPinError(err)) {
          onInvalidPinRef.current?.();
          return;
        }
        console.error('Supabase shared push failed:', err);
        setSyncStatus('error');
      } finally {
        inFlightPushRef.current = false;
      }
    },
    [pin, readOnly, applyRemoteSnapshot]
  );

  // Pull remote state once on mount (if Supabase configured)
  useEffect(() => {
    if (!isSupabaseConfigured || !pin) {
      setSyncStatus('local');
      remoteReadyRef.current = true;
      return;
    }
    remoteReadyRef.current = false;
    setSyncStatus('loading');
    void pullRemote(true);
  }, [pin, pullRemote]);

  // Persist to localStorage & debounce push synced fields only to Supabase
  useEffect(() => {
    const syncedPayload = stripLocalSettings(state);
    const syncedSerialized = JSON.stringify(syncedPayload);
    try {
      localStorage.setItem(SHARED_STORAGE_KEY, JSON.stringify(state));
      saveLocalFuelSettings(state.fuelSettings);
    } catch {
      // ignore
    }

    if (!isSupabaseConfigured || !pin || !remoteReadyRef.current || readOnly) return;
    if (skipNextPushRef.current) {
      skipNextPushRef.current = false;
      return;
    }
    if (syncStatus === 'conflict') return;
    if (!dirtyRef.current && syncedSerialized === lastPushedRef.current) return;

    setSyncStatus('saving');
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
    }
    debounceTimerRef.current = window.setTimeout(() => {
      debounceTimerRef.current = null;
      void flushPush(true);
    }, 600);

    return () => {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
    };
  }, [state, pin, readOnly, syncStatus, flushPush]);

  // Re-sync automatique au réveil d'un onglet / retour réseau + flush avant mise en veille
  useEffect(() => {
    if (!isSupabaseConfigured || !pin) return;

    const handleWake = () => {
      if (!remoteReadyRef.current) {
        void pullRemote(true);
        return;
      }
      if (dirtyRef.current && !readOnly && syncStatus !== 'conflict') {
        void flushPush(true);
      } else if (!dirtyRef.current) {
        void pullRemote(false);
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        handleWake();
      } else if (dirtyRef.current && !readOnly && syncStatus !== 'conflict') {
        void flushPush(true);
      }
    };

    const handlePageHide = () => {
      if (dirtyRef.current && !readOnly && syncStatus !== 'conflict') {
        void flushPush(true);
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', handleWake);
    window.addEventListener('online', handleWake);
    window.addEventListener('pagehide', handlePageHide);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', handleWake);
      window.removeEventListener('online', handleWake);
      window.removeEventListener('pagehide', handlePageHide);
    };
  }, [pin, readOnly, syncStatus, pullRemote, flushPush]);

  const refreshFromRemote = useCallback(() => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    setSyncStatus('loading');
    void pullRemote(true);
  }, [pullRemote]);

  const mutate = useCallback(
    (updater: (prev: SharedState) => SharedState) => {
      if (readOnly) return;
      dirtyRef.current = true;
      setState(updater);
    },
    [readOnly]
  );

  const setFuelMarketPrice = useCallback(
    (fuelId: string, effect: FuelEffect, field: keyof FuelMarketPrice, value: number | null) => {
      const cleaned = value && value > 0 ? Math.round(value) : null;
      const nowIso = new Date().toISOString();
      mutate((prev) => {
        const prevRowTs = prev.fuelFieldTimestamps[fuelId] ?? {};
        const nextRowTs = { ...prevRowTs };
        if (cleaned !== null) {
          nextRowTs[field] = nowIso;
        } else {
          delete nextRowTs[field];
        }
        return {
          ...prev,
          fuelMarketPrices: {
            ...prev.fuelMarketPrices,
            [fuelId]: {
              ...(prev.fuelMarketPrices[fuelId] ?? { p1: null, p10: null, p100: null, p1000: null }),
              [field]: cleaned,
            },
          },
          fuelFieldTimestamps: {
            ...prev.fuelFieldTimestamps,
            [fuelId]: nextRowTs,
          },
          effectTimestamps: {
            ...prev.effectTimestamps,
            [effect]: nowIso,
          },
        };
      });
    },
    [mutate]
  );

  const touchFuelRow = useCallback(
    (fuelId: string, effect: FuelEffect) => {
      const nowIso = new Date().toISOString();
      mutate((prev) => {
        const prices = prev.fuelMarketPrices[fuelId];
        if (!prices) return prev;
        const nextRowTs: Partial<Record<keyof FuelMarketPrice, string>> = {
          ...(prev.fuelFieldTimestamps[fuelId] ?? {}),
        };
        let changed = false;
        for (const field of ['p1', 'p10', 'p100', 'p1000'] as const) {
          if (prices[field] && prices[field]! > 0) {
            nextRowTs[field] = nowIso;
            changed = true;
          }
        }
        if (!changed) return prev;
        return {
          ...prev,
          fuelFieldTimestamps: {
            ...prev.fuelFieldTimestamps,
            [fuelId]: nextRowTs,
          },
          effectTimestamps: {
            ...prev.effectTimestamps,
            [effect]: nowIso,
          },
        };
      });
    },
    [mutate]
  );

  const touchFuelEffect = useCallback(
    (effect: FuelEffect) => {
      const nowIso = new Date().toISOString();
      mutate((prev) => {
        const nextFieldTs = { ...prev.fuelFieldTimestamps };
        for (const def of FUEL_DEFINITIONS) {
          if (def.effect !== effect) continue;
          const prices = prev.fuelMarketPrices[def.id];
          if (!prices) continue;
          const rowTs: Partial<Record<keyof FuelMarketPrice, string>> = {
            ...(nextFieldTs[def.id] ?? {}),
          };
          let hasAny = false;
          for (const field of ['p1', 'p10', 'p100', 'p1000'] as const) {
            if (prices[field] && prices[field]! > 0) {
              rowTs[field] = nowIso;
              hasAny = true;
            }
          }
          if (hasAny) nextFieldTs[def.id] = rowTs;
        }
        return {
          ...prev,
          fuelFieldTimestamps: nextFieldTs,
          effectTimestamps: {
            ...prev.effectTimestamps,
            [effect]: nowIso,
          },
        };
      });
    },
    [mutate]
  );

  const setResourcePrice = useCallback(
    (name: string, price: number) => {
      const cleaned = Math.max(0, Math.round(price || 0));
      const nowIso = new Date().toISOString();
      mutate((prev) => ({
        ...prev,
        resourcePrices: {
          ...prev.resourcePrices,
          [name]: cleaned,
        },
        resourceTimestamps: {
          ...prev.resourceTimestamps,
          [name]: nowIso,
        },
      }));
    },
    [mutate]
  );

  const touchResource = useCallback(
    (name: string) => {
      const nowIso = new Date().toISOString();
      mutate((prev) => ({
        ...prev,
        resourceTimestamps: {
          ...prev.resourceTimestamps,
          [name]: nowIso,
        },
      }));
    },
    [mutate]
  );

  // Local-only preferences: changing dropdowns/filters never syncs or impacts the other user
  const updateFuelSettings = useCallback((patch: Partial<FuelSettings>) => {
    setState((prev) => {
      const nextSettings: FuelSettings = {
        ...prev.fuelSettings,
        ...patch,
      };
      saveLocalFuelSettings(nextSettings);
      return {
        ...prev,
        fuelSettings: nextSettings,
      };
    });
  }, []);

  const setProfessionLevel = useCallback(
    (name: string, profileId: ProfileId, level: number) => {
      const cleaned = Math.max(1, Math.min(200, Math.floor(level || 1)));
      mutate((prev) => ({
        ...prev,
        professions: prev.professions.map((p) =>
          p.name === name ? { ...p, [profileId]: cleaned } : p
        ),
      }));
    },
    [mutate]
  );

  const setCharacterLevel = useCallback(
    (profileId: ProfileId, level: number) => {
      const cleaned = Math.max(1, Math.min(200, Math.floor(level || 1)));
      mutate((prev) => ({
        ...prev,
        characterLevels: {
          ...prev.characterLevels,
          [profileId]: cleaned,
        },
      }));
    },
    [mutate]
  );

  const setInventoryCell = useCallback(
    (profileId: ProfileId, series: InventorySeries, rowIdx: number, colIdx: number, value: number) => {
      const cleaned = Math.max(0, Math.floor(value || 0));
      mutate((prev) => {
        const nextGrid = prev.inventories[profileId][series].map((row, r) =>
          r === rowIdx ? row.map((cell, c) => (c === colIdx ? cleaned : cell)) : row
        );
        return {
          ...prev,
          inventories: {
            ...prev.inventories,
            [profileId]: {
              ...prev.inventories[profileId],
              [series]: nextGrid,
            },
          },
        };
      });
    },
    [mutate]
  );

  const addInventoryQuantity = useCallback(
    (
      profileId: ProfileId,
      series: InventorySeries,
      rowIdx: number,
      colIdx: number,
      delta: number
    ): number => {
      const inc = Math.max(1, Math.floor(delta || 0));
      const current = state.inventories[profileId][series][rowIdx]?.[colIdx] ?? 0;
      const nextVal = current + inc;
      setInventoryCell(profileId, series, rowIdx, colIdx, nextVal);
      return nextVal;
    },
    [state.inventories, setInventoryCell]
  );

  const setOptimakinaPrice = useCallback(
    (resultId: string, field: keyof OptimakinaMarketPrice, value: number | null) => {
      const cleaned = value !== null && Number.isFinite(value) && value > 0 ? Math.round(value) : null;
      const nowIso = new Date().toISOString();
      mutate((prev) => {
        const existing = prev.optimakinaMarketPrices?.[resultId] ?? { p1: null, p10: null };
        const existingTs = prev.optimakinaFieldTimestamps?.[resultId] ?? {};
        const nextTs = { ...existingTs };
        if (cleaned !== null) {
          nextTs[field] = nowIso;
        } else {
          delete nextTs[field];
        }
        return {
          ...prev,
          optimakinaMarketPrices: {
            ...(prev.optimakinaMarketPrices ?? {}),
            [resultId]: {
              ...existing,
              [field]: cleaned,
            },
          },
          optimakinaFieldTimestamps: {
            ...(prev.optimakinaFieldTimestamps ?? {}),
            [resultId]: nextTs,
          },
        };
      });
    },
    [mutate]
  );

  const touchOptimakinaRow = useCallback(
    (resultId: string) => {
      const nowIso = new Date().toISOString();
      mutate((prev) => {
        const existing = prev.optimakinaMarketPrices?.[resultId] ?? { p1: null, p10: null };
        const existingTs = prev.optimakinaFieldTimestamps?.[resultId] ?? {};
        const nextTs = { ...existingTs };
        for (const f of ['p1', 'p10'] as const) {
          if (existing[f] !== null && existing[f]! > 0) {
            nextTs[f] = nowIso;
          }
        }
        return {
          ...prev,
          optimakinaFieldTimestamps: {
            ...(prev.optimakinaFieldTimestamps ?? {}),
            [resultId]: nextTs,
          },
        };
      });
    },
    [mutate]
  );

  const deductInventoryPoints = useCallback(
    (profileId: ProfileId, tierMix: FuelTierMix, colIndices: number[], pointsPerCol: number) => {
      if (pointsPerCol <= 0 || colIndices.length === 0) return;
      mutate((prev) => {
        const inv = prev.inventories[profileId];
        const nextInv: InventoryGridState = {
          t1: inv.t1.map((row) => [...row]),
          t2: inv.t2.map((row) => [...row]),
          t3: inv.t3.map((row) => [...row]),
        };

        // Preferred series order based on enclos tierMix, then remaining series
        const preferredSeries: InventorySeries[] = [];
        if (tierMix.tier2 > 0) preferredSeries.push('t2');
        if (tierMix.tier3 + tierMix.tier4 > 0) preferredSeries.push('t3');
        for (const s of ['t2', 't3', 't1'] as const) {
          if (!preferredSeries.includes(s)) preferredSeries.push(s);
        }

        for (const colIdx of colIndices) {
          let remaining = pointsPerCol;
          // Build candidate cells ordered by preferred series, then smallest stock (qty * pts) first
          for (const series of preferredSeries) {
            if (remaining <= 0) break;
            const grid = nextInv[series];
            const cells = Array.from({ length: BREEDING_SIZES.length }, (_, r) => ({
              r,
              qty: grid[r]?.[colIdx] ?? 0,
              pts: BREEDING_SIZES[r].pts,
            }))
              .filter((c) => c.qty > 0)
              .sort((a, b) => a.qty * a.pts - b.qty * b.pts || a.pts - b.pts);

            for (const cell of cells) {
              if (remaining <= 0) break;
              const take = Math.min(cell.qty, Math.ceil(remaining / cell.pts));
              grid[cell.r][colIdx] = cell.qty - take;
              remaining = Math.max(0, remaining - take * cell.pts);
            }
          }
        }

        return {
          ...prev,
          inventories: {
            ...prev.inventories,
            [profileId]: nextInv,
          },
        };
      });
    },
    [mutate]
  );

  const setMountSalePrice = useCallback(
    (defId: string, priceLvl200: number | null, updatedBy?: ProfileId) => {
      const cleaned =
        priceLvl200 !== null && Number.isFinite(priceLvl200) && priceLvl200 > 0
          ? Math.round(priceLvl200)
          : null;
      const now = new Date().toISOString();
      mutate((prev) => {
        const current = prev.mountSalePrices?.[defId];
        return {
          ...prev,
          mountSalePrices: {
            ...(prev.mountSalePrices ?? {}),
            [defId]: {
              priceLvl200: cleaned,
              sellability: current?.sellability,
              updatedAt: now,
              updatedBy,
            },
          },
        };
      });
    },
    [mutate]
  );

  const setMountSaleSellability = useCallback(
    (defId: string, sellability: MountSellability | null, updatedBy?: ProfileId) => {
      const now = new Date().toISOString();
      mutate((prev) => {
        const current = prev.mountSalePrices?.[defId];
        return {
          ...prev,
          mountSalePrices: {
            ...(prev.mountSalePrices ?? {}),
            [defId]: {
              priceLvl200: current?.priceLvl200 ?? null,
              sellability: sellability ?? undefined,
              updatedAt: now,
              updatedBy,
            },
          },
        };
      });
    },
    [mutate]
  );

  return {
    state,
    syncStatus,
    conflictUpdatedAt,
    refreshFromRemote,
    setFuelMarketPrice,
    touchFuelRow,
    touchFuelEffect,
    setOptimakinaPrice,
    touchOptimakinaRow,
    setMountSalePrice,
    setMountSaleSellability,
    setResourcePrice,
    touchResource,
    updateFuelSettings,
    setProfessionLevel,
    setCharacterLevel,
    setInventoryCell,
    addInventoryQuantity,
    deductInventoryPoints,
  };
}

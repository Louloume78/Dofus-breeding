import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  FuelEffect,
  FuelMarketPrice,
  FuelSettings,
  InventoryGridState,
  InventorySeries,
  SharedState,
} from '../core/carburants';
import { legacyRequiredTierToFilter } from '../core/carburants';
import type { ProfileId } from '../core/profiles';
import {
  fetchRemoteState,
  isInvalidPinError,
  isSupabaseConfigured,
  pushRemoteState,
} from '../core/supabase';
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

  return {
    version: 1,
    resourcePrices,
    resourceTimestamps,
    fuelMarketPrices,
    fuelFieldTimestamps,
    effectTimestamps,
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
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(
    isSupabaseConfigured && pin ? 'loading' : 'local'
  );
  const [remoteReady, setRemoteReady] = useState(!isSupabaseConfigured || !pin);
  const lastPushedRef = useRef<string>('');
  const dirtyRef = useRef(false);

  // Pull remote state once on mount (if Supabase configured)
  useEffect(() => {
    if (!isSupabaseConfigured || !pin) {
      setSyncStatus('local');
      setRemoteReady(true);
      return;
    }
    let cancelled = false;
    setSyncStatus('loading');
    fetchRemoteState<Partial<SharedState>>('commun', pin)
      .then((remote) => {
        if (cancelled) return;
        if (remote) {
          const normalized = normalizeSharedState(remote);
          // Preserve this device's local fuelSettings so remote changes don't overwrite them
          setState((prev) => {
            const merged: SharedState = {
              ...normalized,
              fuelSettings: loadLocalFuelSettings(prev.fuelSettings),
            };
            const syncedPayload = stripLocalSettings(merged);
            lastPushedRef.current = JSON.stringify(syncedPayload);
            try {
              localStorage.setItem(SHARED_STORAGE_KEY, JSON.stringify(merged));
            } catch {
              // ignore
            }
            return merged;
          });
          dirtyRef.current = false;
          setSyncStatus('synced');
        } else {
          // Remote row not yet created — seed from local (only push if editable)
          const local = loadLocalShared();
          lastPushedRef.current = readOnly ? JSON.stringify(stripLocalSettings(local)) : '';
          dirtyRef.current = !readOnly;
          setSyncStatus(readOnly ? 'synced' : 'saving');
        }
        setRemoteReady(true);
      })
      .catch((err) => {
        if (cancelled) return;
        if (isInvalidPinError(err)) {
          onInvalidPin?.();
          return;
        }
        console.error('Supabase shared fetch failed:', err);
        setSyncStatus('error');
        setRemoteReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, [pin, onInvalidPin, readOnly]);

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

    if (!isSupabaseConfigured || !pin || !remoteReady || readOnly) return;
    if (!dirtyRef.current && syncedSerialized === lastPushedRef.current) return;

    setSyncStatus('saving');
    const timer = window.setTimeout(() => {
      pushRemoteState('commun', pin, syncedPayload)
        .then(() => {
          lastPushedRef.current = syncedSerialized;
          dirtyRef.current = false;
          setSyncStatus('synced');
        })
        .catch((err) => {
          if (isInvalidPinError(err)) {
            onInvalidPin?.();
            return;
          }
          console.error('Supabase shared push failed:', err);
          setSyncStatus('error');
        });
    }, 600);

    return () => window.clearTimeout(timer);
  }, [state, pin, remoteReady, readOnly, onInvalidPin]);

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

  return {
    state,
    syncStatus,
    setFuelMarketPrice,
    touchFuelRow,
    touchFuelEffect,
    setResourcePrice,
    touchResource,
    updateFuelSettings,
    setProfessionLevel,
    setCharacterLevel,
    setInventoryCell,
    addInventoryQuantity,
  };
}

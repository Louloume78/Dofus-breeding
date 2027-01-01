import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  BreedingEvent,
  BreedingStatEntry,
  Enclos,
  FertilityState,
  FuelTierMix,
  Goal,
  MountInstance,
  SalePipelineItem,
  SaleStatus,
  Sex,
  Species,
} from '../core/types';
import { allocateNextTagNumber, buildCode, formatMountRef } from '../core/codes';
import { backfillBreedingStats, buildBreedingStatEntry } from '../core/historyStats';
import {
  BASE_GAUGE_POINTS,
  computeFuelDurationSec,
  DEFAULT_TIER_MIX,
  ENCLOS_CAPACITY,
  unlockedEnclosCount,
} from '../core/enclos';
import { getCatalog } from '../data';
import seedLouis from '../data/seed-louis.json';
import { getProfileById, type ProfileId } from '../core/profiles';
import {
  fetchRemoteStateWithVersion,
  isInvalidPinError,
  isSupabaseConfigured,
  pushRemoteStateCas,
} from '../core/supabase';
import { mergeSalePipeline } from '../core/merge';

const LEGACY_STORAGE_KEY = 'dofus-elevage-v1';

export type SyncStatus = 'local' | 'loading' | 'synced' | 'saving' | 'error' | 'conflict';

function storageKeyFor(profileId: ProfileId): string {
  return `${LEGACY_STORAGE_KEY}:${profileId}`;
}

interface PersistedState {
  mounts: MountInstance[];
  goals: Goal[];
  history: BreedingEvent[];
  breedingStats?: BreedingStatEntry[];
  breederLevel: number;
  enclos: Enclos[];
  unlockedDefIds?: string[];
  salePipeline?: SalePipelineItem[];
}

function makeDefaultEnclos(): Enclos[] {
  return Array.from({ length: 6 }, (_, i) => ({
    id: i + 1,
    label: `Enclos ${i + 1}`,
    mountIds: [],
    tierMix: { ...DEFAULT_TIER_MIX },
    durationSec: BASE_GAUGE_POINTS,
  }));
}

function normalizeState(
  parsed: Partial<PersistedState>,
  defaultLevel: number
): PersistedState {
  const breederLevel =
    typeof parsed.breederLevel === 'number' ? parsed.breederLevel : defaultLevel;
  const enclos =
    Array.isArray(parsed.enclos) && parsed.enclos.length === 6
      ? parsed.enclos
      : makeDefaultEnclos();
  const unlockedDefIds = Array.isArray(parsed.unlockedDefIds)
    ? parsed.unlockedDefIds.filter((id): id is string => typeof id === 'string')
    : [];
  const salePipeline = Array.isArray(parsed.salePipeline) ? parsed.salePipeline : [];
  const history = Array.isArray(parsed.history) ? parsed.history : [];
  const mounts = Array.isArray(parsed.mounts) ? parsed.mounts : [];
  const rawStats = Array.isArray(parsed.breedingStats) ? parsed.breedingStats : [];
  const breedingStats = backfillBreedingStats(history, rawStats, mounts, getCatalog);
  return {
    mounts,
    goals: Array.isArray(parsed.goals) ? parsed.goals : [],
    history,
    breedingStats,
    breederLevel,
    enclos,
    unlockedDefIds,
    salePipeline,
  };
}

function loadInitial(profileId: ProfileId): PersistedState {
  const profile = getProfileById(profileId);
  const defaultLevel = profile?.defaultBreederLevel ?? 145;
  const shouldSeedLouis = profile?.seedLouis ?? false;

  try {
    const raw =
      localStorage.getItem(storageKeyFor(profileId)) ??
      (profileId === 'louis' ? localStorage.getItem(LEGACY_STORAGE_KEY) : null);
    if (raw) {
      return normalizeState(JSON.parse(raw) as Partial<PersistedState>, defaultLevel);
    }
  } catch {
    // ignore corrupt localStorage
  }
  return {
    mounts: shouldSeedLouis ? (seedLouis as MountInstance[]) : [],
    goals: [],
    history: [],
    breederLevel: defaultLevel,
    enclos: makeDefaultEnclos(),
  };
}

export function loadProfileBreedingStats(profileId: ProfileId): BreedingStatEntry[] {
  return loadInitial(profileId).breedingStats ?? [];
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function useBreedingStore(
  profileId: ProfileId = 'louis',
  readOnly = false,
  pin: string | null = null,
  onInvalidPin?: () => void,
  onAchievementUnlocked?: (species: Species, defId: string) => void
) {
  const [state, setState] = useState<PersistedState>(() => loadInitial(profileId));
  const stateRef = useRef(state);
  stateRef.current = state;
  const onAchievementUnlockedRef = useRef(onAchievementUnlocked);
  onAchievementUnlockedRef.current = onAchievementUnlocked;
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(
    isSupabaseConfigured ? 'loading' : 'local'
  );
  const [conflictUpdatedAt, setConflictUpdatedAt] = useState<string | null>(null);
  const remoteReadyRef = useRef(false);
  const remoteUpdatedAtRef = useRef<string | null>(null);
  const baseSyncedRef = useRef<PersistedState | null>(null);
  const dirtyRef = useRef(false);
  const skipNextPushRef = useRef(false);
  const inFlightPushRef = useRef(false);
  const debounceTimerRef = useRef<number | null>(null);
  const onInvalidPinRef = useRef(onInvalidPin);
  onInvalidPinRef.current = onInvalidPin;

  const commit = useCallback(
    (updater: PersistedState | ((prev: PersistedState) => PersistedState)) => {
      if (readOnly) return;
      dirtyRef.current = true;
      setState(updater);
    },
    [readOnly]
  );

  const applyRemoteSnapshot = useCallback(
    (normalized: PersistedState, updatedAt: string | null) => {
      baseSyncedRef.current = normalized;
      remoteUpdatedAtRef.current = updatedAt;
      dirtyRef.current = false;
      skipNextPushRef.current = true;
      setConflictUpdatedAt(null);
      setState(normalized);
      try {
        if (!readOnly) {
          localStorage.setItem(storageKeyFor(profileId), JSON.stringify(normalized));
        }
      } catch {
        // ignore quota errors
      }
    },
    [profileId, readOnly]
  );

  const pullRemote = useCallback(
    async (forceReplace = false) => {
      if (!isSupabaseConfigured || !pin) return;
      if (!forceReplace && dirtyRef.current) return;
      const defaultLevel = getProfileById(profileId)?.defaultBreederLevel ?? 145;
      try {
        const env = await fetchRemoteStateWithVersion<Partial<PersistedState>>(profileId, pin);
        if (!forceReplace && dirtyRef.current) return;
        if (env) {
          const isNewer = forceReplace || env.updatedAt !== remoteUpdatedAtRef.current;
          if (isNewer) {
            applyRemoteSnapshot(normalizeState(env.data, defaultLevel), env.updatedAt);
          }
          remoteReadyRef.current = true;
          setConflictUpdatedAt(null);
          setSyncStatus('synced');
        } else {
          remoteUpdatedAtRef.current = null;
          baseSyncedRef.current = null;
          remoteReadyRef.current = true;
          setSyncStatus('synced');
        }
      } catch (err) {
        remoteReadyRef.current = false;
        if (isInvalidPinError(err)) {
          onInvalidPinRef.current?.();
          return;
        }
        setSyncStatus('error');
      }
    },
    [pin, profileId, applyRemoteSnapshot]
  );

  const flushPush = useCallback(
    async (allowRetry = true) => {
      if (readOnly || !isSupabaseConfigured || !pin || !remoteReadyRef.current) return;
      if (inFlightPushRef.current) return;
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
      if (!dirtyRef.current) return;

      const current = stateRef.current;
      const currentSerialized = JSON.stringify(current);
      const defaultLevel = getProfileById(profileId)?.defaultBreederLevel ?? 145;

      inFlightPushRef.current = true;
      setSyncStatus('saving');
      try {
        const res = await pushRemoteStateCas(
          profileId,
          pin,
          current,
          remoteUpdatedAtRef.current
        );
        if (res.ok) {
          remoteUpdatedAtRef.current = res.updatedAt;
          baseSyncedRef.current = current;
          dirtyRef.current = JSON.stringify(stateRef.current) !== currentSerialized;
          setConflictUpdatedAt(null);
          setSyncStatus(dirtyRef.current ? 'saving' : 'synced');
          return;
        }

        // Conflit CAS : ne jamais écraser la DB aveuglément
        if (!res.data || !res.updatedAt || !allowRetry) {
          remoteUpdatedAtRef.current = res.updatedAt;
          setConflictUpdatedAt(res.updatedAt);
          setSyncStatus('conflict');
          return;
        }

        const remoteNormalized = normalizeState(res.data, defaultLevel);
        const base = baseSyncedRef.current;
        if (base) {
          // Si seul `salePipeline` (horodaté) a été modifié localement, on fusionne par updatedAt
          const stripPipeline = (s: PersistedState) => {
            const { salePipeline: _sp, ...rest } = s;
            return JSON.stringify(rest);
          };
          if (stripPipeline(current) === stripPipeline(base)) {
            const mergedPipeline = mergeSalePipeline(
              current.salePipeline ?? [],
              remoteNormalized.salePipeline ?? []
            );
            const merged: PersistedState = {
              ...remoteNormalized,
              salePipeline: mergedPipeline,
            };
            const retryRes = await pushRemoteStateCas(
              profileId,
              pin,
              merged,
              res.updatedAt
            );
            if (retryRes.ok) {
              applyRemoteSnapshot(merged, retryRes.updatedAt);
              setSyncStatus('synced');
              return;
            }
            remoteUpdatedAtRef.current = retryRes.updatedAt;
            setConflictUpdatedAt(retryRes.updatedAt);
            setSyncStatus('conflict');
            return;
          }
        }

        remoteUpdatedAtRef.current = res.updatedAt;
        setConflictUpdatedAt(res.updatedAt);
        setSyncStatus('conflict');
      } catch (err) {
        if (isInvalidPinError(err)) {
          onInvalidPinRef.current?.();
          return;
        }
        setSyncStatus('error');
      } finally {
        inFlightPushRef.current = false;
      }
    },
    [pin, profileId, readOnly, applyRemoteSnapshot]
  );

  // Initial fetch from Supabase when configured
  useEffect(() => {
    if (!isSupabaseConfigured || !pin) {
      setSyncStatus('local');
      remoteReadyRef.current = false;
      return;
    }

    setSyncStatus('loading');
    remoteReadyRef.current = false;
    void pullRemote(true);
  }, [pin, profileId, readOnly, pullRemote]);

  // Persist locally (edit mode only) and push debounced updates to Supabase
  useEffect(() => {
    if (readOnly) return;

    try {
      localStorage.setItem(storageKeyFor(profileId), JSON.stringify(state));
    } catch {
      // ignore quota errors
    }

    if (!isSupabaseConfigured || !pin || !remoteReadyRef.current) return;
    if (skipNextPushRef.current) {
      skipNextPushRef.current = false;
      return;
    }
    if (syncStatus === 'conflict' || !dirtyRef.current) return;

    setSyncStatus('saving');
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
    }
    debounceTimerRef.current = window.setTimeout(() => {
      debounceTimerRef.current = null;
      void flushPush(true);
    }, 500);

    return () => {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
    };
  }, [pin, profileId, readOnly, state, syncStatus, flushPush]);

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

  const addMount = useCallback(
    (payload: Omit<MountInstance, 'id' | 'createdAt'>) => {
      if (readOnly) return null;
      const tagNumber =
        payload.tagNumber ?? allocateNextTagNumber(stateRef.current.mounts, payload.species);
      const inst: MountInstance = {
        ...payload,
        tagNumber,
        id: uid('m'),
        createdAt: new Date().toISOString(),
      };
      commit((prev) => ({ ...prev, mounts: [inst, ...prev.mounts] }));
      return inst;
    },
    [commit, readOnly]
  );

  const addMountsBatch = useCallback(
    (payloads: Array<Omit<MountInstance, 'id' | 'createdAt'>>) => {
      if (readOnly || payloads.length === 0) return;
      const now = new Date().toISOString();
      commit((prev) => {
        const extraUsedBySpecies = new Map<Species, Set<number>>();
        const created: MountInstance[] = payloads.map((p) => {
          let tagNumber = p.tagNumber;
          if (tagNumber === undefined) {
            if (!extraUsedBySpecies.has(p.species)) extraUsedBySpecies.set(p.species, new Set());
            const extra = extraUsedBySpecies.get(p.species)!;
            tagNumber = allocateNextTagNumber(prev.mounts, p.species, extra);
            extra.add(tagNumber);
          }
          return {
            ...p,
            tagNumber,
            id: uid('m'),
            createdAt: now,
          };
        });
        return { ...prev, mounts: [...created, ...prev.mounts] };
      });
    },
    [commit, readOnly]
  );

  const updateMountState = useCallback(
    (id: string, next: FertilityState) => {
      commit((prev) => ({
        ...prev,
        mounts: prev.mounts.map((m) => (m.id === id ? { ...m, state: next } : m)),
      }));
    },
    [commit]
  );

  const updateMount = useCallback(
    (id: string, patch: Partial<Omit<MountInstance, 'id'>>) => {
      commit((prev) => ({
        ...prev,
        mounts: prev.mounts.map((m) => (m.id === id ? { ...m, ...patch } : m)),
      }));
    },
    [commit]
  );

  const deleteMount = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        mounts: prev.mounts.filter((m) => m.id !== id),
        enclos: prev.enclos.map((e) => ({
          ...e,
          mountIds: e.mountIds.filter((mid) => mid !== id),
        })),
      }));
    },
    [commit]
  );

  /**
   * Clonage (Devblog 3.3+, p. 15) :
   * 2 montures de même espèce et même génération sont consommées.
   * L'une des deux (chosenId, 50/50 en jeu) est clonée à l'identique
   * (couleur, gén, sexe, arbre p1/p2) et redevient Fertile.
   */
  const cloneMounts = useCallback(
    (mountAId: string, mountBId: string, chosenId: string): MountInstance | null => {
      if (readOnly) return null;
      let created: MountInstance | null = null;
      commit((prev) => {
        const a = prev.mounts.find((m) => m.id === mountAId);
        const b = prev.mounts.find((m) => m.id === mountBId);
        if (!a || !b || a.id === b.id || a.species !== b.species) return prev;
        const winner = chosenId === b.id ? b : a;
        const clone: MountInstance = {
          id: uid('m'),
          species: winner.species,
          defId: winner.defId,
          code: winner.code,
          tagNumber: winner.tagNumber,
          sex: winner.sex,
          state: 'fertile',
          isWild: winner.isWild,
          p1Id: winner.p1Id,
          p2Id: winner.p2Id,
          p1DefId: winner.p1DefId,
          p2DefId: winner.p2DefId,
          createdAt: new Date().toISOString(),
        };
        created = clone;
        const removed = new Set([a.id, b.id]);
        return {
          ...prev,
          mounts: [clone, ...prev.mounts.filter((m) => !removed.has(m.id))],
          enclos: prev.enclos.map((e) => ({
            ...e,
            mountIds: e.mountIds.filter((mid) => !removed.has(mid)),
          })),
        };
      });
      return created;
    },
    [commit, readOnly]
  );

  const undoClone = useCallback(
    (
      cloneId: string,
      mountA: MountInstance,
      mountB: MountInstance,
      aEnclosIds: number[] = [],
      bEnclosIds: number[] = []
    ) => {
      if (readOnly) return;
      const aSet = new Set(aEnclosIds);
      const bSet = new Set(bEnclosIds);
      commit((prev) => {
        const remaining = prev.mounts.filter((m) => m.id !== cloneId);
        const existingIds = new Set(remaining.map((m) => m.id));
        const restored: MountInstance[] = [];
        if (!existingIds.has(mountA.id)) restored.push(mountA);
        if (!existingIds.has(mountB.id) && mountB.id !== mountA.id) restored.push(mountB);
        return {
          ...prev,
          mounts: [...restored, ...remaining],
          enclos: prev.enclos.map((e) => {
            const nextIds = e.mountIds.filter((mid) => mid !== cloneId);
            if (aSet.has(e.id) && !nextIds.includes(mountA.id) && nextIds.length < ENCLOS_CAPACITY) {
              nextIds.push(mountA.id);
            }
            if (bSet.has(e.id) && !nextIds.includes(mountB.id) && nextIds.length < ENCLOS_CAPACITY) {
              nextIds.push(mountB.id);
            }
            return { ...e, mountIds: nextIds };
          }),
        };
      });
    },
    [commit, readOnly]
  );

  const recordBreeding = useCallback(
    (
      species: Species,
      p1: MountInstance,
      p2: MountInstance,
      babyDefId: string,
      babySex: Sex
    ): { event: BreedingEvent; baby: MountInstance } | null => {
      if (readOnly) return null;
      const catalog = getCatalog(species);
      const babyDef = catalog.find((d) => d.id === babyDefId);
      if (!babyDef) return null;

      const babyTagNumber = allocateNextTagNumber(stateRef.current.mounts, species);
      const baby: MountInstance = {
        id: uid('m'),
        species,
        defId: babyDef.id,
        code: buildCode(babyDef, babySex),
        tagNumber: babyTagNumber,
        sex: babySex,
        state: 'fertile',
        isWild: false,
        p1Id: p1.id,
        p2Id: p2.id,
        p1DefId: p1.defId,
        p2DefId: p2.defId,
        note: `Né de ${formatMountRef(p1)} × ${formatMountRef(p2)}`,
        createdAt: new Date().toISOString(),
      };

      const event: BreedingEvent = {
        id: uid('ev'),
        species,
        p1Id: p1.id,
        p2Id: p2.id,
        p1Code: p1.code,
        p2Code: p2.code,
        p1DefId: p1.defId,
        p2DefId: p2.defId,
        p1TagNumber: p1.tagNumber,
        p2TagNumber: p2.tagNumber,
        p1PrevState: p1.state,
        p2PrevState: p2.state,
        babyIds: [baby.id],
        createdAt: new Date().toISOString(),
      };

      const statEntry = buildBreedingStatEntry({
        eventId: event.id,
        species,
        p1DefId: p1.defId,
        p2DefId: p2.defId,
        babyDefIds: [babyDef.id],
        catalog,
        createdAt: event.createdAt,
      });

      const wasUnlocked = (stateRef.current.unlockedDefIds ?? []).includes(babyDef.id);

      commit((prev) => {
        const prevUnlocked = prev.unlockedDefIds ?? [];
        const nextUnlocked = prevUnlocked.includes(babyDef.id)
          ? prevUnlocked
          : [...prevUnlocked, babyDef.id];
        return {
          ...prev,
          mounts: [
            baby,
            ...prev.mounts.map((m) =>
              m.id === p1.id || m.id === p2.id ? { ...m, state: 'sterile' as const } : m
            ),
          ],
          enclos: prev.enclos.map((e) => ({
            ...e,
            mountIds: e.mountIds.filter((mid) => mid !== p1.id && mid !== p2.id),
          })),
          history: [event, ...prev.history],
          breedingStats: statEntry
            ? [statEntry, ...(prev.breedingStats ?? [])]
            : prev.breedingStats,
          unlockedDefIds: nextUnlocked,
        };
      });

      if (!wasUnlocked) {
        onAchievementUnlockedRef.current?.(species, babyDef.id);
      }

      return { event, baby };
    },
    [commit, readOnly]
  );

  const addExtraBabyToEvent = useCallback(
    (eventId: string, babyDefId: string, babySex: Sex): MountInstance | null => {
      if (readOnly) return null;
      const curEv = stateRef.current.history.find((h) => h.id === eventId);
      if (!curEv) return null;
      const curCatalog = getCatalog(curEv.species);
      const curDef = curCatalog.find((d) => d.id === babyDefId);
      if (!curDef) return null;
      const previewTag = allocateNextTagNumber(stateRef.current.mounts, curEv.species);
      const wasUnlocked = (stateRef.current.unlockedDefIds ?? []).includes(curDef.id);
      let created: MountInstance | null = null;
      commit((prev) => {
        const ev = prev.history.find((h) => h.id === eventId);
        if (!ev) return prev;
        const p1 = prev.mounts.find((m) => m.id === ev.p1Id);
        const p2 = prev.mounts.find((m) => m.id === ev.p2Id);
        const catalog = getCatalog(ev.species);
        const babyDef = catalog.find((d) => d.id === babyDefId);
        if (!babyDef) return prev;

        const babyTagNumber = allocateNextTagNumber(prev.mounts, ev.species);
        const baby: MountInstance = {
          id: uid('m'),
          species: ev.species,
          defId: babyDef.id,
          code: buildCode(babyDef, babySex),
          tagNumber: babyTagNumber,
          sex: babySex,
          state: 'fertile',
          isWild: false,
          p1Id: ev.p1Id,
          p2Id: ev.p2Id,
          p1DefId: p1?.defId,
          p2DefId: p2?.defId,
          note: `2ᵉ bébé (Reproductrice) de ${p1 ? formatMountRef(p1) : '?'} × ${p2 ? formatMountRef(p2) : '?'}`,
          createdAt: new Date().toISOString(),
        };
        created = baby;

        const newBabyIds = [...ev.babyIds, baby.id];
        const allMounts = [baby, ...prev.mounts];
        const babyDefIds = newBabyIds
          .map((id) => allMounts.find((m) => m.id === id)?.defId)
          .filter((id): id is string => Boolean(id));
        const p1DefId = p1?.defId;
        const p2DefId = p2?.defId;
        const updatedStat =
          p1DefId && p2DefId
            ? buildBreedingStatEntry({
                eventId,
                species: ev.species,
                p1DefId,
                p2DefId,
                babyDefIds,
                catalog,
                createdAt: ev.createdAt,
              })
            : null;
        const prevUnlocked = prev.unlockedDefIds ?? [];
        const nextUnlocked = prevUnlocked.includes(babyDef.id)
          ? prevUnlocked
          : [...prevUnlocked, babyDef.id];

        return {
          ...prev,
          mounts: allMounts,
          history: prev.history.map((h) =>
            h.id === eventId ? { ...h, babyIds: newBabyIds } : h
          ),
          breedingStats: updatedStat
            ? [
                updatedStat,
                ...(prev.breedingStats ?? []).filter((s) => s.eventId !== eventId),
              ]
            : prev.breedingStats,
          unlockedDefIds: nextUnlocked,
        };
      });
      if (!wasUnlocked) {
        onAchievementUnlockedRef.current?.(curEv.species, curDef.id);
      }
      return created ?? {
        id: 'pending',
        species: curEv.species,
        defId: curDef.id,
        code: buildCode(curDef, babySex),
        tagNumber: previewTag,
        sex: babySex,
        state: 'fertile',
        createdAt: new Date().toISOString(),
      };
    },
    [commit, readOnly]
  );

  const undoBreedingEvent = useCallback(
    (eventId: string) => {
      commit((prev) => {
        const ev = prev.history.find((h) => h.id === eventId);
        if (!ev) return prev;
        const babySet = new Set(ev.babyIds);
        return {
          ...prev,
          mounts: prev.mounts
            .filter((m) => !babySet.has(m.id))
            .map((m) => {
              if (m.id === ev.p1Id) return { ...m, state: ev.p1PrevState ?? 'feconde' };
              if (m.id === ev.p2Id) return { ...m, state: ev.p2PrevState ?? 'feconde' };
              return m;
            }),
          enclos: prev.enclos.map((e) => ({
            ...e,
            mountIds: e.mountIds.filter((mid) => !babySet.has(mid)),
          })),
          history: prev.history.filter((h) => h.id !== eventId),
          breedingStats: (prev.breedingStats ?? []).filter((s) => s.eventId !== eventId),
        };
      });
    },
    [commit]
  );

  // === Enclos & minuteurs RTC ===
  const setBreederLevel = useCallback(
    (lvl: number) => {
      const clamped = Math.max(0, Math.min(200, Math.floor(lvl || 0)));
      commit((prev) => ({ ...prev, breederLevel: clamped }));
    },
    [commit]
  );

  const assignMountsToEnclos = useCallback(
    (
      enclosId: number,
      mountIds: string[]
    ): { assignedIds: string[]; skippedIds: string[] } => {
      const targetEnclos = stateRef.current.enclos.find((e) => e.id === enclosId);
      if (!targetEnclos) return { assignedIds: [], skippedIds: mountIds };
      const existingSet = new Set(targetEnclos.mountIds);
      const freeSlots = Math.max(0, ENCLOS_CAPACITY - targetEnclos.mountIds.length);
      const uniqueIncoming = Array.from(new Set(mountIds));
      const newIncoming = uniqueIncoming.filter((id) => !existingSet.has(id));
      const addedIds = newIncoming.slice(0, freeSlots);
      const skippedIds = newIncoming.slice(freeSlots);
      const assignedIds = uniqueIncoming.filter((id) => !skippedIds.includes(id));

      if (assignedIds.length > 0) {
        const assignedSet = new Set(assignedIds);
        commit((prev) => ({
          ...prev,
          enclos: prev.enclos.map((e) => {
            if (e.id !== enclosId) {
              // Remove ONLY actually transferred mounts from other enclos
              return { ...e, mountIds: e.mountIds.filter((id) => !assignedSet.has(id)) };
            }
            const merged = Array.from(new Set([...e.mountIds, ...addedIds])).slice(
              0,
              ENCLOS_CAPACITY
            );
            return { ...e, mountIds: merged };
          }),
        }));
      }

      return { assignedIds, skippedIds };
    },
    [commit]
  );

  const removeMountFromEnclos = useCallback(
    (enclosId: number, mountId: string) => {
      commit((prev) => ({
        ...prev,
        enclos: prev.enclos.map((e) =>
          e.id === enclosId ? { ...e, mountIds: e.mountIds.filter((id) => id !== mountId) } : e
        ),
      }));
    },
    [commit]
  );

  const updateEnclosTierMix = useCallback(
    (enclosId: number, tierMix: FuelTierMix) => {
      const durationSec = computeFuelDurationSec(tierMix);
      commit((prev) => ({
        ...prev,
        enclos: prev.enclos.map((e) =>
          e.id === enclosId ? { ...e, tierMix, durationSec } : e
        ),
      }));
    },
    [commit]
  );

  const startEnclosTimer = useCallback(
    (enclosId: number, customDurationSec?: number) => {
      const now = Date.now();
      commit((prev) => ({
        ...prev,
        enclos: prev.enclos.map((e) => {
          if (e.id !== enclosId) return e;
          const dur = customDurationSec ?? e.durationSec;
          return {
            ...e,
            durationSec: dur,
            startedAt: now,
            endAt: now + dur * 1000,
            notified: false,
          };
        }),
      }));
    },
    [commit]
  );

  const stopEnclosTimer = useCallback(
    (enclosId: number) => {
      commit((prev) => ({
        ...prev,
        enclos: prev.enclos.map((e) =>
          e.id === enclosId
            ? { ...e, startedAt: undefined, endAt: undefined, notified: false }
            : e
        ),
      }));
    },
    [commit]
  );

  const markEnclosNotified = useCallback(
    (enclosId: number) => {
      commit((prev) => ({
        ...prev,
        enclos: prev.enclos.map((e) => (e.id === enclosId ? { ...e, notified: true } : e)),
      }));
    },
    [commit]
  );

  const advanceEnclosStage = useCallback(
    (enclosId: number) => {
      const now = Date.now();
      commit((prev) => ({
        ...prev,
        enclos: prev.enclos.map((e) =>
          e.id === enclosId
            ? {
                ...e,
                stage: 2,
                startedAt: now,
                endAt: now + e.durationSec * 1000,
                notified: false,
              }
            : e
        ),
      }));
    },
    [commit]
  );

  const toggleEnclosXp = useCallback(
    (enclosId: number) => {
      commit((prev) => ({
        ...prev,
        enclos: prev.enclos.map((e) =>
          e.id === enclosId ? { ...e, isXp: !e.isXp } : e
        ),
      }));
    },
    [commit]
  );

  const validateEnclosBatchFeconde = useCallback(
    (enclosId: number) => {
      commit((prev) => {
        const target = prev.enclos.find((e) => e.id === enclosId);
        if (!target) return prev;
        const ids = new Set(target.mountIds);
        return {
          ...prev,
          mounts: prev.mounts.map((m) =>
            ids.has(m.id) ? { ...m, state: 'feconde' as const } : m
          ),
          enclos: prev.enclos.map((e) =>
            e.id === enclosId
              ? {
                  ...e,
                  mountIds: [],
                  stage: 1,
                  startedAt: undefined,
                  endAt: undefined,
                  notified: false,
                }
              : e
          ),
        };
      });
    },
    [commit]
  );

  const addGoal = useCallback(
    (
      species: Species,
      targetDefId: string,
      targetCount: number,
      priority: 'high' | 'normal',
      purpose: 'elevage' | 'vente' = 'elevage'
    ) => {
      const goal: Goal = {
        id: uid('g'),
        species,
        targetDefId,
        targetCount: Math.max(1, targetCount),
        priority,
        purpose,
      };
      commit((prev) => ({ ...prev, goals: [...prev.goals, goal] }));
    },
    [commit]
  );

  const addToSalePipeline = useCallback(
    (
      payload: Omit<SalePipelineItem, 'id' | 'createdAt' | 'updatedAt' | 'status'> & {
        status?: SaleStatus;
      }
    ) => {
      if (readOnly) return;
      const now = new Date().toISOString();
      const item: SalePipelineItem = {
        ...payload,
        id: uid('sale'),
        status: payload.status ?? 'to_prepare',
        createdAt: now,
        updatedAt: now,
      };
      commit((prev) => {
        const existing = prev.salePipeline ?? [];
        if (item.mountId && existing.some((s) => s.mountId === item.mountId && s.status !== 'sold')) {
          return prev;
        }
        return { ...prev, salePipeline: [item, ...existing] };
      });
    },
    [commit, readOnly]
  );

  const updateSalePipelineItem = useCallback(
    (
      id: string,
      patch: Partial<Pick<SalePipelineItem, 'status' | 'askPrice' | 'soldPrice' | 'xpBatchId'>>
    ) => {
      if (readOnly) return;
      const now = new Date().toISOString();
      commit((prev) => ({
        ...prev,
        salePipeline: (prev.salePipeline ?? []).map((item) =>
          item.id === id ? { ...item, ...patch, updatedAt: now } : item
        ),
      }));
    },
    [commit, readOnly]
  );

  const confirmSaleItem = useCallback(
    (id: string, soldPrice: number | undefined) => {
      if (readOnly) return;
      const now = new Date().toISOString();
      commit((prev) => {
        const target = (prev.salePipeline ?? []).find((s) => s.id === id);
        if (!target) return prev;
        const removeMountId = target.mountId;
        return {
          ...prev,
          salePipeline: (prev.salePipeline ?? []).map((item) =>
            item.id === id
              ? {
                  ...item,
                  status: 'sold' as const,
                  soldPrice:
                    typeof soldPrice === 'number' && Number.isFinite(soldPrice) && soldPrice > 0
                      ? Math.round(soldPrice)
                      : item.askPrice,
                  soldAt: now,
                  updatedAt: now,
                }
              : item
          ),
          mounts: removeMountId
            ? prev.mounts.filter((m) => m.id !== removeMountId)
            : prev.mounts,
          enclos: removeMountId
            ? prev.enclos.map((e) => ({
                ...e,
                mountIds: e.mountIds.filter((mid) => mid !== removeMountId),
              }))
            : prev.enclos,
        };
      });
    },
    [commit, readOnly]
  );

  const removeFromSalePipeline = useCallback(
    (id: string) => {
      if (readOnly) return;
      commit((prev) => ({
        ...prev,
        salePipeline: (prev.salePipeline ?? []).filter((item) => item.id !== id),
      }));
    },
    [commit, readOnly]
  );

  const updateGoal = useCallback(
    (id: string, patch: Partial<Omit<Goal, 'id'>>) => {
      commit((prev) => ({
        ...prev,
        goals: prev.goals.map((g) => (g.id === id ? { ...g, ...patch } : g)),
      }));
    },
    [commit]
  );

  const deleteGoal = useCallback(
    (id: string) => {
      commit((prev) => ({ ...prev, goals: prev.goals.filter((g) => g.id !== id) }));
    },
    [commit]
  );

  const importSeedLouis = useCallback(() => {
    commit((prev) => ({
      ...prev,
      mounts: [
        ...(seedLouis as MountInstance[]),
        ...prev.mounts.filter((m) => !m.id.startsWith('seed-dd-')),
      ],
    }));
  }, [commit]);

  const exportJson = useCallback(() => JSON.stringify(state, null, 2), [state]);

  const importJson = useCallback(
    (raw: string): { ok: boolean; error?: string } => {
      if (readOnly) {
        return { ok: false, error: 'Mode lecture seule : import désactivé.' };
      }
      try {
        const parsed = JSON.parse(raw) as Partial<PersistedState>;
        if (!Array.isArray(parsed.mounts)) {
          return { ok: false, error: 'Format JSON invalide (champ mounts manquant).' };
        }
        const defaultLevel = getProfileById(profileId)?.defaultBreederLevel ?? 145;
        commit(normalizeState(parsed, defaultLevel));
        return { ok: true };
      } catch {
        return { ok: false, error: 'Impossible de lire le fichier JSON.' };
      }
    },
    [commit, profileId, readOnly]
  );

  const toggleUnlockedDefId = useCallback(
    (defId: string) => {
      if (readOnly) return;
      commit((prev) => {
        const current = prev.unlockedDefIds ?? [];
        const exists = current.includes(defId);
        return {
          ...prev,
          unlockedDefIds: exists ? current.filter((id) => id !== defId) : [...current, defId],
        };
      });
    },
    [commit, readOnly]
  );

  const setUnlockedDefIdsBatch = useCallback(
    (defIds: string[], unlocked: boolean) => {
      if (readOnly) return;
      commit((prev) => {
        const set = new Set(prev.unlockedDefIds ?? []);
        for (const id of defIds) {
          if (unlocked) set.add(id);
          else set.delete(id);
        }
        return { ...prev, unlockedDefIds: Array.from(set) };
      });
    },
    [commit, readOnly]
  );

  return {
    mounts: state.mounts,
    goals: state.goals,
    history: state.history,
    breedingStats: state.breedingStats ?? [],
    breederLevel: state.breederLevel,
    unlockedEnclos: unlockedEnclosCount(state.breederLevel),
    enclos: state.enclos,
    unlockedDefIds: state.unlockedDefIds ?? [],
    salePipeline: state.salePipeline ?? [],
    readOnly,
    syncStatus,
    conflictUpdatedAt,
    refreshFromRemote,
    addMount,
    addMountsBatch,
    updateMountState,
    updateMount,
    deleteMount,
    cloneMounts,
    undoClone,
    recordBreeding,
    addExtraBabyToEvent,
    undoBreedingEvent,
    setBreederLevel,
    assignMountsToEnclos,
    removeMountFromEnclos,
    updateEnclosTierMix,
    startEnclosTimer,
    stopEnclosTimer,
    markEnclosNotified,
    advanceEnclosStage,
    toggleEnclosXp,
    validateEnclosBatchFeconde,
    addGoal,
    updateGoal,
    deleteGoal,
    addToSalePipeline,
    updateSalePipelineItem,
    confirmSaleItem,
    removeFromSalePipeline,
    toggleUnlockedDefId,
    setUnlockedDefIdsBatch,
    importSeedLouis,
    exportJson,
    importJson,
  };
}

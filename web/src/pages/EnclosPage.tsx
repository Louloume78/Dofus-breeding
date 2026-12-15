import { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  BellOff,
  CheckCircle2,
  Clock,
  Lock,
  Play,
  Plus,
  Search,
  Square,
  Timer,
  Users,
  X,
} from 'lucide-react';
import type { Enclos, FuelTierMix, Goal, MountDefinition, MountInstance, Species } from '../core/types';
import type { ViewMode } from '../core/uiPrefs';
import type { ProfileId } from '../core/profiles';
import {
  BREEDING_ITEMS,
  computeColumnTotals,
  formatKamas,
  type InventoryGridState,
} from '../core/carburants';
import {
  BASE_GAUGE_POINTS,
  ENCLOS_CAPACITY,
  formatClockTime,
  formatDuration,
  FUEL_MAX_UNITS,
  FUEL_PRESETS,
  FUEL_STEP_POINTS,
  fuelMixToUnits,
  fuelUnitsToMix,
  rankFertilesForEnclos,
  type EnclosPriorityCategory,
} from '../core/enclos';
import { resolveInstanceGps } from '../core/genetics';
import { formatMountRef, normalizeText } from '../core/codes';
import { GenBadge, GpLabel, SexBadge } from '../components/MountBadge';
import { MountAvatar } from '../components/MountAvatar';

interface Props {
  species: Species;
  breederLevel: number;
  unlockedEnclos: number;
  enclos: Enclos[];
  mounts: MountInstance[];
  catalog: MountDefinition[];
  goals: Goal[];
  unlockedDefIds: string[];
  inventories?: Record<ProfileId, InventoryGridState>;
  viewMode: ViewMode;
  onSetBreederLevel: (lvl: number) => void;
  onAssignMounts: (enclosId: number, mountIds: string[]) => void;
  onRemoveMount: (enclosId: number, mountId: string) => void;
  onUpdateTierMix: (enclosId: number, mix: FuelTierMix) => void;
  onStartTimer: (enclosId: number, customDurationSec?: number) => void;
  onStopTimer: (enclosId: number) => void;
  onMarkNotified: (enclosId: number) => void;
  onAdvanceStage: (enclosId: number) => void;
  onValidateBatch: (enclosId: number) => void;
}

function playChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.08, now + i * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.14 + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.14);
      osc.stop(now + i * 0.14 + 0.5);
    });
  } catch {
    // ignore audio errors
  }
}

function mixMatches(a: FuelTierMix, b: FuelTierMix): boolean {
  return a.tier1 === b.tier1 && a.tier2 === b.tier2 && a.tier3 === b.tier3 && a.tier4 === b.tier4;
}

export function EnclosPage({
  species,
  breederLevel,
  unlockedEnclos,
  enclos,
  mounts,
  catalog,
  goals,
  unlockedDefIds,
  inventories,
  viewMode,
  onSetBreederLevel,
  onAssignMounts,
  onRemoveMount,
  onUpdateTierMix,
  onStartTimer,
  onStopTimer,
  onMarkNotified,
  onAdvanceStage,
  onValidateBatch,
}: Props) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [notifPerm, setNotifPerm] = useState<NotificationPermission | 'unsupported'>(() =>
    typeof Notification === 'undefined' ? 'unsupported' : Notification.permission
  );
  const [addTarget, setAddTarget] = useState<number | null>(null);
  const [pickedIds, setPickedIds] = useState<string[]>([]);
  const [modalSearch, setModalSearch] = useState('');

  const byDefId = useMemo(() => new Map(catalog.map((d) => [d.id, d])), [catalog]);
  const byInstId = useMemo(() => new Map(mounts.map((m) => [m.id, m])), [mounts]);

  const assignedSet = useMemo(() => {
    const s = new Set<string>();
    for (const e of enclos) for (const id of e.mountIds) s.add(id);
    return s;
  }, [enclos]);

  const speciesGoals = useMemo(
    () => goals.filter((g) => g.species === species),
    [goals, species]
  );

  const availableFertiles = useMemo(
    () => mounts.filter((m) => m.state === 'fertile' && !assignedSet.has(m.id)),
    [mounts, assignedSet]
  );

  const rankedFertiles = useMemo(
    () => rankFertilesForEnclos(availableFertiles, mounts, catalog, speciesGoals, unlockedDefIds),
    [availableFertiles, mounts, catalog, speciesGoals, unlockedDefIds]
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<EnclosPriorityCategory, number> = {
      goal: 0,
      gen_up: 0,
      balance: 0,
      filler: 0,
    };
    for (const r of rankedFertiles) counts[r.category]++;
    return counts;
  }, [rankedFertiles]);

  const filteredModalFertiles = useMemo(() => {
    const q = normalizeText(modalSearch);
    if (!q) return rankedFertiles;
    return rankedFertiles.filter(({ mount: m }) => {
      const def = byDefId.get(m.defId);
      const gps = resolveInstanceGps(m, byInstId, byDefId);
      return normalizeText(
        `${formatMountRef(m)} ${m.code} ${def?.name ?? ''} g${def?.gen ?? ''} ${gps.gp1?.name ?? ''} ${gps.gp2?.name ?? ''}`
      ).includes(q);
    });
  }, [rankedFertiles, byDefId, byInstId, modalSearch]);

  useEffect(() => {
    const t = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);

  useEffect(() => {
    for (const e of enclos) {
      if (e.endAt && !e.notified && nowMs >= e.endAt) {
        onMarkNotified(e.id);
        playChime();
        if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
          try {
            new Notification(`${e.label} terminé !`, {
              body: `${e.mountIds.length} monture(s) prête(s) à passer en Féconde.`,
            });
          } catch {
            // ignore
          }
        }
      }
    }
  }, [enclos, nowMs, onMarkNotified]);

  async function requestNotifications() {
    if (typeof Notification === 'undefined') return;
    const perm = await Notification.requestPermission();
    setNotifPerm(perm);
  }

  function handleTierUnitChange(e: Enclos, key: 'tier2' | 'tier3' | 'tier4', rawUnits: number) {
    const units = fuelMixToUnits(e.tierMix);
    const otherHigher =
      (key === 'tier2' ? 0 : units.tier2) +
      (key === 'tier3' ? 0 : units.tier3) +
      (key === 'tier4' ? 0 : units.tier4);
    const maxForTier = Math.max(0, FUEL_MAX_UNITS - otherHigher);
    const clean = Math.max(0, Math.min(maxForTier, Math.round(Number.isFinite(rawUnits) ? rawUnits : 0)));
    const nextUnits: FuelTierMix = {
      ...units,
      [key]: clean,
    };
    nextUnits.tier1 = Math.max(0, FUEL_MAX_UNITS - (nextUnits.tier2 + nextUnits.tier3 + nextUnits.tier4));
    onUpdateTierMix(e.id, fuelUnitsToMix(nextUnits));
  }

  function handleConfirmAdd(enclosId: number) {
    if (pickedIds.length > 0) {
      onAssignMounts(enclosId, pickedIds);
    }
    setPickedIds([]);
    setAddTarget(null);
  }

  function togglePick(id: string, maxSlots: number) {
    setPickedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= maxSlots) return prev;
      return [...prev, id];
    });
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Enclos &amp; Mise en fécondité</h1>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            Minuteurs temps réel (RTC) conservés hors-ligne · base{' '}
            <strong style={{ color: 'var(--sp-text)' }}>5h 33min</strong> modulable par carburants.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="app-card flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs">
            <span style={{ color: 'var(--text-muted)' }}>Niv. Éleveur :</span>
            <input
              type="number"
              min={0}
              max={200}
              value={breederLevel}
              onChange={(e) => onSetBreederLevel(Number(e.target.value))}
              className="app-input w-14 rounded-md px-1.5 py-0.5 text-center font-mono text-sm font-bold"
              style={{ color: 'var(--sp-text)' }}
            />
            <span style={{ color: 'var(--text-faint)' }}>
              → <strong style={{ color: 'var(--text)' }}>{unlockedEnclos}</strong>/6
            </span>
          </div>

          {notifPerm !== 'unsupported' && (
            <button
              type="button"
              onClick={requestNotifications}
              className="app-chip inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium"
              style={
                notifPerm === 'granted'
                  ? {
                      backgroundColor: 'var(--state-feconde-bg)',
                      borderColor: 'var(--state-feconde-bd)',
                      color: 'var(--state-feconde-fg)',
                    }
                  : undefined
              }
            >
              {notifPerm === 'granted' ? (
                <>
                  <Bell className="h-3.5 w-3.5" />
                  Notifications actives
                </>
              ) : (
                <>
                  <BellOff className="h-3.5 w-3.5" />
                  Activer les notifications
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Summary strip */}
      <div className="app-card flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl px-4 py-3 text-xs">
        <span style={{ color: 'var(--text-muted)' }}>
          Fertiles hors enclos :{' '}
          <strong style={{ color: 'var(--state-fertile-fg)' }}>{availableFertiles.length}</strong>
        </span>
        <span style={{ color: 'var(--text-muted)' }}>
          Priorités :{' '}
          <strong style={{ color: 'var(--sp-text)' }}>{categoryCounts.goal} obj.</strong> ·{' '}
          <strong style={{ color: 'var(--state-feconde-fg)' }}>{categoryCounts.gen_up} gén.+</strong> ·{' '}
          <strong style={{ color: 'var(--state-fertile-fg)' }}>{categoryCounts.balance} éq.</strong> ·{' '}
          <span style={{ color: 'var(--text-faint)' }}>{categoryCounts.filler} rempl.</span>
        </span>
        <span style={{ color: 'var(--text-muted)' }}>
          En cours d'élevage : <strong style={{ color: 'var(--sp-text)' }}>{assignedSet.size}</strong>
        </span>
        <span style={{ color: 'var(--text-muted)' }}>
          Enclos débloqués : <strong style={{ color: 'var(--text)' }}>{unlockedEnclos}</strong> (1 tous les 40 niv.)
        </span>
      </div>

      {/* Enclos Grid */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {enclos.map((e) => {
          const locked = e.id > unlockedEnclos;
          const requiredLvl = (e.id - 1) * 40;
          const remainingSec = e.endAt ? Math.max(0, Math.floor((e.endAt - nowMs) / 1000)) : null;
          const isRunning = remainingSec !== null && remainingSec > 0;
          const isDone = e.endAt !== undefined && remainingSec === 0;
          const units = fuelMixToUnits(e.tierMix);
          const totalUnits = units.tier1 + units.tier2 + units.tier3 + units.tier4;
          const totalPoints = totalUnits * FUEL_STEP_POINTS;
          const progressPct =
            e.startedAt && e.endAt && e.endAt > e.startedAt
              ? Math.min(100, Math.max(0, ((nowMs - e.startedAt) / (e.endAt - e.startedAt)) * 100))
              : 0;
          const freeSlots = Math.max(0, ENCLOS_CAPACITY - e.mountIds.length);
          const resolvedMounts = e.mountIds
            .map((mid) => byInstId.get(mid))
            .filter((m): m is MountInstance => Boolean(m));

          return (
            <div
              key={e.id}
              className={`app-card space-y-4 rounded-2xl p-4 transition ${
                locked ? 'opacity-55' : ''
              } ${isDone ? 'ready-pulse' : ''}`}
              style={{
                borderColor: isDone
                  ? 'var(--sp)'
                  : isRunning
                    ? 'var(--sp-border)'
                    : 'var(--border)',
              }}
            >
              {/* Top row */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {locked ? (
                    <Lock className="h-4 w-4" style={{ color: 'var(--text-faint)' }} />
                  ) : (
                    <Timer className="h-4 w-4" style={{ color: 'var(--sp)' }} />
                  )}
                  <h2 className="font-bold">{e.label}</h2>
                  <span
                    className="app-soft rounded-md px-2 py-0.5 font-mono text-xs"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {e.mountIds.length}/{ENCLOS_CAPACITY}
                  </span>
                </div>

                {locked ? (
                  <span className="text-xs" style={{ color: 'var(--text-faint)' }}>
                    Débloqué niv. {requiredLvl}
                  </span>
                ) : isDone ? (
                  <span
                    className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold"
                    style={{ backgroundColor: 'var(--sp)', color: 'var(--sp-ink)' }}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Terminé !
                  </span>
                ) : isRunning && e.endAt ? (
                  <div className="flex items-center gap-2 text-xs">
                    <span
                      className="rounded-full px-2.5 py-0.5 font-mono text-sm font-bold tabular-nums"
                      style={{ backgroundColor: 'var(--sp-soft)', color: 'var(--sp-text)' }}
                    >
                      {formatDuration(remainingSec!)}
                    </span>
                    <span style={{ color: 'var(--text-faint)' }}>(fin {formatClockTime(e.endAt)})</span>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-2 text-xs" style={{ color: 'var(--text-muted)' }}>
                    <Clock className="h-3.5 w-3.5" />
                    <span>
                      Durée : <strong style={{ color: 'var(--text)' }}>{formatDuration(e.durationSec)}</strong>
                    </span>
                    {!locked && (
                      <span
                        className={`rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${
                          (e.stage ?? 1) === 2
                            ? 'border-amber-500/30 bg-amber-500/15 text-amber-400'
                            : 'border-sky-500/30 bg-sky-500/15 text-sky-400'
                        }`}
                        title={
                          (e.stage ?? 1) === 2
                            ? '2e passage : dernière jauge à monter'
                            : '1er passage : 2 jauges sur 3'
                        }
                      >
                        Stage {e.stage ?? 1}/2
                      </span>
                    )}
                  </div>
                )}
              </div>

              {!locked && (
                <>
                  {/* Progress bar */}
                  {(isRunning || isDone) && (
                    <div
                      className="h-2 overflow-hidden rounded-full"
                      style={{ backgroundColor: 'var(--surface-2)' }}
                    >
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${isDone ? 100 : progressPct}%`,
                          backgroundColor: 'var(--sp)',
                        }}
                      />
                    </div>
                  )}

                  {/* Fuel tier calculator + clickable preset chips */}
                  <div className="app-soft space-y-2.5 rounded-xl p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className="text-[11px] font-semibold uppercase tracking-wide"
                        style={{ color: 'var(--text-faint)' }}
                      >
                        Carburants (multiples de {FUEL_STEP_POINTS.toLocaleString('fr-FR')} pts)
                      </span>
                      <span
                        className="font-mono text-[11px] font-semibold"
                        style={{ color: 'var(--state-feconde-fg)' }}
                      >
                        {totalPoints.toLocaleString('fr-FR')} / {BASE_GAUGE_POINTS.toLocaleString('fr-FR')} pts ({totalUnits}/{FUEL_MAX_UNITS}) ✓
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {FUEL_PRESETS.map((p) => {
                        const active = mixMatches(fuelUnitsToMix(units), p.mix);
                        return (
                          <button
                            key={p.label}
                            type="button"
                            onClick={() => onUpdateTierMix(e.id, p.mix)}
                            className={`app-chip cursor-pointer rounded-full px-2.5 py-0.5 text-[11px] ${
                              active ? 'app-chip-active' : ''
                            }`}
                          >
                            {p.label}
                          </button>
                        );
                      })}
                    </div>

                    <div className="grid grid-cols-4 gap-2 text-xs">
                      <div className="space-y-1">
                        <span className="block text-[10px]" style={{ color: 'var(--text-faint)' }}>
                          Tier 1 (auto)
                        </span>
                        <div
                          className="app-input flex items-center justify-between rounded-lg px-2 py-1 font-mono text-xs font-semibold opacity-80"
                          title="Complément automatique pour atteindre 20 000 pts"
                        >
                          <span>{units.tier1}</span>
                          <span className="text-[9px]" style={{ color: 'var(--text-faint)' }}>
                            {(units.tier1 * FUEL_STEP_POINTS).toLocaleString('fr-FR')}
                          </span>
                        </div>
                      </div>
                      {(
                        [
                          ['tier2', 'Tier 2'],
                          ['tier3', 'Tier 3'],
                          ['tier4', 'Tier 4'],
                        ] as const
                      ).map(([key, label]) => {
                        const otherHigher =
                          (key === 'tier2' ? 0 : units.tier2) +
                          (key === 'tier3' ? 0 : units.tier3) +
                          (key === 'tier4' ? 0 : units.tier4);
                        const maxForTier = Math.max(0, FUEL_MAX_UNITS - otherHigher);
                        return (
                          <label key={key} className="space-y-1">
                            <span className="flex items-center justify-between text-[10px]" style={{ color: 'var(--text-faint)' }}>
                              <span>{label}</span>
                              <span className="font-mono">
                                {(units[key] * FUEL_STEP_POINTS).toLocaleString('fr-FR')}
                              </span>
                            </span>
                            <input
                              type="number"
                              min={0}
                              max={maxForTier}
                              step={1}
                              value={units[key]}
                              onChange={(ev) => handleTierUnitChange(e, key, Number(ev.target.value))}
                              className="app-input w-full rounded-lg px-2 py-1 font-mono text-xs"
                            />
                          </label>
                        );
                      })}
                    </div>

                    {inventories && (
                      <div
                        className="border-t pt-2 space-y-1.5"
                        style={{ borderColor: 'var(--border)' }}
                      >
                        <div
                          className="text-[10px] font-semibold uppercase tracking-wide"
                          style={{ color: 'var(--text-faint)' }}
                        >
                          Stock en inventaire (pts) — détail par profil
                        </div>
                        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                          {BREEDING_ITEMS.map((item, colIdx) => {
                            const l1 = computeColumnTotals(inventories.louis.t1, colIdx).pts;
                            const l2 = computeColumnTotals(inventories.louis.t2, colIdx).pts;
                            const l3 = computeColumnTotals(inventories.louis.t3, colIdx).pts;
                            const v1 = computeColumnTotals(inventories.vincent.t1, colIdx).pts;
                            const v2 = computeColumnTotals(inventories.vincent.t2, colIdx).pts;
                            const v3 = computeColumnTotals(inventories.vincent.t3, colIdx).pts;
                            return (
                              <div
                                key={item}
                                className="rounded-lg border px-2 py-1 text-[10px]"
                                style={{
                                  backgroundColor: 'var(--surface)',
                                  borderColor: 'var(--border)',
                                }}
                              >
                                <div className="truncate font-semibold">{item}</div>
                                <div className="flex justify-between gap-1 tabular-nums" style={{ color: 'var(--text-muted)' }}>
                                  <span>Louis</span>
                                  <span>
                                    T1:{formatKamas(l1)} · T2:{formatKamas(l2)} · T3:{formatKamas(l3)}
                                  </span>
                                </div>
                                <div className="flex justify-between gap-1 tabular-nums" style={{ color: 'var(--text-muted)' }}>
                                  <span>Vincent</span>
                                  <span>
                                    T1:{formatKamas(v1)} · T2:{formatKamas(v2)} · T3:{formatKamas(v3)}
                                  </span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Assigned mounts (Visual Slots OR Fast Chips) */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span
                        className="inline-flex items-center gap-1.5 text-xs font-semibold"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        <Users className="h-3.5 w-3.5" />
                        Emplacements ({e.mountIds.length}/{ENCLOS_CAPACITY})
                      </span>
                      {freeSlots > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setAddTarget(e.id);
                            setPickedIds([]);
                            setModalSearch('');
                          }}
                          className="cursor-pointer text-xs font-semibold transition hover:opacity-80"
                          style={{ color: 'var(--sp-text)' }}
                        >
                          + Ajouter ({freeSlots} libre{freeSlots > 1 ? 's' : ''})
                        </button>
                      )}
                    </div>

                    {viewMode === 'visual' ? (
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                        {resolvedMounts.map((m) => {
                          const def = byDefId.get(m.defId);
                          const gps = resolveInstanceGps(m, byInstId, byDefId);
                          const gpTitle = gps.isEmpty
                            ? 'GP non renseignés'
                            : `${gps.isFallback ? 'GP (recette) : ' : 'GP : '}${gps.gp1?.name ?? '?'} · ${gps.gp2?.name ?? '?'}`;
                          return (
                            <div
                              key={m.id}
                              title={`${def?.name ?? m.defId} (${formatMountRef(m)} · GNNS ${m.code}) — ${gpTitle}`}
                              className="app-soft group relative flex flex-col items-center gap-1 rounded-xl p-2 text-center"
                            >
                              <button
                                type="button"
                                onClick={() => onRemoveMount(e.id, m.id)}
                                title="Retirer de l'enclos"
                                className="absolute top-1 right-1 cursor-pointer rounded-full p-0.5 opacity-60 transition hover:bg-rose-500/20 hover:text-rose-400 hover:opacity-100"
                                style={{ color: 'var(--text-faint)' }}
                              >
                                <X className="h-3 w-3" />
                              </button>
                              <MountAvatar species={species} name={def?.name ?? m.defId} size="md" />
                              <span className="w-full truncate font-mono text-[10px] font-semibold">
                                {formatMountRef(m)}
                              </span>
                              <GpLabel gp1={gps.gp1} gp2={gps.gp2} isFallback={gps.isFallback} className="w-full text-[9px]" />
                            </div>
                          );
                        })}
                        {freeSlots > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setAddTarget(e.id);
                              setPickedIds([]);
                              setModalSearch('');
                            }}
                            className="flex min-h-[76px] cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed p-2 transition hover:opacity-85"
                            style={{ borderColor: 'var(--sp-border)', color: 'var(--sp-text)' }}
                          >
                            <Plus className="h-4 w-4" />
                            <span className="text-[10px] font-semibold">
                              +{freeSlots} libre{freeSlots > 1 ? 's' : ''}
                            </span>
                          </button>
                        )}
                      </div>
                    ) : resolvedMounts.length === 0 ? (
                      <div
                        className="app-soft rounded-xl border-dashed px-3 py-4 text-center text-xs"
                        style={{ color: 'var(--text-faint)' }}
                      >
                        Aucune monture assignée.
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {resolvedMounts.map((m) => {
                          const def = byDefId.get(m.defId);
                          const gps = resolveInstanceGps(m, byInstId, byDefId);
                          const gpTitle = gps.isEmpty
                            ? 'GP non renseignés'
                            : `${gps.isFallback ? 'GP (recette) : ' : 'GP : '}${gps.gp1?.name ?? '?'} · ${gps.gp2?.name ?? '?'}`;
                          return (
                            <span
                              key={m.id}
                              title={gpTitle}
                              className="app-soft inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs"
                            >
                              <MountAvatar species={species} name={def?.name ?? m.defId} size="xs" />
                              <span className="font-mono font-semibold" style={{ color: 'var(--sp-text)' }} title={`GNNS : ${m.code}`}>
                                {formatMountRef(m)}
                              </span>
                              {def && <GenBadge gen={def.gen} />}
                              <span>{def?.name ?? m.defId}</span>
                              {!gps.isEmpty && (
                                <span
                                  className="max-w-[140px] truncate text-[10px]"
                                  style={{ color: 'var(--text-faint)' }}
                                >
                                  ({gps.gp1?.name ?? '?'} · {gps.gp2?.name ?? '?'})
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={() => onRemoveMount(e.id, m.id)}
                                className="cursor-pointer hover:text-rose-400"
                                style={{ color: 'var(--text-faint)' }}
                                title="Retirer de l'enclos"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Action buttons */}
                  <div
                    className="flex flex-wrap items-center gap-2 border-t pt-3"
                    style={{ borderColor: 'var(--border)' }}
                  >
                    {!isRunning ? (
                      <button
                        type="button"
                        disabled={e.mountIds.length === 0}
                        onClick={() => onStartTimer(e.id)}
                        className="app-btn-primary inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs"
                      >
                        <Play className="h-3.5 w-3.5" />
                        Lancer ({formatDuration(e.durationSec)})
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onStopTimer(e.id)}
                        className="app-chip inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium"
                      >
                        <Square className="h-3.5 w-3.5" />
                        Arrêter
                      </button>
                    )}

                    {(e.stage ?? 1) === 1 && (
                      <button
                        type="button"
                        disabled={e.mountIds.length === 0}
                        onClick={() => onAdvanceStage(e.id)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-40"
                        style={
                          isDone
                            ? { backgroundColor: 'var(--sp)', color: 'var(--sp-ink)', borderColor: 'var(--sp)' }
                            : {
                                backgroundColor: 'rgba(14, 165, 233, 0.12)',
                                borderColor: 'rgba(14, 165, 233, 0.35)',
                                color: '#38bdf8',
                              }
                        }
                        title="Valide le 1er passage (2 jauges) et prépare l'enclos pour le 2e passage (3e jauge)"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Valider le 1er stage
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={e.mountIds.length === 0}
                      onClick={() => onValidateBatch(e.id)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-40"
                      style={
                        isDone && (e.stage ?? 1) === 2
                          ? { backgroundColor: 'var(--sp)', color: 'var(--sp-ink)', borderColor: 'var(--sp)' }
                          : {
                              backgroundColor: 'var(--state-feconde-bg)',
                              borderColor: 'var(--state-feconde-bd)',
                              color: 'var(--state-feconde-fg)',
                            }
                      }
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {(e.stage ?? 1) === 2 ? 'Tout valider en Féconde' : 'Passer en Féconde'}
                    </button>
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>

      {/* Visual Multi-Select Picker Modal */}
      {addTarget !== null && (() => {
        const target = enclos.find((x) => x.id === addTarget);
        const freeSlots = target ? Math.max(0, ENCLOS_CAPACITY - target.mountIds.length) : 0;
        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            style={{ backgroundColor: 'var(--modal-backdrop)', backdropFilter: 'blur(4px)' }}
            onClick={(ev) => {
              if (ev.target === ev.currentTarget) setAddTarget(null);
            }}
          >
            <div className="app-card flex max-h-[84vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl">
              <div
                className="flex items-center justify-between border-b p-4"
                style={{ borderColor: 'var(--border)' }}
              >
                <div>
                  <h3 className="text-sm font-bold">
                    Ajouter à {target?.label} ({pickedIds.length} / {freeSlots} places)
                  </h3>
                  <p className="text-xs" style={{ color: 'var(--text-faint)' }}>
                    {availableFertiles.length} monture(s) Fertile(s) disponible(s)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAddTarget(null)}
                  className="app-chip cursor-pointer rounded-lg p-1.5"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div
                className="flex flex-wrap items-center gap-2 border-b p-3"
                style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-2)' }}
              >
                <div className="relative min-w-[180px] flex-1">
                  <Search
                    className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5"
                    style={{ color: 'var(--text-faint)' }}
                  />
                  <input
                    type="text"
                    value={modalSearch}
                    onChange={(ev) => setModalSearch(ev.target.value)}
                    placeholder="Filtrer par variété ou code…"
                    className="app-input w-full rounded-lg py-1.5 pr-3 pl-8 text-xs"
                  />
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setPickedIds(filteredModalFertiles.slice(0, freeSlots).map((r) => r.mount.id))
                  }
                  className="app-chip app-chip-active cursor-pointer rounded-lg px-2.5 py-1.5 text-xs"
                  title="Sélectionne automatiquement les meilleures montures selon : Objectifs > Montée gén. > Équilibre > Remplissage"
                >
                  Remplir ({Math.min(freeSlots, filteredModalFertiles.length)})
                </button>
              </div>

              <div className="grid grid-cols-1 gap-2 overflow-y-auto p-4 sm:grid-cols-2">
                {filteredModalFertiles.length === 0 ? (
                  <div
                    className="col-span-full py-8 text-center text-xs"
                    style={{ color: 'var(--text-faint)' }}
                  >
                    Aucune monture Fertile libre.
                  </div>
                ) : (
                  filteredModalFertiles.map((r) => {
                    const m = r.mount;
                    const def = byDefId.get(m.defId);
                    const gps = resolveInstanceGps(m, byInstId, byDefId);
                    const checked = pickedIds.includes(m.id);
                    const badgeStyle: React.CSSProperties =
                      r.category === 'goal'
                        ? { backgroundColor: 'var(--sp-soft)', color: 'var(--sp-text)' }
                        : r.category === 'gen_up'
                          ? {
                              backgroundColor: 'var(--state-feconde-bg)',
                              color: 'var(--state-feconde-fg)',
                            }
                          : r.category === 'balance'
                            ? {
                                backgroundColor: 'var(--state-fertile-bg)',
                                color: 'var(--state-fertile-fg)',
                              }
                            : { backgroundColor: 'var(--surface-2)', color: 'var(--text-faint)' };
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => togglePick(m.id, freeSlots)}
                        title={r.reason}
                        className={`app-mount-card flex cursor-pointer items-center gap-2.5 rounded-xl p-2.5 text-left ${
                          checked ? 'app-mount-card-selected' : ''
                        }`}
                      >
                        <MountAvatar species={species} name={def?.name ?? m.defId} size="md" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="truncate text-xs font-bold">{def?.name ?? m.defId}</span>
                            <span
                              className="shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-semibold"
                              style={badgeStyle}
                            >
                              {r.badge}
                            </span>
                          </div>
                          <div className="mt-0.5 flex items-center gap-1.5">
                            {def && <GenBadge gen={def.gen} />}
                            <span className="font-mono text-[11px]" style={{ color: 'var(--text-faint)' }} title={`GNNS : ${m.code}`}>
                              {formatMountRef(m)}
                            </span>
                          </div>
                          <GpLabel gp1={gps.gp1} gp2={gps.gp2} isFallback={gps.isFallback} className="mt-0.5" />
                        </div>
                        <SexBadge sex={m.sex} compact />
                      </button>
                    );
                  })
                )}
              </div>

              <div
                className="flex justify-end gap-2 border-t p-3.5"
                style={{ borderColor: 'var(--border)' }}
              >
                <button
                  type="button"
                  onClick={() => setAddTarget(null)}
                  className="app-chip cursor-pointer rounded-lg px-3 py-1.5 text-xs"
                >
                  Annuler
                </button>
                <button
                  type="button"
                  disabled={pickedIds.length === 0}
                  onClick={() => handleConfirmAdd(addTarget)}
                  className="app-btn-primary cursor-pointer rounded-lg px-4 py-1.5 text-xs"
                >
                  Envoyer {pickedIds.length} monture(s)
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}

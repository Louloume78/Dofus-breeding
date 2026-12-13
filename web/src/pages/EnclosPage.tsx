import { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  BellOff,
  CheckCircle2,
  Clock,
  Lock,
  Play,
  Square,
  Timer,
  Users,
  X,
} from 'lucide-react';
import type { Enclos, FuelTierMix, MountDefinition, MountInstance } from '../core/types';
import {
  ENCLOS_CAPACITY,
  formatClockTime,
  formatDuration,
  FUEL_PRESETS,
} from '../core/enclos';
import { GenBadge, SexBadge } from '../components/MountBadge';

interface Props {
  breederLevel: number;
  unlockedEnclos: number;
  enclos: Enclos[];
  mounts: MountInstance[];
  catalog: MountDefinition[];
  onSetBreederLevel: (lvl: number) => void;
  onAssignMounts: (enclosId: number, mountIds: string[]) => void;
  onRemoveMount: (enclosId: number, mountId: string) => void;
  onUpdateTierMix: (enclosId: number, mix: FuelTierMix) => void;
  onStartTimer: (enclosId: number, customDurationSec?: number) => void;
  onStopTimer: (enclosId: number) => void;
  onMarkNotified: (enclosId: number) => void;
  onValidateBatch: (enclosId: number) => void;
}

function playChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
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

export function EnclosPage({
  breederLevel,
  unlockedEnclos,
  enclos,
  mounts,
  catalog,
  onSetBreederLevel,
  onAssignMounts,
  onRemoveMount,
  onUpdateTierMix,
  onStartTimer,
  onStopTimer,
  onMarkNotified,
  onValidateBatch,
}: Props) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [notifPerm, setNotifPerm] = useState<NotificationPermission | 'unsupported'>(() =>
    typeof Notification === 'undefined' ? 'unsupported' : Notification.permission
  );
  const [addTarget, setAddTarget] = useState<number | null>(null);
  const [pickedIds, setPickedIds] = useState<string[]>([]);

  const byDefId = useMemo(() => new Map(catalog.map((d) => [d.id, d])), [catalog]);
  const byInstId = useMemo(() => new Map(mounts.map((m) => [m.id, m])), [mounts]);

  // All mounts currently assigned to any enclos
  const assignedSet = useMemo(() => {
    const s = new Set<string>();
    for (const e of enclos) for (const id of e.mountIds) s.add(id);
    return s;
  }, [enclos]);

  const availableFertiles = useMemo(
    () => mounts.filter((m) => m.state === 'fertile' && !assignedSet.has(m.id)),
    [mounts, assignedSet]
  );

  // Tick every second for RTC countdown
  useEffect(() => {
    const t = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);

  // Fire browser notification + chime when a timer reaches 0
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

  function handleTierChange(e: Enclos, key: keyof FuelTierMix, val: number) {
    const clean = Math.max(0, Math.min(100, val || 0));
    onUpdateTierMix(e.id, { ...e.tierMix, [key]: clean });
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
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Enclos &amp; Mise en fécondité
          </h1>
          <p className="text-sm text-slate-400">
            Minuteurs en temps réel (RTC) conservés même après fermeture · base <strong className="text-amber-300">5h 33min</strong> (Tier 1) modulable par carburants.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs">
            <span className="text-slate-400">Niv. Éleveur :</span>
            <input
              type="number"
              min={0}
              max={200}
              value={breederLevel}
              onChange={(e) => onSetBreederLevel(Number(e.target.value))}
              className="w-16 rounded border border-slate-700 bg-slate-950 px-2 py-0.5 text-center font-mono text-sm font-bold text-amber-300 focus:border-amber-500 focus:outline-none"
            />
            <span className="text-slate-400">
              → <strong className="text-white">{unlockedEnclos}</strong> / 6 enclos
            </span>
          </div>

          {notifPerm !== 'unsupported' && (
            <button
              type="button"
              onClick={requestNotifications}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition ${
                notifPerm === 'granted'
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                  : 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
              }`}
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
      <div className="flex flex-wrap items-center gap-4 rounded-xl border border-slate-800 bg-slate-900/60 px-4 py-3 text-xs text-slate-300">
        <span>
          Fertiles hors enclos : <strong className="text-sky-300">{availableFertiles.length}</strong>
        </span>
        <span>
          En cours d'élevage : <strong className="text-amber-300">{assignedSet.size}</strong>
        </span>
        <span>
          Enclos débloqués : <strong className="text-white">{unlockedEnclos}</strong> (1 enclos tous les 40 niv. Éleveur)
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
          const mixSum = e.tierMix.tier1 + e.tierMix.tier2 + e.tierMix.tier3 + e.tierMix.tier4;
          const progressPct =
            e.startedAt && e.endAt && e.endAt > e.startedAt
              ? Math.min(100, Math.max(0, ((nowMs - e.startedAt) / (e.endAt - e.startedAt)) * 100))
              : 0;
          const freeSlots = Math.max(0, ENCLOS_CAPACITY - e.mountIds.length);

          return (
            <div
              key={e.id}
              className={`rounded-xl border p-4 space-y-4 ${
                locked
                  ? 'border-slate-800/60 bg-slate-950/60 opacity-60'
                  : isDone
                    ? 'border-emerald-500/50 bg-emerald-950/15'
                    : isRunning
                      ? 'border-amber-500/40 bg-slate-900/80'
                      : 'border-slate-800 bg-slate-900/70'
              }`}
            >
              {/* Top row */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {locked ? (
                    <Lock className="h-4 w-4 text-slate-500" />
                  ) : (
                    <Timer className={`h-4 w-4 ${isDone ? 'text-emerald-400' : 'text-amber-400'}`} />
                  )}
                  <h2 className="font-semibold text-white">{e.label}</h2>
                  <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-xs text-slate-300">
                    {e.mountIds.length}/{ENCLOS_CAPACITY}
                  </span>
                </div>

                {locked ? (
                  <span className="text-xs text-slate-500">Débloqué niv. {requiredLvl}</span>
                ) : isDone ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-xs font-bold text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Terminé !
                  </span>
                ) : isRunning && e.endAt ? (
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-mono text-base font-bold text-amber-300">
                      {formatDuration(remainingSec!)}
                    </span>
                    <span className="text-slate-400">(fin {formatClockTime(e.endAt)})</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 text-xs text-slate-400">
                    <Clock className="h-3.5 w-3.5" />
                    Durée : <strong className="text-slate-200">{formatDuration(e.durationSec)}</strong>
                  </div>
                )}
              </div>

              {!locked && (
                <>
                  {/* Progress bar if running / done */}
                  {(isRunning || isDone) && (
                    <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                      <div
                        className={`h-full rounded-full transition-all ${
                          isDone ? 'bg-emerald-400' : 'bg-amber-400'
                        }`}
                        style={{ width: `${isDone ? 100 : progressPct}%` }}
                      />
                    </div>
                  )}

                  {/* Fuel tier calculator */}
                  <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                        Carburants (mix %)
                      </span>
                      <span
                        className={`text-[11px] font-mono ${
                          mixSum === 100 ? 'text-emerald-300' : 'text-amber-300'
                        }`}
                      >
                        Total : {mixSum}% {mixSum === 100 ? 'OK' : '(normalisé auto)'}
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-2 text-xs">
                      {(
                        [
                          ['tier1', 'Tier 1'],
                          ['tier2', 'Tier 2'],
                          ['tier3', 'Tier 3'],
                          ['tier4', 'Tier 4'],
                        ] as const
                      ).map(([key, label]) => (
                        <label key={key} className="space-y-1">
                          <span className="block text-[10px] text-slate-400">{label}</span>
                          <input
                            type="number"
                            min={0}
                            max={100}
                            value={e.tierMix[key]}
                            onChange={(ev) => handleTierChange(e, key, Number(ev.target.value))}
                            className="w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 font-mono text-xs text-white focus:border-amber-500 focus:outline-none"
                          />
                        </label>
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {FUEL_PRESETS.map((p) => (
                        <button
                          key={p.label}
                          type="button"
                          onClick={() => onUpdateTierMix(e.id, p.mix)}
                          className="rounded border border-slate-700 bg-slate-900 px-2 py-0.5 text-[10px] text-slate-300 transition hover:border-amber-500/50 hover:text-amber-200"
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Assigned mounts */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300">
                        <Users className="h-3.5 w-3.5 text-slate-400" />
                        Montures dans l'enclos
                      </span>
                      {freeSlots > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setAddTarget(e.id);
                            setPickedIds([]);
                          }}
                          className="text-xs font-medium text-amber-300 hover:text-amber-200"
                        >
                          + Ajouter (max {freeSlots})
                        </button>
                      )}
                    </div>

                    {e.mountIds.length === 0 ? (
                      <div className="rounded-lg border border-dashed border-slate-800 px-3 py-4 text-center text-xs text-slate-500">
                        Aucune monture assignée.
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {e.mountIds.map((mid) => {
                          const m = byInstId.get(mid);
                          const def = m ? byDefId.get(m.defId) : undefined;
                          if (!m) return null;
                          return (
                            <span
                              key={mid}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-2 py-1 text-xs"
                            >
                              <span className="font-mono text-amber-300">{m.code}</span>
                              {def && <GenBadge gen={def.gen} />}
                              <span className="text-slate-200">{def?.name ?? m.defId}</span>
                              <button
                                type="button"
                                onClick={() => onRemoveMount(e.id, mid)}
                                className="text-slate-500 hover:text-rose-300"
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
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {!isRunning ? (
                      <button
                        type="button"
                        disabled={e.mountIds.length === 0}
                        onClick={() => onStartTimer(e.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Play className="h-3.5 w-3.5" />
                        Lancer ({formatDuration(e.durationSec)})
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onStopTimer(e.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
                      >
                        <Square className="h-3.5 w-3.5" />
                        Arrêter
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={e.mountIds.length === 0}
                      onClick={() => onValidateBatch(e.id)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${
                        isDone
                          ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                          : 'border border-emerald-500/30 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Tout valider en Féconde
                    </button>
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>

      {/* Picker modal */}
      {addTarget !== null && (() => {
        const target = enclos.find((x) => x.id === addTarget);
        const freeSlots = target ? Math.max(0, ENCLOS_CAPACITY - target.mountIds.length) : 0;
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
            <div className="w-full max-w-2xl rounded-xl border border-slate-700 bg-slate-900 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-white">
                  Ajouter à {target?.label} ({pickedIds.length} / {freeSlots} places)
                </h3>
                <button
                  type="button"
                  onClick={() => setAddTarget(null)}
                  className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>{availableFertiles.length} monture(s) Fertile(s) disponible(s)</span>
                <button
                  type="button"
                  onClick={() =>
                    setPickedIds(availableFertiles.slice(0, freeSlots).map((m) => m.id))
                  }
                  className="text-amber-300 hover:text-amber-200"
                >
                  Sélectionner les {Math.min(freeSlots, availableFertiles.length)} premières
                </button>
              </div>

              <div className="max-h-80 overflow-y-auto divide-y divide-slate-800 rounded-lg border border-slate-800">
                {availableFertiles.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-500">
                    Aucune monture Fertile libre.
                  </div>
                ) : (
                  availableFertiles.map((m) => {
                    const def = byDefId.get(m.defId);
                    const checked = pickedIds.includes(m.id);
                    return (
                      <label
                        key={m.id}
                        className={`flex cursor-pointer items-center justify-between gap-2 px-3 py-2 text-xs transition hover:bg-slate-800/60 ${
                          checked ? 'bg-amber-500/10' : ''
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => togglePick(m.id, freeSlots)}
                            className="h-4 w-4 rounded border-slate-600 accent-amber-500"
                          />
                          <span className="font-mono text-amber-300">{m.code}</span>
                          {def && <GenBadge gen={def.gen} />}
                          <span className="font-medium text-white">{def?.name ?? m.defId}</span>
                        </div>
                        <SexBadge sex={m.sex} />
                      </label>
                    );
                  })
                )}
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAddTarget(null)}
                  className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-700"
                >
                  Annuler
                </button>
                <button
                  type="button"
                  disabled={pickedIds.length === 0}
                  onClick={() => handleConfirmAdd(addTarget)}
                  className="rounded-lg bg-amber-500 px-4 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-40"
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

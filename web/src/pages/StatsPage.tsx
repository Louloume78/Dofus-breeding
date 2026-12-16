import { useEffect, useMemo, useState } from 'react';
import { BarChart3, AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';
import type { BreedingEvent, BreedingStatEntry, MountInstance, Species } from '../core/types';
import { PROFILES, type ProfileId } from '../core/profiles';
import { aggregateBreedingStats, backfillBreedingStats } from '../core/historyStats';
import { getCatalog } from '../data';
import { fetchRemoteState, isSupabaseConfigured } from '../core/supabase';
import { loadProfileBreedingStats } from '../store/useBreedingStore';

interface Props {
  species: Species;
  activeProfileId: ProfileId;
  activeProfileStats: BreedingStatEntry[];
  pin?: string | null;
}

type AccountScope = ProfileId | 'both';

function fmtPct(val: number): string {
  return `${val.toFixed(1)}%`;
}

function fmtDelta(val: number): string {
  const sign = val > 0 ? '+' : '';
  return `${sign}${val.toFixed(1)} pts`;
}

export function StatsPage({ species, activeProfileId, activeProfileStats, pin = null }: Props) {
  const [scope, setScope] = useState<AccountScope>(activeProfileId);
  const [remoteStats, setRemoteStats] = useState<Partial<Record<ProfileId, BreedingStatEntry[]>>>({});
  const [loadingRemote, setLoadingRemote] = useState(false);
  const [remoteError, setRemoteError] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured || !pin) return;
    const otherProfiles = PROFILES.filter((p) => p.id !== activeProfileId);
    if (otherProfiles.length === 0) return;

    let cancelled = false;
    setLoadingRemote(true);
    setRemoteError(false);
    Promise.all(
      otherProfiles.map(async (p) => {
        try {
          const data = await fetchRemoteState<{
            breedingStats?: BreedingStatEntry[];
            history?: BreedingEvent[];
            mounts?: MountInstance[];
          }>(p.id, pin);
          const rawStats = Array.isArray(data?.breedingStats) ? data.breedingStats : [];
          const history = Array.isArray(data?.history) ? data.history : [];
          const mounts = Array.isArray(data?.mounts) ? data.mounts : [];
          const computed = backfillBreedingStats(history, rawStats, mounts, getCatalog);
          return [p.id, computed] as const;
        } catch {
          setRemoteError(true);
          return [p.id, loadProfileBreedingStats(p.id)] as const;
        }
      })
    )
      .then((results) => {
        if (cancelled) return;
        const next: Partial<Record<ProfileId, BreedingStatEntry[]>> = {};
        for (const [id, list] of results) next[id] = list;
        setRemoteStats(next);
      })
      .finally(() => {
        if (!cancelled) setLoadingRemote(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeProfileId, pin]);

  const entries = useMemo(() => {
    const getForProfile = (id: ProfileId) => {
      if (id === activeProfileId) return activeProfileStats;
      if (id in remoteStats) return remoteStats[id] ?? [];
      return loadProfileBreedingStats(id);
    };

    if (scope === 'both') {
      return PROFILES.flatMap((p) => getForProfile(p.id));
    }
    return getForProfile(scope);
  }, [scope, activeProfileId, activeProfileStats, remoteStats]);

  const stats = useMemo(
    () => aggregateBreedingStats(entries, species),
    [entries, species]
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Statistiques</h1>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            Taux d&apos;obtention réel vs théorique (réussite = au moins un bébé de génération &gt; max des parents).
          </p>
        </div>

        <div className="app-soft inline-flex rounded-xl p-1 text-xs font-medium">
          {PROFILES.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setScope(p.id)}
              className="rounded-lg px-3 py-1.5 transition"
              style={
                scope === p.id
                  ? { backgroundColor: 'var(--sp)', color: '#fff' }
                  : { color: 'var(--text-muted)' }
              }
            >
              {p.name}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setScope('both')}
            className="rounded-lg px-3 py-1.5 transition"
            style={
              scope === 'both'
                ? { backgroundColor: 'var(--sp)', color: '#fff' }
                : { color: 'var(--text-muted)' }
            }
          >
            Les deux
          </button>
        </div>
      </div>

      {stats.total === 0 ? (
        <div className="app-soft rounded-2xl border-dashed p-10 text-center">
          <BarChart3 className="mx-auto mb-2 h-8 w-8 opacity-40" />
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            {loadingRemote && scope !== activeProfileId
              ? 'Chargement des statistiques…'
              : remoteError && scope !== activeProfileId
                ? 'Impossible de charger les statistiques distantes de ce profil.'
                : 'Aucune statistique enregistrée pour cette sélection.'}
          </p>
        </div>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="app-card rounded-2xl p-4">
              <div className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                Taux de réussite réel
              </div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-2xl font-bold">{fmtPct(stats.realSuccessPct)}</span>
                <span
                  className="text-xs font-semibold"
                  style={{
                    color: stats.deltaPct >= 0 ? '#22c55e' : '#ef4444',
                  }}
                >
                  {fmtDelta(stats.deltaPct)}
                </span>
              </div>
              <div className="mt-1 text-xs" style={{ color: 'var(--text-faint)' }}>
                Théorique attendu : {fmtPct(stats.theoreticalSuccessPct)}
              </div>
            </div>

            <div className="app-card rounded-2xl p-4">
              <div className="flex items-center gap-1.5 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                Accouplements réussis
              </div>
              <div className="mt-1 text-2xl font-bold">{stats.successCount}</div>
              <div className="mt-1 text-xs" style={{ color: 'var(--text-faint)' }}>
                sur {stats.total} accouplement{stats.total > 1 ? 's' : ''}
              </div>
            </div>

            <div className="app-card rounded-2xl p-4">
              <div className="flex items-center gap-1.5 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                <XCircle className="h-3.5 w-3.5 text-rose-500" />
                Totalement ratés
              </div>
              <div className="mt-1 text-2xl font-bold">{stats.failCount}</div>
              <div className="mt-1 text-xs" style={{ color: 'var(--text-faint)' }}>
                {fmtPct((stats.failCount / stats.total) * 100)} des essais (&le; gen parents)
              </div>
            </div>

            <div className="app-card rounded-2xl p-4">
              <div className="flex items-center gap-1.5 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
                Échecs critiques (Gen 1)
              </div>
              <div className="mt-1 text-2xl font-bold">{stats.criticalFailCount}</div>
              <div className="mt-1 text-xs" style={{ color: 'var(--text-faint)' }}>
                Gen 1 obtenue depuis Gen 2+
              </div>
            </div>
          </div>

          <div className="app-card overflow-hidden rounded-2xl">
            <div className="border-b px-4 py-3" style={{ borderColor: 'var(--border)' }}>
              <h2 className="text-sm font-semibold">Détail par génération des parents</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr style={{ color: 'var(--text-muted)' }}>
                    <th className="px-4 py-2.5 font-medium">Gen max parents</th>
                    <th className="px-4 py-2.5 font-medium">Essais</th>
                    <th className="px-4 py-2.5 font-medium">Réussites</th>
                    <th className="px-4 py-2.5 font-medium">Ratés</th>
                    <th className="px-4 py-2.5 font-medium">Critiques (Gen 1)</th>
                    <th className="px-4 py-2.5 font-medium">Taux réel</th>
                    <th className="px-4 py-2.5 font-medium">Taux normal</th>
                    <th className="px-4 py-2.5 font-medium">Écart</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.byGen.map((row) => (
                    <tr
                      key={row.maxParentGen}
                      className="border-t"
                      style={{ borderColor: 'var(--border)' }}
                    >
                      <td className="px-4 py-2.5 font-semibold">Gen {row.maxParentGen}</td>
                      <td className="px-4 py-2.5">{row.total}</td>
                      <td className="px-4 py-2.5 text-emerald-500">{row.successCount}</td>
                      <td className="px-4 py-2.5 text-rose-500">{row.failCount}</td>
                      <td className="px-4 py-2.5 text-amber-500">{row.criticalFailCount}</td>
                      <td className="px-4 py-2.5 font-semibold">{fmtPct(row.realSuccessPct)}</td>
                      <td className="px-4 py-2.5" style={{ color: 'var(--text-muted)' }}>
                        {fmtPct(row.theoreticalSuccessPct)}
                      </td>
                      <td
                        className="px-4 py-2.5 font-semibold"
                        style={{ color: row.deltaPct >= 0 ? '#22c55e' : '#ef4444' }}
                      >
                        {fmtDelta(row.deltaPct)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

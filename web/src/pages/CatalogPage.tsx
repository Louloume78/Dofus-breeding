import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import type { MountDefinition, MountInstance, Species } from '../core/types';
import type { ViewMode } from '../core/uiPrefs';
import { normalizeText } from '../core/codes';
import { GenBadge } from '../components/MountBadge';
import { MountAvatar } from '../components/MountAvatar';

function statBadgeStyle(label: string): React.CSSProperties {
  const l = normalizeText(label);
  if (l.includes('vitalite')) return { backgroundColor: 'rgba(244,63,94,0.13)', color: '#fb7185' };
  if (l.includes('pa')) return { backgroundColor: 'rgba(245,158,11,0.16)', color: '#f59e0b' };
  if (l.includes('pm')) return { backgroundColor: 'rgba(16,185,129,0.15)', color: '#10b981' };
  if (l.includes('po') || l.includes('portee'))
    return { backgroundColor: 'rgba(6,182,212,0.15)', color: '#06b6d4' };
  if (l.includes('chance') || l.includes('eau') || l.includes('prospection'))
    return { backgroundColor: 'rgba(56,189,248,0.15)', color: '#38bdf8' };
  if (l.includes('intelligence') || l.includes('feu'))
    return { backgroundColor: 'rgba(249,115,22,0.15)', color: '#f97316' };
  if (l.includes('agilite') || l.includes('air'))
    return { backgroundColor: 'rgba(16,185,129,0.14)', color: '#34d399' };
  if (l.includes('force') || l.includes('terre'))
    return { backgroundColor: 'rgba(180,83,9,0.16)', color: '#d97706' };
  if (l.includes('invocation') || l.includes('puissance') || l.includes('dommage'))
    return { backgroundColor: 'rgba(168,85,247,0.15)', color: '#c084fc' };
  return { backgroundColor: 'var(--surface-2)', color: 'var(--text-muted)' };
}

export function CatalogPage({
  species,
  catalog,
  mounts,
}: {
  species: Species;
  catalog: MountDefinition[];
  mounts: MountInstance[];
  viewMode: ViewMode;
}) {
  const byId = useMemo(() => new Map(catalog.map((d) => [d.id, d])), [catalog]);
  const [search, setSearch] = useState('');
  const [genFilter, setGenFilter] = useState<string>('all');
  const [ownedOnly, setOwnedOnly] = useState<'all' | 'owned' | 'missing'>('all');

  const ownedCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const m of mounts) {
      map.set(m.defId, (map.get(m.defId) ?? 0) + 1);
    }
    return map;
  }, [mounts]);

  const gens = useMemo(
    () => Array.from(new Set(catalog.map((d) => d.gen))).sort((a, b) => a - b),
    [catalog]
  );

  const filtered = useMemo(() => {
    const q = normalizeText(search);
    return catalog.filter((d) => {
      if (genFilter !== 'all' && String(d.gen) !== genFilter) return false;
      const owned = ownedCounts.get(d.id) ?? 0;
      if (ownedOnly === 'owned' && owned === 0) return false;
      if (ownedOnly === 'missing' && owned > 0) return false;
      if (q && !normalizeText(`${d.name} ${d.genCode}${d.num}`).includes(q)) return false;
      return true;
    });
  }, [catalog, search, genFilter, ownedOnly, ownedCounts]);

  const ownedUniqueCount = useMemo(
    () => catalog.filter((d) => (ownedCounts.get(d.id) ?? 0) > 0).length,
    [catalog, ownedCounts]
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Catalogue &amp; Recettes</h1>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            {catalog.length} variétés référencées · <strong>{ownedUniqueCount}</strong> déjà présentes dans ton stock.
          </p>
        </div>
      </div>

      {/* Filters (chips, zero <select>) */}
      <div className="app-card space-y-2.5 rounded-xl p-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] flex-1">
            <Search
              className="pointer-events-none absolute top-2.5 left-3 h-4 w-4"
              style={{ color: 'var(--text-faint)' }}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher une variété ou un code…"
              className="app-input w-full rounded-lg py-2 pr-3 pl-9 text-xs"
            />
          </div>
          <div className="flex items-center gap-1">
            {(
              [
                ['all', 'Toutes'],
                ['owned', 'En stock'],
                ['missing', 'Manquantes'],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setOwnedOnly(k)}
                className={`app-chip cursor-pointer rounded-full px-2.5 py-1 text-xs ${
                  ownedOnly === k ? 'app-chip-active' : ''
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        <div
          className="flex flex-wrap items-center gap-1 border-t pt-2"
          style={{ borderColor: 'var(--border)' }}
        >
          <span className="mr-1 text-[11px]" style={{ color: 'var(--text-faint)' }}>
            Générations :
          </span>
          <button
            type="button"
            onClick={() => setGenFilter('all')}
            className={`app-chip cursor-pointer rounded-md px-2 py-0.5 text-[11px] ${
              genFilter === 'all' ? 'app-chip-active' : ''
            }`}
          >
            Toutes
          </button>
          {gens.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGenFilter(String(g))}
              className={`app-chip cursor-pointer rounded-md px-2 py-0.5 text-[11px] ${
                genFilter === String(g) ? 'app-chip-active' : ''
              }`}
            >
              G{g}
            </button>
          ))}
        </div>
      </div>

      {catalog.length === 0 ? (
        <div
          className="app-soft rounded-2xl border-dashed p-10 text-center text-sm"
          style={{ color: 'var(--text-faint)' }}
        >
          Référentiel pas encore importé pour cette espèce.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((d) => {
            const p1 = d.parents ? byId.get(d.parents[0]) : undefined;
            const p2 = d.parents ? byId.get(d.parents[1]) : undefined;
            const owned = ownedCounts.get(d.id) ?? 0;

            return (
              <div key={d.id} className="app-mount-card space-y-3 rounded-2xl p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-3">
                    <MountAvatar species={species} name={d.name} size="lg" />
                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold">{d.name}</div>
                      <div className="mt-0.5 flex items-center gap-1.5">
                        <GenBadge gen={d.gen} />
                        <code className="text-[11px]" style={{ color: 'var(--text-faint)' }}>
                          {d.genCode}
                          {d.num}x
                        </code>
                      </div>
                    </div>
                  </div>
                  {owned > 0 ? (
                    <span
                      className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold"
                      style={{
                        backgroundColor: 'var(--state-feconde-bg)',
                        color: 'var(--state-feconde-fg)',
                      }}
                    >
                      En stock ×{owned}
                    </span>
                  ) : (
                    <span
                      className="app-soft shrink-0 rounded-full px-2 py-0.5 text-[10px]"
                      style={{ color: 'var(--text-faint)' }}
                    >
                      Manquante
                    </span>
                  )}
                </div>

                {/* Illustrated Recipe */}
                {p1 && p2 ? (
                  <div className="app-soft space-y-1 rounded-xl px-3 py-2 text-xs">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <MountAvatar species={species} name={p1.name} size="xs" />
                      <span className="font-semibold">{p1.name}</span>
                      <span className="opacity-45">+</span>
                      <MountAvatar species={species} name={p2.name} size="xs" />
                      <span className="font-semibold">{p2.name}</span>
                    </div>
                    {d.altParents && d.altParents.length > 0 && (
                      <div className="text-[10px]" style={{ color: 'var(--text-faint)' }}>
                        + {d.altParents.length} autre(s) recette(s) valide(s)
                      </div>
                    )}
                  </div>
                ) : (
                  <div
                    className="app-soft rounded-xl px-3 py-2 text-xs italic"
                    style={{ color: 'var(--text-faint)' }}
                  >
                    {d.gen === 1 ? 'Espèce de départ (capture sauvage)' : 'Recette non renseignée'}
                  </div>
                )}

                {d.stats.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {d.stats.map((st, i) => (
                      <span
                        key={i}
                        className="rounded-md px-2 py-0.5 text-[11px] font-semibold"
                        style={statBadgeStyle(st.label)}
                      >
                        {st.value} {st.label}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

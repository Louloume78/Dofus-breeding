import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import type { MountDefinition } from '../core/types';
import { normalizeText } from '../core/codes';
import { GenBadge } from '../components/MountBadge';

export function CatalogPage({ catalog }: { catalog: MountDefinition[] }) {
  const byId = useMemo(() => new Map(catalog.map((d) => [d.id, d])), [catalog]);
  const [search, setSearch] = useState('');
  const [genFilter, setGenFilter] = useState<string>('all');

  const gens = useMemo(
    () => Array.from(new Set(catalog.map((d) => d.gen))).sort((a, b) => a - b),
    [catalog]
  );

  const filtered = useMemo(() => {
    const q = normalizeText(search);
    return catalog.filter((d) => {
      if (genFilter !== 'all' && String(d.gen) !== genFilter) return false;
      if (q && !normalizeText(`${d.name} ${d.genCode}${d.num}`).includes(q)) return false;
      return true;
    });
  }, [catalog, search, genFilter]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">Catalogue &amp; Recettes</h1>
        <p className="text-sm text-slate-400">
          {catalog.length} variétés référencées avec leurs bonus et recettes de croisement.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher une variété ou un code..."
            className="w-full rounded-lg border border-slate-800 bg-slate-900 pl-9 pr-3 py-2 text-sm text-white placeholder-slate-500 focus:border-amber-500 focus:outline-none"
          />
        </div>
        <select
          value={genFilter}
          onChange={(e) => setGenFilter(e.target.value)}
          className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-sm text-white"
        >
          <option value="all">Toutes générations</option>
          {gens.map((g) => (
            <option key={g} value={String(g)}>
              Génération {g}
            </option>
          ))}
        </select>
      </div>

      {catalog.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-700 bg-slate-900/40 p-10 text-center text-sm text-slate-400">
          Référentiel pas encore importé pour cette espèce.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((d) => {
            const p1 = d.parents ? byId.get(d.parents[0]) : undefined;
            const p2 = d.parents ? byId.get(d.parents[1]) : undefined;
            return (
              <div
                key={d.id}
                className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <GenBadge gen={d.gen} />
                    <span className="font-semibold text-white">{d.name}</span>
                  </div>
                  <code className="text-xs text-amber-300/80">
                    {d.genCode}
                    {d.num}x
                  </code>
                </div>
                {p1 && p2 ? (
                  <div className="space-y-0.5 text-xs text-slate-400">
                    <div>
                      Recette : <span className="text-slate-200">{p1.name}</span> +{' '}
                      <span className="text-slate-200">{p2.name}</span>
                    </div>
                    {d.altParents && d.altParents.length > 0 && (
                      <div className="text-[11px] text-slate-500">
                        + {d.altParents.length} autre(s) recette(s) valide(s)
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-xs italic text-slate-500">
                    {d.gen === 1 ? 'Espèce de départ (capture sauvage)' : 'Recette non renseignée'}
                  </div>
                )}
                {d.stats.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {d.stats.map((st, i) => (
                      <span
                        key={i}
                        className="rounded bg-slate-800 px-2 py-0.5 text-[11px] text-slate-300"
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

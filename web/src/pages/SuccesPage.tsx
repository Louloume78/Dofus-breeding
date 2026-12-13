import { useMemo, useState } from 'react';
import { Award, Check, Lock, Search } from 'lucide-react';
import type { MountDefinition, Species } from '../core/types';
import { normalizeText } from '../core/codes';
import { GenBadge } from '../components/MountBadge';
import { MountAvatar } from '../components/MountAvatar';

interface Props {
  species: Species;
  catalog: MountDefinition[];
  unlockedDefIds: string[];
  onToggleUnlocked: (defId: string) => void;
  onSetUnlockedBatch: (defIds: string[], unlocked: boolean) => void;
}

export function SuccesPage({
  species,
  catalog,
  unlockedDefIds,
  onToggleUnlocked,
  onSetUnlockedBatch,
}: Props) {
  const [search, setSearch] = useState('');
  const [genFilter, setGenFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'unlocked' | 'locked'>('all');

  const unlockedSet = useMemo(() => new Set(unlockedDefIds), [unlockedDefIds]);

  const gens = useMemo(
    () => Array.from(new Set(catalog.map((d) => d.gen))).sort((a, b) => a - b),
    [catalog]
  );

  const unlockedCount = useMemo(
    () => catalog.filter((d) => unlockedSet.has(d.id)).length,
    [catalog, unlockedSet]
  );

  const filtered = useMemo(() => {
    const q = normalizeText(search);
    return catalog.filter((d) => {
      if (genFilter !== 'all' && String(d.gen) !== genFilter) return false;
      const isUnlocked = unlockedSet.has(d.id);
      if (statusFilter === 'unlocked' && !isUnlocked) return false;
      if (statusFilter === 'locked' && isUnlocked) return false;
      if (q) {
        const hay = normalizeText(`${d.name} ${d.genCode}${d.num}`);
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [catalog, genFilter, statusFilter, search, unlockedSet]);

  const filteredIds = useMemo(() => filtered.map((d) => d.id), [filtered]);
  const allFilteredUnlocked =
    filtered.length > 0 && filtered.every((d) => unlockedSet.has(d.id));

  return (
    <div className="space-y-4">
      <div className="app-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div className="flex items-center gap-3">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-xl"
            style={{ backgroundColor: 'var(--sp-soft)', color: 'var(--sp-text)' }}
          >
            <Award className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold">Succès d'élevage</h2>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Note les variétés déjà débloquées en jeu : seules celles-ci peuvent être achetées au marché.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span
            className="rounded-lg px-3 py-1.5 font-mono text-sm font-bold"
            style={{ backgroundColor: 'var(--sp-soft)', color: 'var(--sp-text)' }}
          >
            {unlockedCount} / {catalog.length}
          </span>
        </div>
      </div>

      {/* Filters */}
      <div className="app-card space-y-2.5 rounded-2xl p-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2"
              style={{ color: 'var(--text-faint)' }}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher variété ou GNN…"
              className="w-full rounded-lg border py-1.5 pr-3 pl-8 text-xs"
              style={{
                backgroundColor: 'var(--surface-2)',
                borderColor: 'var(--border)',
                color: 'var(--text)',
              }}
            />
          </div>

          <div className="flex items-center gap-1">
            {(
              [
                ['all', 'Toutes'],
                ['unlocked', 'Débloquées'],
                ['locked', 'Non débloquées'],
              ] as const
            ).map(([val, lbl]) => (
              <button
                key={val}
                type="button"
                onClick={() => setStatusFilter(val)}
                className={`app-chip cursor-pointer rounded-md px-2.5 py-1 text-xs ${
                  statusFilter === val ? 'app-chip-active' : ''
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          {filtered.length > 0 && (
            <button
              type="button"
              onClick={() => onSetUnlockedBatch(filteredIds, !allFilteredUnlocked)}
              className="app-chip cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium"
            >
              {allFilteredUnlocked ? 'Tout verrouiller (filtre)' : 'Tout débloquer (filtre)'}
            </button>
          )}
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

      {/* Grid */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((d) => {
          const isUnlocked = unlockedSet.has(d.id);
          return (
            <button
              key={d.id}
              type="button"
              onClick={() => onToggleUnlocked(d.id)}
              className={`app-mount-card flex cursor-pointer items-center justify-between gap-3 rounded-xl p-3 text-left transition ${
                isUnlocked ? 'ring-1 ring-emerald-500/40 bg-emerald-500/5' : 'opacity-75 hover:opacity-100'
              }`}
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <MountAvatar species={species} name={d.name} size="md" />
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold">{d.name}</div>
                  <div className="mt-0.5 flex items-center gap-1.5">
                    <GenBadge gen={d.gen} />
                    <span className="font-mono text-xs" style={{ color: 'var(--text-faint)' }}>
                      {d.genCode}
                      {d.num}
                    </span>
                  </div>
                </div>
              </div>
              <span
                className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold ${
                  isUnlocked
                    ? 'bg-emerald-500/15 text-emerald-400'
                    : 'bg-slate-500/15 text-slate-400'
                }`}
              >
                {isUnlocked ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Débloquée
                  </>
                ) : (
                  <>
                    <Lock className="h-3.5 w-3.5" />
                    Bloquée
                  </>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

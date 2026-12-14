import { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import type { MountDefinition, MountInstance, Species } from '../core/types';
import { normalizeText } from '../core/codes';
import { resolveInstanceGps } from '../core/genetics';
import { MountAvatar } from './MountAvatar';
import { GenBadge, GpLabel, SexBadge, StatePill } from './MountBadge';

export function CatalogPickerModal({
  open,
  title,
  subtitle = 'Grille visuelle recherchable',
  species,
  catalog,
  selectedDefId,
  allowEmpty = false,
  emptyLabel = '— Aucun / Recette auto —',
  onSelect,
  onClose,
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  species: Species;
  catalog: MountDefinition[];
  selectedDefId?: string;
  allowEmpty?: boolean;
  emptyLabel?: string;
  onSelect: (defId: string) => void;
  onClose: () => void;
}) {
  const [search, setSearch] = useState('');
  const [genFilter, setGenFilter] = useState<string>('all');

  function handleClose() {
    setSearch('');
    setGenFilter('all');
    onClose();
  }

  const gens = useMemo(
    () => Array.from(new Set(catalog.map((d) => d.gen))).sort((a, b) => a - b),
    [catalog]
  );

  const filtered = useMemo(() => {
    const q = normalizeText(search);
    return catalog.filter((d) => {
      if (genFilter !== 'all' && String(d.gen) !== genFilter) return false;
      if (q && !normalizeText(`${d.name} g${d.gen} ${d.genCode}${d.num}`).includes(q)) return false;
      return true;
    });
  }, [catalog, search, genFilter]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'var(--modal-backdrop)', backdropFilter: 'blur(4px)' }}
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="app-card flex max-h-[84vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl">
        <div
          className="flex items-center justify-between gap-3 border-b p-4"
          style={{ borderColor: 'var(--border)' }}
        >
          <div>
            <h3 className="text-sm font-bold">{title}</h3>
            <p className="text-xs" style={{ color: 'var(--text-faint)' }}>
              {subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="app-chip inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-xs"
          >
            <X className="h-3.5 w-3.5" />
            Fermer
          </button>
        </div>

        <div
          className="space-y-2.5 border-b p-3"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-2)' }}
        >
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-2.5 left-3 h-4 w-4"
              style={{ color: 'var(--text-faint)' }}
            />
            <input
              type="text"
              autoFocus
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filtrer par nom, couleur, génération (ex: G4, Indigo)…"
              className="app-input w-full rounded-lg py-2 pr-3 pl-9 text-xs"
            />
          </div>
          <div className="flex flex-wrap items-center gap-1">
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

        <div className="grid grid-cols-1 gap-2 overflow-y-auto p-4 sm:grid-cols-2">
          {allowEmpty && (
            <button
              type="button"
              onClick={() => {
                onSelect('');
                handleClose();
              }}
              className={`app-mount-card col-span-full cursor-pointer rounded-xl p-3 text-left text-xs font-medium ${
                selectedDefId === '' ? 'app-mount-card-selected' : ''
              }`}
              style={{ color: 'var(--text-muted)' }}
            >
              {emptyLabel}
            </button>
          )}
          {filtered.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => {
                onSelect(d.id);
                handleClose();
              }}
              className={`app-mount-card flex cursor-pointer items-center gap-3 rounded-xl p-2.5 text-left ${
                selectedDefId === d.id ? 'app-mount-card-selected' : ''
              }`}
            >
              <MountAvatar species={species} name={d.name} size="md" />
              <div className="min-w-0 flex-1">
                <div className="truncate text-xs font-bold">{d.name}</div>
                <div className="mt-0.5 flex items-center gap-1.5">
                  <GenBadge gen={d.gen} />
                  <span className="font-mono text-[10px]" style={{ color: 'var(--text-faint)' }}>
                    {d.genCode}
                    {d.num}x
                  </span>
                </div>
              </div>
            </button>
          ))}
          {filtered.length === 0 && (
            <div
              className="col-span-full py-8 text-center text-xs"
              style={{ color: 'var(--text-faint)' }}
            >
              Aucune variété ne correspond à « {search} ».
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function StockPickerModal({
  open,
  title,
  subtitle = 'Choisir dans ton stock',
  species,
  mounts,
  byDefId,
  selectedId,
  onSelect,
  onClose,
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  species: Species;
  mounts: MountInstance[];
  byDefId: Map<string, MountDefinition>;
  selectedId?: string;
  onSelect: (mountId: string) => void;
  onClose: () => void;
}) {
  const [search, setSearch] = useState('');

  function handleClose() {
    setSearch('');
    onClose();
  }

  const byInstId = useMemo(() => new Map(mounts.map((m) => [m.id, m])), [mounts]);

  const filtered = useMemo(() => {
    const q = normalizeText(search);
    return mounts.filter((m) => {
      if (!q) return true;
      const def = byDefId.get(m.defId);
      return normalizeText(`${m.code} ${def?.name ?? ''} g${def?.gen ?? ''} ${m.note ?? ''}`).includes(q);
    });
  }, [mounts, byDefId, search]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'var(--modal-backdrop)', backdropFilter: 'blur(4px)' }}
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="app-card flex max-h-[84vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl">
        <div
          className="flex items-center justify-between gap-3 border-b p-4"
          style={{ borderColor: 'var(--border)' }}
        >
          <div>
            <h3 className="text-sm font-bold">{title}</h3>
            <p className="text-xs" style={{ color: 'var(--text-faint)' }}>
              {subtitle} ({mounts.length} éligible{mounts.length > 1 ? 's' : ''})
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="app-chip inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-xs"
          >
            <X className="h-3.5 w-3.5" />
            Fermer
          </button>
        </div>

        <div
          className="border-b p-3"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-2)' }}
        >
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-2.5 left-3 h-4 w-4"
              style={{ color: 'var(--text-faint)' }}
            />
            <input
              type="text"
              autoFocus
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher par code, variété, note…"
              className="app-input w-full rounded-lg py-2 pr-3 pl-9 text-xs"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2 overflow-y-auto p-4 sm:grid-cols-2">
          {filtered.map((m) => {
            const def = byDefId.get(m.defId);
            const gps = resolveInstanceGps(m, byInstId, byDefId);
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  onSelect(m.id);
                  handleClose();
                }}
                className={`app-mount-card flex cursor-pointer items-center gap-3 rounded-xl p-2.5 text-left ${
                  selectedId === m.id ? 'app-mount-card-selected' : ''
                }`}
              >
                <MountAvatar species={species} name={def?.name ?? m.defId} size="md" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-bold">{def?.name ?? m.defId}</div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                    {def && <GenBadge gen={def.gen} />}
                    <span className="font-mono text-[11px]" style={{ color: 'var(--text-faint)' }}>
                      {m.code}
                    </span>
                    <SexBadge sex={m.sex} compact />
                  </div>
                  <GpLabel gp1={gps.gp1} gp2={gps.gp2} isFallback={gps.isFallback} className="mt-0.5" />
                </div>
                <StatePill state={m.state} />
              </button>
            );
          })}
          {filtered.length === 0 && (
            <div
              className="col-span-full py-8 text-center text-xs"
              style={{ color: 'var(--text-faint)' }}
            >
              Aucune monture disponible.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

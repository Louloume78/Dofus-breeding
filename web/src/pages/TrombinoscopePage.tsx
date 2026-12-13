import { useMemo, useRef, useState } from 'react';
import {
  Download,
  Plus,
  RotateCcw,
  Search,
  Send,
  Trash2,
  Upload,
} from 'lucide-react';
import type { Enclos, FertilityState, MountDefinition, MountInstance, Sex, Species } from '../core/types';
import { decodeCode, nextState, normalizeText, stateLabel } from '../core/codes';
import { GenBadge, SexBadge, StatePill } from '../components/MountBadge';

interface Props {
  species: Species;
  catalog: MountDefinition[];
  mounts: MountInstance[];
  enclos: Enclos[];
  unlockedEnclos: number;
  onAddMountsBatch: (payloads: Array<Omit<MountInstance, 'id' | 'createdAt'>>) => void;
  onUpdateState: (id: string, next: FertilityState) => void;
  onDeleteMount: (id: string) => void;
  onAssignToEnclos: (enclosId: number, mountIds: string[]) => void;
  onImportSeed: () => void;
  onExportJson: () => string;
  onImportJson: (raw: string) => { ok: boolean; error?: string };
}

export function TrombinoscopePage({
  species,
  catalog,
  mounts,
  enclos,
  unlockedEnclos,
  onAddMountsBatch,
  onUpdateState,
  onDeleteMount,
  onAssignToEnclos,
  onImportSeed,
  onExportJson,
  onImportJson,
}: Props) {
  const byDefId = useMemo(() => new Map(catalog.map((d) => [d.id, d])), [catalog]);

  // Filters
  const [search, setSearch] = useState('');
  const [genFilter, setGenFilter] = useState<string>('all');
  const [sexFilter, setSexFilter] = useState<'all' | Sex>('all');
  const [stateFilter, setStateFilter] = useState<'all' | FertilityState>('all');

  // Batch selection for Enclos
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [targetEnclosId, setTargetEnclosId] = useState<number>(1);

  // Quick-add form (single + qty OR multi-line batch)
  const [addMode, setAddMode] = useState<'single' | 'paste'>('single');
  const [codeInput, setCodeInput] = useState('');
  const [qty, setQty] = useState(1);
  const [pasteInput, setPasteInput] = useState('');
  const [addState, setAddState] = useState<FertilityState>('fertile');
  const [isWild, setIsWild] = useState(true);
  const [p1DefId, setP1DefId] = useState('');
  const [p2DefId, setP2DefId] = useState('');
  const [note, setNote] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const decoded = useMemo(() => decodeCode(codeInput, catalog), [codeInput, catalog]);

  const stats = useMemo(() => {
    const males = mounts.filter((m) => m.sex === 'M').length;
    const females = mounts.filter((m) => m.sex === 'F').length;
    const fertile = mounts.filter((m) => m.state === 'fertile').length;
    const feconde = mounts.filter((m) => m.state === 'feconde').length;
    const sterile = mounts.filter((m) => m.state === 'sterile').length;
    return { total: mounts.length, males, females, fertile, feconde, sterile };
  }, [mounts]);

  const filtered = useMemo(() => {
    const q = normalizeText(search);
    return mounts.filter((m) => {
      const def = byDefId.get(m.defId);
      if (genFilter !== 'all' && String(def?.gen ?? '') !== genFilter) return false;
      if (sexFilter !== 'all' && m.sex !== sexFilter) return false;
      if (stateFilter !== 'all' && m.state !== stateFilter) return false;
      if (q) {
        const hay = normalizeText(`${m.code} ${def?.name ?? ''} ${m.note ?? ''}`);
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [mounts, byDefId, search, genFilter, sexFilter, stateFilter]);

  const gens = useMemo(
    () => Array.from(new Set(catalog.map((d) => d.gen))).sort((a, b) => a - b),
    [catalog]
  );

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (addMode === 'single') {
      if (!decoded.valid || !decoded.def || !decoded.sex || !decoded.code) {
        setFeedback({ type: 'err', msg: decoded.error ?? 'Code invalide.' });
        return;
      }
      const count = Math.max(1, Math.min(50, qty || 1));
      const payloads: Array<Omit<MountInstance, 'id' | 'createdAt'>> = Array.from(
        { length: count },
        () => ({
          species,
          defId: decoded.def!.id,
          code: decoded.code!,
          sex: decoded.sex!,
          state: addState,
          isWild,
          p1DefId: !isWild && p1DefId ? p1DefId : undefined,
          p2DefId: !isWild && p2DefId ? p2DefId : undefined,
          note: note.trim() || undefined,
        })
      );
      onAddMountsBatch(payloads);
      setCodeInput('');
      setQty(1);
      setNote('');
      setFeedback({
        type: 'ok',
        msg: `${count}× ${decoded.code} (${decoded.def.name} · G${decoded.def.gen} · ${decoded.sex === 'M' ? 'Mâle' : 'Femelle'}) ajoutée(s).`,
      });
      return;
    }

    // Paste batch mode (comma/space/newline separated GNNS codes)
    const tokens = pasteInput
      .split(/[\s,;]+/)
      .map((t) => t.trim())
      .filter(Boolean);
    if (tokens.length === 0) {
      setFeedback({ type: 'err', msg: 'Colle au moins un code à 4 chiffres (ex: 0011 0012).' });
      return;
    }
    const valid: Array<Omit<MountInstance, 'id' | 'createdAt'>> = [];
    const invalid: string[] = [];
    for (const tok of tokens) {
      const dec = decodeCode(tok, catalog);
      if (dec.valid && dec.def && dec.sex && dec.code) {
        valid.push({
          species,
          defId: dec.def.id,
          code: dec.code,
          sex: dec.sex,
          state: addState,
          isWild,
          p1DefId: !isWild && p1DefId ? p1DefId : undefined,
          p2DefId: !isWild && p2DefId ? p2DefId : undefined,
          note: note.trim() || undefined,
        });
      } else {
        invalid.push(tok);
      }
    }
    if (valid.length > 0) onAddMountsBatch(valid);
    setPasteInput('');
    setFeedback({
      type: invalid.length > 0 && valid.length === 0 ? 'err' : 'ok',
      msg: `${valid.length} monture(s) ajoutée(s)${invalid.length > 0 ? ` · ${invalid.length} ignorée(s) (${invalid.slice(0, 4).join(', ')})` : ''}.`,
    });
  }

  function toggleRow(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  function toggleAllVisible() {
    const visibleIds = filtered.map((m) => m.id);
    const allSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  }

  function handleSendToEnclos() {
    if (selectedIds.length === 0) return;
    onAssignToEnclos(targetEnclosId, selectedIds);
    setFeedback({
      type: 'ok',
      msg: `${selectedIds.length} monture(s) envoyée(s) vers Enclos ${targetEnclosId} (max 10 places).`,
    });
    setSelectedIds([]);
  }

  function handleExport() {
    const blob = new Blob([onExportJson()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dofus-elevage-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleFileImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = onImportJson(String(reader.result ?? ''));
      setFeedback(
        res.ok
          ? { type: 'ok', msg: 'Sauvegarde JSON importée.' }
          : { type: 'err', msg: res.error ?? 'Erreur import JSON.' }
      );
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  const allVisibleSelected =
    filtered.length > 0 && filtered.every((m) => selectedIds.includes(m.id));

  return (
    <div className="space-y-6">
      {/* Header + Backup Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Trombinoscope</h1>
          <p className="text-sm text-slate-400">
            Stock · saisie rapide / batch <code className="text-amber-300">GNNS</code> · envoi groupé vers les Enclos
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {species === 'dragodinde' && (
            <button
              type="button"
              onClick={() => {
                onImportSeed();
                setFeedback({
                  type: 'ok',
                  msg: 'Les 85 Dragodindes de Trombinoscope - Louis ont été chargées.',
                });
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-200 transition hover:bg-amber-500/20"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Importer 85 DD (Excel)
            </button>
          )}
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
          >
            <Download className="h-3.5 w-3.5" />
            Export JSON
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
          >
            <Upload className="h-3.5 w-3.5" />
            Import JSON
          </button>
          <input ref={fileRef} type="file" accept=".json" className="hidden" onChange={handleFileImport} />
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: 'Total', value: stats.total, cls: 'text-white' },
          { label: 'Mâles', value: stats.males, cls: 'text-indigo-300' },
          { label: 'Femelles', value: stats.females, cls: 'text-pink-300' },
          { label: 'Fertiles', value: stats.fertile, cls: 'text-sky-300' },
          { label: 'Fécondes', value: stats.feconde, cls: 'text-emerald-300' },
          { label: 'Stériles', value: stats.sterile, cls: 'text-rose-300' },
        ].map((k) => (
          <div key={k.label} className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
            <div className="text-xs text-slate-400">{k.label}</div>
            <div className={`mt-1 text-2xl font-bold ${k.cls}`}>{k.value}</div>
          </div>
        ))}
      </div>

      {/* Quick Add Form (with batch support) */}
      <form
        onSubmit={handleAdd}
        className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <h2 className="text-sm font-semibold text-slate-200">Ajouter des montures</h2>
            <div className="inline-flex rounded-lg border border-slate-700 bg-slate-950 p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setAddMode('single')}
                className={`rounded px-2 py-0.5 font-medium transition ${
                  addMode === 'single' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
                }`}
              >
                Unité / Qté
              </button>
              <button
                type="button"
                onClick={() => setAddMode('paste')}
                className={`rounded px-2 py-0.5 font-medium transition ${
                  addMode === 'paste' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
                }`}
              >
                Coller plusieurs
              </button>
            </div>
          </div>
          {addMode === 'single' && codeInput && decoded.valid && decoded.def && decoded.sex && (
            <div className="flex items-center gap-2 text-xs">
              <GenBadge gen={decoded.def.gen} />
              <span className="font-medium text-emerald-300">{decoded.def.name}</span>
              <SexBadge sex={decoded.sex} />
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          {addMode === 'single' ? (
            <>
              <div className="md:col-span-2">
                <label className="mb-1 block text-xs text-slate-400">Code GNNS</label>
                <input
                  type="text"
                  maxLength={4}
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value)}
                  placeholder="ex: 0011"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-sm text-white placeholder-slate-500 focus:border-amber-500 focus:outline-none"
                />
              </div>
              <div className="md:col-span-1">
                <label className="mb-1 block text-xs text-slate-400">Qté</label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={qty}
                  onChange={(e) => setQty(Math.max(1, Number(e.target.value)))}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-2 font-mono text-sm text-white focus:border-amber-500 focus:outline-none"
                />
              </div>
            </>
          ) : (
            <div className="md:col-span-3">
              <label className="mb-1 block text-xs text-slate-400">Codes séparés</label>
              <input
                type="text"
                value={pasteInput}
                onChange={(e) => setPasteInput(e.target.value)}
                placeholder="ex: 0011 0012, 0021"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-sm text-white placeholder-slate-500 focus:border-amber-500 focus:outline-none"
              />
            </div>
          )}

          <div className="md:col-span-2">
            <label className="mb-1 block text-xs text-slate-400">État</label>
            <select
              value={addState}
              onChange={(e) => setAddState(e.target.value as FertilityState)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-sm text-white"
            >
              <option value="fertile">Fertile</option>
              <option value="feconde">Féconde</option>
              <option value="sterile">Stérile</option>
            </select>
          </div>

          <div className="md:col-span-2 flex items-end pb-2">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-300">
              <input
                type="checkbox"
                checked={isWild}
                onChange={(e) => setIsWild(e.target.checked)}
                className="h-4 w-4 rounded border-slate-600 accent-amber-500"
              />
              Sauvage (recette)
            </label>
          </div>

          {!isWild && (
            <>
              <div className="md:col-span-2">
                <label className="mb-1 block text-xs text-slate-400">Parent 1</label>
                <select
                  value={p1DefId}
                  onChange={(e) => setP1DefId(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-2 text-xs text-white"
                >
                  <option value="">-- Recette --</option>
                  {catalog.map((d) => (
                    <option key={d.id} value={d.id}>
                      G{d.gen} · {d.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-2">
                <label className="mb-1 block text-xs text-slate-400">Parent 2</label>
                <select
                  value={p2DefId}
                  onChange={(e) => setP2DefId(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-2 text-xs text-white"
                >
                  <option value="">-- Recette --</option>
                  {catalog.map((d) => (
                    <option key={d.id} value={d.id}>
                      G{d.gen} · {d.name}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}

          <div className={isWild ? 'md:col-span-3' : 'md:col-span-1'}>
            <label className="mb-1 block text-xs text-slate-400">Note</label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="optionnel"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500"
            />
          </div>

          <div className="md:col-span-2 flex items-end">
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-amber-500 px-3 py-2 text-sm font-semibold text-slate-950 transition hover:bg-amber-400"
            >
              <Plus className="h-4 w-4" />
              Ajouter
            </button>
          </div>
        </div>

        {feedback && (
          <div className={`text-xs ${feedback.type === 'ok' ? 'text-emerald-300' : 'text-rose-300'}`}>
            {feedback.msg}
          </div>
        )}
      </form>

      {/* Batch Enclos Action Bar */}
      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/40 bg-amber-950/25 px-4 py-3 text-xs">
          <span className="font-medium text-amber-200">
            {selectedIds.length} monture(s) sélectionnée(s)
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={targetEnclosId}
              onChange={(e) => setTargetEnclosId(Number(e.target.value))}
              className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-white"
            >
              {enclos
                .filter((e) => e.id <= unlockedEnclos)
                .map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.label} ({e.mountIds.length}/10)
                  </option>
                ))}
            </select>
            <button
              type="button"
              onClick={handleSendToEnclos}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1 font-semibold text-slate-950 hover:bg-amber-400"
            >
              <Send className="h-3.5 w-3.5" />
              Envoyer en enclos
            </button>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="text-slate-400 hover:text-white"
            >
              Annuler
            </button>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher code, couleur, note..."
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
        <select
          value={sexFilter}
          onChange={(e) => setSexFilter(e.target.value as 'all' | Sex)}
          className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-sm text-white"
        >
          <option value="all">M &amp; F</option>
          <option value="M">Mâles</option>
          <option value="F">Femelles</option>
        </select>
        <select
          value={stateFilter}
          onChange={(e) => setStateFilter(e.target.value as 'all' | FertilityState)}
          className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-sm text-white"
        >
          <option value="all">Tous états</option>
          <option value="fertile">Fertile</option>
          <option value="feconde">Féconde</option>
          <option value="sterile">Stérile</option>
        </select>
        <span className="ml-auto text-xs text-slate-400">
          {filtered.length} / {mounts.length} affichées
        </span>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900/60">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-800 bg-slate-900 text-xs uppercase tracking-wide text-slate-400">
              <tr>
                <th className="px-3 py-3 w-10">
                  <input
                    type="checkbox"
                    checked={allVisibleSelected}
                    onChange={toggleAllVisible}
                    className="h-4 w-4 rounded border-slate-600 accent-amber-500"
                    title="Tout sélectionner"
                  />
                </th>
                <th className="px-3 py-3">Code</th>
                <th className="px-3 py-3">Gén</th>
                <th className="px-3 py-3">Variété</th>
                <th className="px-3 py-3">Sexe</th>
                <th className="px-3 py-3">État (clic)</th>
                <th className="px-3 py-3">Parents (futurs GP)</th>
                <th className="px-3 py-3">Note</th>
                <th className="px-3 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-sm text-slate-500">
                    Aucune monture ne correspond aux filtres.
                  </td>
                </tr>
              ) : (
                filtered.map((m) => {
                  const def = byDefId.get(m.defId);
                  const p1 = m.p1DefId ? byDefId.get(m.p1DefId) : undefined;
                  const p2 = m.p2DefId ? byDefId.get(m.p2DefId) : undefined;
                  const checked = selectedIds.includes(m.id);
                  return (
                    <tr
                      key={m.id}
                      className={`hover:bg-slate-800/40 ${checked ? 'bg-amber-500/5' : ''}`}
                    >
                      <td className="px-3 py-2.5">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleRow(m.id)}
                          className="h-4 w-4 rounded border-slate-600 accent-amber-500"
                        />
                      </td>
                      <td className="px-3 py-2.5 font-mono text-xs text-amber-300">{m.code}</td>
                      <td className="px-3 py-2.5">{def && <GenBadge gen={def.gen} />}</td>
                      <td className="px-3 py-2.5 font-medium text-slate-100">
                        {def?.name ?? m.defId}
                      </td>
                      <td className="px-3 py-2.5">
                        <SexBadge sex={m.sex} />
                      </td>
                      <td className="px-3 py-2.5">
                        <StatePill
                          state={m.state}
                          title={`Passer à ${stateLabel(nextState(m.state))}`}
                          onClick={() => onUpdateState(m.id, nextState(m.state))}
                        />
                      </td>
                      <td className="px-3 py-2.5 text-xs text-slate-400">
                        {p1 || p2 ? (
                          <span>
                            {p1?.name ?? '?'} × {p2?.name ?? '?'}
                          </span>
                        ) : (
                          <span className="italic text-slate-500">Sauvage (recette)</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-xs text-slate-400">{m.note ?? ''}</td>
                      <td className="px-3 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => onDeleteMount(m.id)}
                          title="Supprimer"
                          className="rounded p-1 text-slate-500 transition hover:bg-rose-500/15 hover:text-rose-300"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

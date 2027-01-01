import { useMemo, useRef, useState } from 'react';
import {
  ArrowUpDown,
  CheckSquare,
  Coins,
  Download,
  EyeOff,
  Hash,
  LayoutGrid,
  List,
  Lock,
  Pencil,
  Plus,
  Search,
  Send,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { Enclos, FertilityState, MountDefinition, MountInstance, SalePipelineItem, Sex, Species } from '../core/types';
import { loadTrombiLayout, saveTrombiLayout, type TrombiLayout, type ViewMode } from '../core/uiPrefs';
import { buildCode, decodeCode, formatMountTag, getNextTagNumbers, nextState, normalizeText, stateLabel } from '../core/codes';
import { GenBadge, MountTagBadge, SexBadge, StatePill } from '../components/MountBadge';
import { MountAvatar } from '../components/MountAvatar';
import { CatalogPickerModal } from '../components/MountPickerModal';
import { NextTagNumbersBanner } from '../components/NextTagNumbersBanner';
import { Switch } from '../components/ui/Switch';

interface Props {
  species: Species;
  catalog: MountDefinition[];
  mounts: MountInstance[];
  enclos: Enclos[];
  unlockedEnclos: number;
  salePipeline?: SalePipelineItem[];
  viewMode: ViewMode;
  onAddMountsBatch: (payloads: Array<Omit<MountInstance, 'id' | 'createdAt'>>) => void;
  onUpdateState: (id: string, next: FertilityState) => void;
  onUpdateMount: (id: string, patch: Partial<Omit<MountInstance, 'id'>>) => void;
  onDeleteMount: (id: string) => void;
  onAssignToEnclos: (
    enclosId: number,
    mountIds: string[]
  ) => { assignedIds: string[]; skippedIds: string[] };
  onExportJson: () => string;
  onImportJson: (raw: string) => { ok: boolean; error?: string };
  onHeavyEditChange?: (active: boolean) => void;
}

export function TrombinoscopePage({
  species,
  catalog,
  mounts,
  enclos,
  unlockedEnclos,
  salePipeline = [],
  viewMode,
  onAddMountsBatch,
  onUpdateState,
  onUpdateMount,
  onDeleteMount,
  onAssignToEnclos,
  onExportJson,
  onImportJson,
  onHeavyEditChange,
}: Props) {
  const byDefId = useMemo(() => new Map(catalog.map((d) => [d.id, d])), [catalog]);

  // Filters & sorting
  const [search, setSearch] = useState('');
  const [genFilters, setGenFilters] = useState<number[]>([]);
  const [sexFilter, setSexFilter] = useState<'all' | Sex>('all');
  const [stateFilter, setStateFilter] = useState<'all' | FertilityState>('all');
  const [hideInEnclos, setHideInEnclos] = useState(false);
  const [sortBy, setSortBy] = useState<'recent' | 'code' | 'name' | 'gen-asc' | 'gen-desc' | 'sex' | 'state'>('recent');

  // Batch selection for Enclos
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [targetEnclosId, setTargetEnclosId] = useState<number>(1);

  // Local layout toggle (Cartes / Tableau), persisted in localStorage
  const [layout, setLayout] = useState<TrombiLayout>(loadTrombiLayout);
  const updateLayout = (next: TrombiLayout) => {
    if (next === 'cards' && heavyEdit) {
      const ok = window.confirm(
        'Le mode édition lourde est actif. Passer en mode Cartes annulera les modifications non validées. Continuer ?'
      );
      if (!ok) return;
      setHeavyDrafts({});
      setHeavyEdit(false);
      onHeavyEditChange?.(false);
    }
    setLayout(next);
    saveTrombiLayout(next);
  };

  // Add modal (Visuel mode) + Quick-add form (Rapide mode)
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [addTagNumber, setAddTagNumber] = useState('');
  const [addTagError, setAddTagError] = useState<string | null>(null);
  const [addMode, setAddMode] = useState<'single' | 'paste'>('single');
  const [codeInput, setCodeInput] = useState('');
  const [pickedDefId, setPickedDefId] = useState<string>(catalog[0]?.id ?? '');
  const [pickedSex, setPickedSex] = useState<Sex>('M');
  const [qty, setQty] = useState(1);
  const [pasteInput, setPasteInput] = useState('');
  const [addState, setAddState] = useState<FertilityState>('fertile');
  const [isWild, setIsWild] = useState(true);
  const [p1DefId, setP1DefId] = useState('');
  const [p2DefId, setP2DefId] = useState('');
  const [note, setNote] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);
  const [pickerTarget, setPickerTarget] = useState<
    null | 'variety' | 'p1' | 'p2' | 'edit-variety' | 'edit-p1' | 'edit-p2'
  >(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // Single mount edit modal
  const [editingMountId, setEditingMountId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<{
    tagNumber: string;
    defId: string;
    sex: Sex;
    state: FertilityState;
    note: string;
    p1DefId: string;
    p2DefId: string;
  } | null>(null);
  const [editError, setEditError] = useState<string | null>(null);

  // Heavy edit mode (fast view)
  const [heavyEdit, setHeavyEdit] = useState(false);
  const [heavyDrafts, setHeavyDrafts] = useState<
    Record<
      string,
      {
        tagNumber: string;
        defId: string;
        sex: Sex;
        state: FertilityState;
        p1DefId: string;
        p2DefId: string;
      }
    >
  >({});
  const [heavySummary, setHeavySummary] = useState<
    Array<{
      id: string;
      variety: string;
      oldCode: string;
      newCode: string;
      changes: string[];
    }>
  >([]);

  const decoded = useMemo(() => decodeCode(codeInput, catalog), [codeInput, catalog]);

  const nextTagNumbers = useMemo(() => {
    const extraUsed = new Set<number>();
    if (heavyEdit) {
      for (const draft of Object.values(heavyDrafts)) {
        const parsed = Number(draft.tagNumber.trim());
        if (Number.isInteger(parsed) && parsed > 0) extraUsed.add(parsed);
      }
    } else if (editingMountId && editDraft) {
      const parsed = Number(editDraft.tagNumber.trim());
      if (Number.isInteger(parsed) && parsed > 0) extraUsed.add(parsed);
    } else if (addModalOpen && qty === 1) {
      const parsed = Number(addTagNumber.trim());
      if (Number.isInteger(parsed) && parsed > 0) extraUsed.add(parsed);
    }
    return getNextTagNumbers(mounts, species, 3, extraUsed);
  }, [mounts, species, heavyEdit, heavyDrafts, editingMountId, editDraft, addModalOpen, qty, addTagNumber]);

  const inPipelineIds = useMemo(() => {
    const set = new Set<string>();
    for (const item of salePipeline) {
      if (item.mountId && item.status !== 'sold') set.add(item.mountId);
    }
    return set;
  }, [salePipeline]);

  const inXpPipelineIds = useMemo(() => {
    const set = new Set<string>();
    for (const item of salePipeline) {
      if (item.mountId && item.status === 'to_xp') set.add(item.mountId);
    }
    return set;
  }, [salePipeline]);

  const stats = useMemo(() => {
    const males = mounts.filter((m) => m.sex === 'M').length;
    const females = mounts.filter((m) => m.sex === 'F').length;
    const fertile = mounts.filter((m) => m.state === 'fertile').length;
    const feconde = mounts.filter((m) => m.state === 'feconde').length;
    const sterile = mounts.filter((m) => m.state === 'sterile' && !inPipelineIds.has(m.id)).length;
    return { total: mounts.length, males, females, fertile, feconde, sterile };
  }, [mounts, inPipelineIds]);

  const enclosByMountId = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of enclos) {
      for (const id of e.mountIds) map.set(id, e.id);
    }
    return map;
  }, [enclos]);

  const filtered = useMemo(() => {
    const q = normalizeText(search);
    const list = mounts.filter((m) => {
      if (hideInEnclos && enclosByMountId.has(m.id)) return false;
      const def = byDefId.get(m.defId);
      if (genFilters.length > 0 && !genFilters.includes(def?.gen ?? -1)) return false;
      if (sexFilter !== 'all' && m.sex !== sexFilter) return false;
      if (stateFilter !== 'all' && m.state !== stateFilter) return false;
      if (q) {
        const hay = normalizeText(`${formatMountTag(m)} ${m.code} ${def?.name ?? ''} ${m.note ?? ''}`);
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'recent') return list;

    const stateOrder: Record<FertilityState, number> = { fertile: 0, feconde: 1, sterile: 2 };
    return [...list].sort((a, b) => {
      const defA = byDefId.get(a.defId);
      const defB = byDefId.get(b.defId);
      switch (sortBy) {
        case 'code': {
          const tA = typeof a.tagNumber === 'number' ? a.tagNumber : Number.MAX_SAFE_INTEGER;
          const tB = typeof b.tagNumber === 'number' ? b.tagNumber : Number.MAX_SAFE_INTEGER;
          return tA - tB || a.code.localeCompare(b.code);
        }
        case 'name':
          return (defA?.name ?? a.defId).localeCompare(defB?.name ?? b.defId, 'fr');
        case 'gen-asc':
          return (defA?.gen ?? 0) - (defB?.gen ?? 0) || a.code.localeCompare(b.code);
        case 'gen-desc':
          return (defB?.gen ?? 0) - (defA?.gen ?? 0) || a.code.localeCompare(b.code);
        case 'sex':
          return a.sex.localeCompare(b.sex) || a.code.localeCompare(b.code);
        case 'state':
          return stateOrder[a.state] - stateOrder[b.state] || a.code.localeCompare(b.code);
        default:
          return 0;
      }
    });
  }, [mounts, byDefId, search, genFilters, sexFilter, stateFilter, hideInEnclos, enclosByMountId, sortBy]);

  const gens = useMemo(
    () => Array.from(new Set(catalog.map((d) => d.gen))).sort((a, b) => a - b),
    [catalog]
  );

  function handleAddVisual(e: React.FormEvent) {
    e.preventDefault();
    const def = byDefId.get(pickedDefId) ?? catalog[0];
    if (!def) return;
    const code = `${def.genCode}${def.num}${pickedSex === 'M' ? '1' : '2'}`;
    const count = Math.max(1, Math.min(50, qty || 1));
    let explicitTag: number | undefined;
    if (count === 1 && addTagNumber.trim() !== '') {
      const parsed = Math.floor(Number(addTagNumber.trim()));
      if (!Number.isFinite(parsed) || parsed < 1) {
        setAddTagError('Le numéro doit être un entier positif.');
        return;
      }
      const duplicate = mounts.find((other) => other.tagNumber === parsed);
      if (duplicate) {
        setAddTagError(`Le numéro #${parsed} est déjà utilisé par une autre monture.`);
        return;
      }
      explicitTag = parsed;
    }
    const payloads: Array<Omit<MountInstance, 'id' | 'createdAt'>> = Array.from(
      { length: count },
      () => ({
        species,
        defId: def.id,
        code,
        tagNumber: explicitTag,
        sex: pickedSex,
        state: addState,
        isWild,
        p1DefId: !isWild && p1DefId ? p1DefId : undefined,
        p2DefId: !isWild && p2DefId ? p2DefId : undefined,
        note: note.trim() || undefined,
      })
    );
    onAddMountsBatch(payloads);
    setQty(1);
    setNote('');
    setAddTagNumber('');
    setAddTagError(null);
    setAddModalOpen(false);
    setFeedback({
      type: 'ok',
      msg: `${count}× ${code} (${def.name} · G${def.gen} · ${pickedSex === 'M' ? 'Mâle' : 'Femelle'}) ajoutée(s).`,
    });
  }

  function handleAddFast(e: React.FormEvent) {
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

  function invertVisibleSelection() {
    const visibleIds = filtered.map((m) => m.id);
    const visibleSet = new Set(visibleIds);
    setSelectedIds((prev) => {
      const prevSet = new Set(prev);
      const outside = prev.filter((id) => !visibleSet.has(id));
      const toggledInside = visibleIds.filter((id) => !prevSet.has(id));
      return [...outside, ...toggledInside];
    });
  }

  function handleGenClick(g: number, e: React.MouseEvent<HTMLButtonElement>) {
    if (e.ctrlKey || e.metaKey) {
      setGenFilters((prev) =>
        prev.includes(g) ? prev.filter((x) => x !== g) : [...prev, g].sort((a, b) => a - b)
      );
    } else {
      setGenFilters([g]);
    }
  }

  function handleSendToEnclos(enclosId?: number) {
    const target = enclosId ?? targetEnclosId;
    if (selectedIds.length === 0) return;
    const result = onAssignToEnclos(target, selectedIds);
    const assignedSet = new Set(result.assignedIds);
    if (result.skippedIds.length > 0) {
      setFeedback({
        type: 'ok',
        msg: `${result.assignedIds.length} monture(s) envoyée(s) vers Enclos ${target} — ${result.skippedIds.length} restée(s) sélectionnée(s) (enclos plein).`,
      });
    } else {
      setFeedback({
        type: 'ok',
        msg: `${result.assignedIds.length} monture(s) envoyée(s) vers Enclos ${target}.`,
      });
    }
    setSelectedIds((prev) => prev.filter((id) => !assignedSet.has(id)));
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
  const pickedDef = byDefId.get(pickedDefId) ?? catalog[0];
  const p1Def = p1DefId ? byDefId.get(p1DefId) : undefined;
  const p2Def = p2DefId ? byDefId.get(p2DefId) : undefined;
  const unlockedEnclosList = enclos.filter((e) => e.id <= unlockedEnclos);

  return (
    <div className="space-y-5 pb-20">
      {/* Header + Backup Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Trombinoscope</h1>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            Clique sur un état pour le faire tourner · coche plusieurs montures pour envoyer en enclos.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div
            className="inline-flex rounded-lg border p-0.5 text-xs"
            style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
            role="group"
            aria-label="Disposition du trombinoscope"
          >
            <button
              type="button"
              onClick={() => updateLayout('cards')}
              className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2.5 py-1.5 font-medium transition"
              style={
                layout === 'cards'
                  ? { backgroundColor: 'var(--surface)', color: 'var(--text)', boxShadow: '0 1px 2px rgba(0,0,0,0.18)' }
                  : { color: 'var(--text-muted)' }
              }
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Cartes
            </button>
            <button
              type="button"
              onClick={() => updateLayout('table')}
              className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2.5 py-1.5 font-medium transition"
              style={
                layout === 'table'
                  ? { backgroundColor: 'var(--surface)', color: 'var(--text)', boxShadow: '0 1px 2px rgba(0,0,0,0.18)' }
                  : { color: 'var(--text-muted)' }
              }
            >
              <List className="h-3.5 w-3.5" />
              Tableau
            </button>
          </div>
          {viewMode === 'visual' && (
            <button
              type="button"
              onClick={() => {
                if (!byDefId.has(pickedDefId) && catalog[0]) setPickedDefId(catalog[0].id);
                setAddTagNumber('');
                setAddTagError(null);
                setAddModalOpen(true);
              }}
              className="app-btn-primary inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs"
            >
              <Plus className="h-4 w-4" />
              Ajouter une monture
            </button>
          )}
          <button
            type="button"
            onClick={handleExport}
            className="app-chip inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium"
          >
            <Download className="h-3.5 w-3.5" />
            Export
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="app-chip inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium"
          >
            <Upload className="h-3.5 w-3.5" />
            Import
          </button>
          <input ref={fileRef} type="file" accept=".json" className="hidden" onChange={handleFileImport} />
        </div>
      </div>

      {/* KPI Strip + Segmented Distribution Bar */}
      <div className="space-y-2.5">
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
          {[
            { label: 'Total', value: stats.total, color: 'var(--text)' },
            { label: 'Mâles', value: stats.males, color: 'var(--sex-m-fg)' },
            { label: 'Femelles', value: stats.females, color: 'var(--sex-f-fg)' },
            { label: 'Fertiles', value: stats.fertile, color: 'var(--state-fertile-fg)' },
            { label: 'Fécondes', value: stats.feconde, color: 'var(--state-feconde-fg)' },
            { label: 'Stériles', value: stats.sterile, color: 'var(--state-sterile-fg)' },
          ].map((k) => (
            <div key={k.label} className="app-card rounded-xl px-3.5 py-2.5">
              <div className="text-[11px]" style={{ color: 'var(--text-faint)' }}>
                {k.label}
              </div>
              <div className="mt-0.5 text-2xl font-bold tabular-nums" style={{ color: k.color }}>
                {k.value}
              </div>
            </div>
          ))}
        </div>

        {stats.total > 0 && (
          <div className="app-card flex items-center gap-3 rounded-xl px-3.5 py-2">
            <span className="shrink-0 text-[11px] font-medium" style={{ color: 'var(--text-faint)' }}>
              Répartition
            </span>
            <div
              className="flex h-2.5 flex-1 overflow-hidden rounded-full"
              style={{ backgroundColor: 'var(--surface-2)' }}
            >
              <div
                style={{ width: `${(stats.fertile / stats.total) * 100}%`, backgroundColor: '#38bdf8' }}
                title={`Fertiles : ${stats.fertile}`}
              />
              <div
                style={{ width: `${(stats.feconde / stats.total) * 100}%`, backgroundColor: '#10b981' }}
                title={`Fécondes : ${stats.feconde}`}
              />
              <div
                style={{ width: `${(stats.sterile / stats.total) * 100}%`, backgroundColor: '#f43f5e' }}
                title={`Stériles : ${stats.sterile}`}
              />
            </div>
            <span className="hidden text-[11px] tabular-nums sm:inline" style={{ color: 'var(--text-faint)' }}>
              {Math.round((stats.feconde / stats.total) * 100)}% fécondes
            </span>
          </div>
        )}
      </div>

      {/* Feedback banner */}
      {feedback && (
        <div
          className="flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs"
          style={
            feedback.type === 'ok'
              ? {
                  backgroundColor: 'var(--state-feconde-bg)',
                  borderColor: 'var(--state-feconde-bd)',
                  color: 'var(--state-feconde-fg)',
                }
              : {
                  backgroundColor: 'var(--state-sterile-bg)',
                  borderColor: 'var(--state-sterile-bd)',
                  color: 'var(--state-sterile-fg)',
                }
          }
        >
          <span>{feedback.msg}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="cursor-pointer opacity-70 hover:opacity-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Fast Mode inline GNNS / Paste form */}
      {viewMode === 'fast' && (
        <form onSubmit={handleAddFast} className="app-card space-y-3 rounded-xl p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <h2 className="text-sm font-semibold">Saisie rapide (GNNS)</h2>
              <div
                className="inline-flex rounded-lg border p-0.5 text-[11px]"
                style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
              >
                <button
                  type="button"
                  onClick={() => setAddMode('single')}
                  className="cursor-pointer rounded px-2.5 py-0.5 font-medium transition"
                  style={
                    addMode === 'single'
                      ? { backgroundColor: 'var(--sp)', color: 'var(--sp-ink)' }
                      : { color: 'var(--text-muted)' }
                  }
                >
                  Unité / Qté
                </button>
                <button
                  type="button"
                  onClick={() => setAddMode('paste')}
                  className="cursor-pointer rounded px-2.5 py-0.5 font-medium transition"
                  style={
                    addMode === 'paste'
                      ? { backgroundColor: 'var(--sp)', color: 'var(--sp-ink)' }
                      : { color: 'var(--text-muted)' }
                  }
                >
                  Coller plusieurs
                </button>
              </div>
            </div>
            {addMode === 'single' && codeInput && decoded.valid && decoded.def && decoded.sex && (
              <div className="flex items-center gap-2 text-xs">
                <MountAvatar species={species} name={decoded.def.name} size="xs" />
                <GenBadge gen={decoded.def.gen} />
                <span className="font-semibold" style={{ color: 'var(--sp-text)' }}>
                  {decoded.def.name}
                </span>
                <SexBadge sex={decoded.sex} compact />
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            {addMode === 'single' ? (
              <>
                <div className="md:col-span-2">
                  <label className="mb-1 block text-xs" style={{ color: 'var(--text-faint)' }}>
                    Code GNNS
                  </label>
                  <input
                    type="text"
                    maxLength={4}
                    value={codeInput}
                    onChange={(e) => setCodeInput(e.target.value)}
                    placeholder="ex: 0011"
                    className="app-input w-full rounded-lg px-3 py-2 font-mono text-sm"
                  />
                </div>
                <div className="md:col-span-1">
                  <label className="mb-1 block text-xs" style={{ color: 'var(--text-faint)' }}>
                    Qté
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={qty}
                    onChange={(e) => setQty(Math.max(1, Number(e.target.value)))}
                    className="app-input w-full rounded-lg px-2 py-2 font-mono text-sm"
                  />
                </div>
              </>
            ) : (
              <div className="md:col-span-3">
                <label className="mb-1 block text-xs" style={{ color: 'var(--text-faint)' }}>
                  Codes séparés
                </label>
                <input
                  type="text"
                  value={pasteInput}
                  onChange={(e) => setPasteInput(e.target.value)}
                  placeholder="ex: 0011 0012, 0021"
                  className="app-input w-full rounded-lg px-3 py-2 font-mono text-sm"
                />
              </div>
            )}

            <div className="md:col-span-3">
              <label className="mb-1 block text-xs" style={{ color: 'var(--text-faint)' }}>
                État
              </label>
              <div className="flex gap-1">
                {(['fertile', 'feconde', 'sterile'] as FertilityState[]).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setAddState(st)}
                    className={`app-chip flex-1 cursor-pointer rounded-lg py-2 text-xs ${
                      addState === st ? 'app-chip-active' : ''
                    }`}
                  >
                    {stateLabel(st)}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-end pb-1 md:col-span-2">
              <Switch checked={isWild} onChange={setIsWild} label="Sauvage" />
            </div>

            <div className="md:col-span-2">
              <label className="mb-1 block text-xs" style={{ color: 'var(--text-faint)' }}>
                Note
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="optionnel"
                className="app-input w-full rounded-lg px-3 py-2 text-sm"
              />
            </div>

            <div className="flex items-end md:col-span-2">
              <button
                type="submit"
                className="app-btn-primary inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm"
              >
                <Plus className="h-4 w-4" />
                Ajouter
              </button>
            </div>
          </div>

          {!isWild && (
            <div className="grid grid-cols-1 gap-2 border-t pt-3 sm:grid-cols-2" style={{ borderColor: 'var(--border)' }}>
              <button
                type="button"
                onClick={() => setPickerTarget('p1')}
                className="app-soft flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-xs"
              >
                <span style={{ color: 'var(--text-faint)' }}>Parent 1 :</span>
                <span className="font-semibold">{p1Def ? `G${p1Def.gen} · ${p1Def.name}` : 'Recette auto'}</span>
              </button>
              <button
                type="button"
                onClick={() => setPickerTarget('p2')}
                className="app-soft flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-xs"
              >
                <span style={{ color: 'var(--text-faint)' }}>Parent 2 :</span>
                <span className="font-semibold">{p2Def ? `G${p2Def.gen} · ${p2Def.name}` : 'Recette auto'}</span>
              </button>
            </div>
          )}
        </form>
      )}

      {/* Interactive Filter Bar (Chips, zero <select>) */}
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
              placeholder="Rechercher code, variété, note…"
              className="app-input w-full rounded-lg py-2 pr-3 pl-9 text-xs"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1">
            {(
              [
                ['all', 'Tous'],
                ['fertile', 'Fertile'],
                ['feconde', 'Féconde'],
                ['sterile', 'Stérile'],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setStateFilter(k)}
                className={`app-chip cursor-pointer rounded-full px-2.5 py-1 text-xs ${
                  stateFilter === k ? 'app-chip-active' : ''
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1">
            {(
              [
                ['all', 'M/F'],
                ['M', 'M'],
                ['F', 'F'],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setSexFilter(k)}
                className={`app-chip cursor-pointer rounded-full px-2.5 py-1 text-xs ${
                  sexFilter === k ? 'app-chip-active' : ''
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        <div
          className="flex flex-wrap items-center justify-between gap-2 border-t pt-2"
          style={{ borderColor: 'var(--border)' }}
        >
          <div className="flex flex-wrap items-center gap-1">
            <span className="mr-1 text-[11px]" style={{ color: 'var(--text-faint)' }}>
              Générations (Ctrl+clic multi) :
            </span>
            <button
              type="button"
              onClick={() => setGenFilters([])}
              className={`app-chip cursor-pointer rounded-md px-2 py-0.5 text-[11px] ${
                genFilters.length === 0 ? 'app-chip-active' : ''
              }`}
            >
              Toutes
            </button>
            {gens.map((g) => (
              <button
                key={g}
                type="button"
                onClick={(e) => handleGenClick(g, e)}
                title="Clic : cette gén · Ctrl+clic : ajouter/retirer"
                className={`app-chip cursor-pointer rounded-md px-2 py-0.5 text-[11px] ${
                  genFilters.includes(g) ? 'app-chip-active' : ''
                }`}
              >
                G{g}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs" style={{ color: 'var(--text-faint)' }}>
            <button
              type="button"
              onClick={() => setHideInEnclos((v) => !v)}
              className={`app-chip inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-0.5 text-[11px] ${
                hideInEnclos ? 'app-chip-active' : ''
              }`}
              title="Masquer les montures actuellement en enclos"
            >
              <EyeOff className="h-3 w-3" />
              Masquer en enclos
            </button>
            <label className="inline-flex items-center gap-1 text-[11px]">
              <ArrowUpDown className="h-3 w-3" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="rounded-md border px-1.5 py-0.5 text-[11px]"
                style={{
                  backgroundColor: 'var(--surface-2)',
                  borderColor: 'var(--border)',
                  color: 'var(--text)',
                }}
              >
                <option value="recent">Tri : Plus récentes</option>
                <option value="code">Tri : Numéro</option>
                <option value="name">Tri : Nom (A→Z)</option>
                <option value="gen-asc">Tri : Gén. croissante</option>
                <option value="gen-desc">Tri : Gén. décroissante</option>
                <option value="sex">Tri : Sexe (M/F)</option>
                <option value="state">Tri : État</option>
              </select>
            </label>
            {layout === 'cards' && filtered.length > 0 && (
              <button
                type="button"
                onClick={toggleAllVisible}
                className="app-chip inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-0.5 text-[11px]"
              >
                <CheckSquare className="h-3 w-3" />
                {allVisibleSelected ? 'Tout décocher' : 'Tout cocher'}
              </button>
            )}
            <span>
              {filtered.length} / {mounts.length}
            </span>
          </div>
        </div>
      </div>

      {/* Main list: Visual Card Grid OR Fast Compact Table */}
      {filtered.length === 0 ? (
        <div
          className="app-soft rounded-2xl border-dashed p-10 text-center text-sm"
          style={{ color: 'var(--text-faint)' }}
        >
          Aucune monture ne correspond aux filtres.
        </div>
      ) : layout === 'cards' ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((m) => {
            const def = byDefId.get(m.defId);
            const p1 = m.p1DefId ? byDefId.get(m.p1DefId) : undefined;
            const p2 = m.p2DefId ? byDefId.get(m.p2DefId) : undefined;
            const checked = selectedIds.includes(m.id);
            const enclosId = enclosByMountId.get(m.id);
            const inEnclos = enclosId !== undefined;
            const inXpPipeline = inXpPipelineIds.has(m.id);
            return (
              <div
                key={m.id}
                className={`app-mount-card flex flex-col gap-3 rounded-2xl p-3.5 ${
                  checked
                    ? 'app-mount-card-selected'
                    : inEnclos
                      ? 'ring-1 ring-sky-500/35 bg-sky-500/5'
                      : inXpPipeline
                        ? 'ring-1 ring-amber-500/35 bg-amber-500/5'
                        : ''
                }`}
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleRow(m.id)}
                      className="h-4 w-4 shrink-0 cursor-pointer rounded accent-emerald-500"
                    />
                    <MountAvatar species={species} name={def?.name ?? m.defId} size="lg" />
                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold">{def?.name ?? m.defId}</div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                        {def && <GenBadge gen={def.gen} />}
                        <MountTagBadge mount={m} size="xs" />
                      </div>
                    </div>
                  </div>
                  <SexBadge sex={m.sex} compact />
                </div>

                {(p1 || p2 || m.note) && (
                  <div className="app-soft rounded-lg px-2.5 py-1.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    {p1 || p2 ? (
                      <div className="truncate">
                        Parents : {p1?.name ?? '?'} × {p2?.name ?? '?'}
                      </div>
                    ) : null}
                    {m.note && <div className="truncate italic">{m.note}</div>}
                  </div>
                )}

                <div
                  className="mt-auto flex items-center justify-between gap-2 border-t pt-2.5"
                  style={{ borderColor: 'var(--border)' }}
                >
                  <span className="text-[11px]" style={{ color: 'var(--text-faint)' }}>
                    {p1 || p2 ? 'Lignée' : 'Sauvage'}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {inEnclos && (
                      <span
                        className="inline-flex items-center gap-1 rounded-md border border-sky-500/30 bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-medium text-sky-400"
                        title={`Actuellement dans l'Enclos ${enclosId}`}
                      >
                        <Lock className="h-2.5 w-2.5" />
                        Enclos {enclosId}
                      </span>
                    )}
                    {inXpPipeline && (
                      <span
                        className="inline-flex items-center gap-1 rounded-md border border-amber-500/30 bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-medium text-amber-400"
                        title="Dans le pipeline de vente (À XP → 200)"
                      >
                        <Coins className="h-2.5 w-2.5" />
                        À XP
                      </span>
                    )}
                    <StatePill
                      state={m.state}
                      title={inEnclos ? 'En enclos — état verrouillé' : `Passer à ${stateLabel(nextState(m.state))}`}
                      onClick={inEnclos ? undefined : () => onUpdateState(m.id, nextState(m.state))}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setEditingMountId(m.id);
                        setEditDraft({
                          tagNumber: m.tagNumber ? String(m.tagNumber) : '',
                          defId: m.defId,
                          sex: m.sex,
                          state: m.state,
                          note: m.note ?? '',
                          p1DefId: m.p1DefId ?? '',
                          p2DefId: m.p2DefId ?? '',
                        });
                        setEditError(null);
                      }}
                      title="Renommer / modifier le type"
                      className="cursor-pointer rounded-md p-1 transition hover:bg-amber-500/15 hover:text-amber-400"
                      style={{ color: 'var(--text-faint)' }}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteMount(m.id)}
                      title="Supprimer"
                      className="cursor-pointer rounded-md p-1 transition hover:bg-rose-500/15 hover:text-rose-400"
                      style={{ color: 'var(--text-faint)' }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-3">
          {/* Heavy edit toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {!heavyEdit ? (
                <button
                  type="button"
                  onClick={() => {
                    setHeavyEdit(true);
                    setHeavyDrafts({});
                    setHeavySummary([]);
                    onHeavyEditChange?.(true);
                  }}
                  className="app-card cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition hover:opacity-90"
                  style={{ color: 'var(--sp-text)' }}
                >
                  Édition lourde
                </button>
              ) : (
                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs">
                  <span className="font-semibold text-amber-600 dark:text-amber-400">
                    Mode édition lourde actif ({Object.keys(heavyDrafts).length} ligne(s) modifiée(s))
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const summary: Array<{
                        id: string;
                        variety: string;
                        oldCode: string;
                        newCode: string;
                        changes: string[];
                      }> = [];
                      for (const m of mounts) {
                        const draft = heavyDrafts[m.id];
                        if (!draft) continue;
                        const nextDefId = draft.defId || m.defId;
                        const def = byDefId.get(nextDefId);
                        const newCode = def
                          ? buildCode(def, draft.sex)
                          : m.code;
                        const parsedTag = draft.tagNumber.trim() === ''
                          ? undefined
                          : Math.max(1, Math.floor(Number(draft.tagNumber)));
                        const validTag = parsedTag !== undefined && Number.isFinite(parsedTag) ? parsedTag : m.tagNumber;
                        const changes: string[] = [];
                        if (validTag !== m.tagNumber) {
                          changes.push(`N°: ${m.tagNumber ?? '—'} → ${validTag ?? '—'}`);
                        }
                        if (nextDefId !== m.defId) {
                          const oldName = byDefId.get(m.defId)?.name ?? m.defId;
                          changes.push(`Type: ${oldName} → ${def?.name ?? nextDefId}`);
                        }
                        if (draft.sex !== m.sex) {
                          changes.push(`Sexe: ${m.sex} → ${draft.sex}`);
                        }
                        if (draft.state !== m.state) {
                          changes.push(`Fertilité: ${stateLabel(m.state)} → ${stateLabel(draft.state)}`);
                        }
                        const oldP1 = m.p1DefId ?? '';
                        const oldP2 = m.p2DefId ?? '';
                        if (draft.p1DefId !== oldP1 || draft.p2DefId !== oldP2) {
                          const np1 = draft.p1DefId ? (byDefId.get(draft.p1DefId)?.name ?? draft.p1DefId) : 'Sauvage';
                          const np2 = draft.p2DefId ? (byDefId.get(draft.p2DefId)?.name ?? draft.p2DefId) : 'Sauvage';
                          changes.push(`GP: ${np1} × ${np2}`);
                        }
                        if (changes.length > 0) {
                          const isWildNext = !draft.p1DefId && !draft.p2DefId;
                          onUpdateMount(m.id, {
                            tagNumber: validTag,
                            defId: nextDefId,
                            sex: draft.sex,
                            state: draft.state,
                            code: newCode,
                            isWild: isWildNext,
                            p1DefId: draft.p1DefId || undefined,
                            p2DefId: draft.p2DefId || undefined,
                          });
                          summary.push({
                            id: m.id,
                            variety: def?.name ?? nextDefId,
                            oldCode: m.code,
                            newCode,
                            changes,
                          });
                        }
                      }
                      setHeavySummary(summary);
                      setHeavyDrafts({});
                      setHeavyEdit(false);
                      onHeavyEditChange?.(false);
                    }}
                    className="cursor-pointer rounded-lg bg-emerald-600 px-3 py-1 font-semibold text-white transition hover:bg-emerald-500"
                  >
                    Valider et quitter
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setHeavyDrafts({});
                      setHeavyEdit(false);
                      onHeavyEditChange?.(false);
                    }}
                    className="cursor-pointer rounded-lg px-2.5 py-1 font-medium opacity-80 transition hover:opacity-100"
                    style={{ backgroundColor: 'var(--surface-2)', color: 'var(--text-muted)' }}
                  >
                    Annuler
                  </button>
                </div>
              )}
            </div>
          </div>

          {heavySummary.length > 0 && (
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                  Modifications validées ({heavySummary.length}) — Noms (GNNS) à vérifier / modifier en jeu :
                </span>
                <button
                  type="button"
                  onClick={() => setHeavySummary([])}
                  className="cursor-pointer opacity-75 hover:opacity-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ul className="space-y-1">
                {heavySummary.map((item) => (
                  <li key={item.id} className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold">
                      {item.oldCode !== item.newCode ? `${item.oldCode} → ${item.newCode}` : item.newCode}
                    </span>
                    <span className="opacity-75">({item.variety})</span>
                    <span>— {item.changes.join(' · ')}</span>
                    {item.oldCode !== item.newCode && (
                      <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                        Renommer en jeu : {item.newCode}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="app-card overflow-hidden rounded-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead
                className="border-b uppercase tracking-wide"
                style={{
                  backgroundColor: 'var(--surface-2)',
                  borderColor: 'var(--border)',
                  color: 'var(--text-faint)',
                }}
              >
                <tr>
                  <th className="w-10 px-3 py-2.5">
                    <input
                      type="checkbox"
                      checked={allVisibleSelected}
                      onChange={toggleAllVisible}
                      className="h-4 w-4 cursor-pointer rounded"
                      title="Tout sélectionner"
                    />
                  </th>
                  <th className="px-3 py-2.5">Code</th>
                  <th className="px-3 py-2.5">Gén</th>
                  <th className="px-3 py-2.5">Variété</th>
                  <th className="px-3 py-2.5">Sexe</th>
                  <th className="px-3 py-2.5">État (clic)</th>
                  <th className="px-3 py-2.5">Parents</th>
                  <th className="px-3 py-2.5">Note</th>
                  <th className="px-3 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((m) => {
                  const draft = heavyDrafts[m.id];
                  const def = byDefId.get(heavyEdit && draft ? draft.defId : m.defId);
                  const enclosId = enclosByMountId.get(m.id);
                  const inEnclos = enclosId !== undefined;
                  const inXpPipeline = inXpPipelineIds.has(m.id);
                  const effTag = draft?.tagNumber ?? (m.tagNumber ? String(m.tagNumber) : '');
                  const effDefId = draft?.defId ?? m.defId;
                  const effSex = draft?.sex ?? m.sex;
                  const effState = draft?.state ?? m.state;
                  const effP1 = draft !== undefined ? draft.p1DefId : (m.p1DefId ?? '');
                  const effP2 = draft !== undefined ? draft.p2DefId : (m.p2DefId ?? '');
                  const p1 = effP1 ? byDefId.get(effP1) : undefined;
                  const p2 = effP2 ? byDefId.get(effP2) : undefined;
                  const checked = selectedIds.includes(m.id);
                  const isModified = Boolean(draft);
                  const updateRowDraft = (
                    patch: Partial<{
                      tagNumber: string;
                      defId: string;
                      sex: Sex;
                      state: FertilityState;
                      p1DefId: string;
                      p2DefId: string;
                    }>
                  ) => {
                    setHeavyDrafts((prev) => {
                      const cur = prev[m.id] ?? {
                        tagNumber: m.tagNumber ? String(m.tagNumber) : '',
                        defId: m.defId,
                        sex: m.sex,
                        state: m.state,
                        p1DefId: m.p1DefId ?? '',
                        p2DefId: m.p2DefId ?? '',
                      };
                      return { ...prev, [m.id]: { ...cur, ...patch } };
                    });
                  };
                  return (
                    <tr
                      key={m.id}
                      className="border-t transition"
                      style={{
                        borderColor: 'var(--border)',
                        backgroundColor: isModified
                          ? 'rgba(245, 158, 11, 0.1)'
                          : checked
                            ? 'var(--sp-soft)'
                            : inEnclos
                              ? 'rgba(14, 165, 233, 0.06)'
                              : inXpPipeline
                                ? 'rgba(245, 158, 11, 0.06)'
                                : undefined,
                      }}
                    >
                      <td className="px-3 py-2">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleRow(m.id)}
                          className="h-4 w-4 cursor-pointer rounded"
                        />
                      </td>
                      <td className="px-3 py-2">
                        {heavyEdit ? (
                          <input
                            type="number"
                            min={1}
                            value={effTag}
                            onChange={(e) => updateRowDraft({ tagNumber: e.target.value })}
                            className="w-16 rounded border px-1.5 py-0.5 font-mono text-xs"
                            style={{
                              backgroundColor: 'var(--surface-2)',
                              borderColor: 'var(--border)',
                              color: 'var(--text)',
                            }}
                          />
                        ) : (
                          <MountTagBadge mount={m} size="sm" />
                        )}
                      </td>
                      <td className="px-3 py-2">{def && <GenBadge gen={def.gen} />}</td>
                      <td className="px-3 py-2">
                        {heavyEdit ? (
                          <select
                            value={effDefId}
                            onChange={(e) => updateRowDraft({ defId: e.target.value })}
                            className="max-w-[170px] rounded border px-1.5 py-0.5 text-xs"
                            style={{
                              backgroundColor: 'var(--surface-2)',
                              borderColor: 'var(--border)',
                              color: 'var(--text)',
                            }}
                          >
                            {catalog.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.name} (G{c.gen})
                              </option>
                            ))}
                          </select>
                        ) : (
                          <div className="flex items-center gap-2 font-medium">
                            <MountAvatar species={species} name={def?.name ?? m.defId} size="xs" />
                            <span>{def?.name ?? m.defId}</span>
                            {inEnclos && (
                              <span
                                className="inline-flex items-center gap-1 rounded border border-sky-500/30 bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-medium text-sky-400"
                                title={`Actuellement dans l'Enclos ${enclosId}`}
                              >
                                <Lock className="h-2.5 w-2.5" />
                                Enclos {enclosId}
                              </span>
                            )}
                            {inXpPipeline && (
                              <span
                                className="inline-flex items-center gap-1 rounded border border-amber-500/30 bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-medium text-amber-400"
                                title="Dans le pipeline de vente (À XP → 200)"
                              >
                                <Coins className="h-2.5 w-2.5" />
                                À XP
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-2">
                        {heavyEdit ? (
                          <select
                            value={effSex}
                            onChange={(e) => updateRowDraft({ sex: e.target.value as Sex })}
                            className="rounded border px-1.5 py-0.5 text-xs"
                            style={{
                              backgroundColor: 'var(--surface-2)',
                              borderColor: 'var(--border)',
                              color: 'var(--text)',
                            }}
                          >
                            <option value="M">M</option>
                            <option value="F">F</option>
                          </select>
                        ) : (
                          <SexBadge sex={m.sex} compact />
                        )}
                      </td>
                      <td className="px-3 py-2">
                        {inEnclos ? (
                          <StatePill
                            state={m.state}
                            title="En enclos — état verrouillé"
                          />
                        ) : heavyEdit ? (
                          <StatePill
                            state={effState}
                            title={`Passer à ${stateLabel(nextState(effState))}`}
                            onClick={() => updateRowDraft({ state: nextState(effState) })}
                          />
                        ) : (
                          <StatePill
                            state={m.state}
                            title={`Passer à ${stateLabel(nextState(m.state))}`}
                            onClick={() => onUpdateState(m.id, nextState(m.state))}
                          />
                        )}
                      </td>
                      <td className="px-3 py-2" style={{ color: 'var(--text-muted)' }}>
                        {heavyEdit ? (
                          <div className="flex flex-wrap items-center gap-1">
                            <select
                              value={effP1}
                              onChange={(e) => updateRowDraft({ p1DefId: e.target.value })}
                              className="max-w-[120px] rounded border px-1.5 py-0.5 text-[11px]"
                              style={{
                                backgroundColor: 'var(--surface-2)',
                                borderColor: 'var(--border)',
                                color: 'var(--text)',
                              }}
                            >
                              <option value="">Sauvage (P1)</option>
                              {catalog.map((c) => (
                                <option key={c.id} value={c.id}>
                                  {c.name}
                                </option>
                              ))}
                            </select>
                            <span>×</span>
                            <select
                              value={effP2}
                              onChange={(e) => updateRowDraft({ p2DefId: e.target.value })}
                              className="max-w-[120px] rounded border px-1.5 py-0.5 text-[11px]"
                              style={{
                                backgroundColor: 'var(--surface-2)',
                                borderColor: 'var(--border)',
                                color: 'var(--text)',
                              }}
                            >
                              <option value="">Sauvage (P2)</option>
                              {catalog.map((c) => (
                                <option key={c.id} value={c.id}>
                                  {c.name}
                                </option>
                              ))}
                            </select>
                          </div>
                        ) : p1 || p2 ? (
                          <span>
                            {p1?.name ?? '?'} × {p2?.name ?? '?'}
                          </span>
                        ) : (
                          <span className="italic" style={{ color: 'var(--text-faint)' }}>
                            Sauvage
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2" style={{ color: 'var(--text-muted)' }}>
                        {m.note ?? ''}
                      </td>
                      <td className="px-3 py-2 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingMountId(m.id);
                              setEditDraft({
                                tagNumber: m.tagNumber ? String(m.tagNumber) : '',
                                defId: m.defId,
                                sex: m.sex,
                                state: m.state,
                                note: m.note ?? '',
                                p1DefId: m.p1DefId ?? '',
                                p2DefId: m.p2DefId ?? '',
                              });
                              setEditError(null);
                            }}
                            title="Renommer / modifier le type"
                            className="cursor-pointer rounded p-1 transition hover:bg-amber-500/15 hover:text-amber-400"
                            style={{ color: 'var(--text-faint)' }}
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteMount(m.id)}
                            title="Supprimer"
                            className="cursor-pointer rounded p-1 transition hover:bg-rose-500/15 hover:text-rose-400"
                            style={{ color: 'var(--text-faint)' }}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
        </div>
      )}

      {/* Floating Bottom Action Bar for Multi-Select */}
      {selectedIds.length > 0 && (
        <div
          className="fixed bottom-4 left-1/2 z-40 flex max-w-[95vw] -translate-x-1/2 flex-wrap items-center gap-2.5 rounded-2xl border px-4 py-2.5 shadow-2xl"
          style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--sp)' }}
        >
          <span className="text-xs font-bold">
            {selectedIds.length} sélectionnée{selectedIds.length > 1 ? 's' : ''}
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {unlockedEnclosList.map((e) => (
              <button
                key={e.id}
                type="button"
                onClick={() => {
                  setTargetEnclosId(e.id);
                  handleSendToEnclos(e.id);
                }}
                className="app-btn-primary inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs"
              >
                <Send className="h-3 w-3" />
                Enclos {e.id} ({e.mountIds.length}/10)
              </button>
            ))}
            <button
              type="button"
              onClick={invertVisibleSelection}
              className="app-chip cursor-pointer rounded-lg px-2 py-1.5 text-xs"
              title="Inverser la sélection parmi les montures affichées"
            >
              Inverser
            </button>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="app-chip cursor-pointer rounded-lg px-2 py-1.5 text-xs"
              title="Annuler la sélection"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Visual Add Modal (Visuel mode) */}
      {addModalOpen && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center p-4"
          style={{ backgroundColor: 'var(--modal-backdrop)', backdropFilter: 'blur(4px)' }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setAddModalOpen(false);
          }}
        >
          <form
            onSubmit={handleAddVisual}
            className="app-card w-full max-w-lg space-y-4 rounded-2xl p-5"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold">Ajouter une monture</h2>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="app-chip cursor-pointer rounded-lg p-1"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Pick variety */}
            <div>
              <label className="mb-1.5 block text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                Variété
              </label>
              <button
                type="button"
                onClick={() => setPickerTarget('variety')}
                className="app-soft flex w-full cursor-pointer items-center gap-3 rounded-xl p-2.5 text-left transition hover:opacity-90"
              >
                {pickedDef && <MountAvatar species={species} name={pickedDef.name} size="md" />}
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-bold">{pickedDef?.name ?? 'Choisir…'}</div>
                  <div className="mt-0.5 flex items-center gap-1.5">
                    {pickedDef && <GenBadge gen={pickedDef.gen} />}
                    <span className="text-[11px]" style={{ color: 'var(--text-faint)' }}>
                      Cliquer pour changer
                    </span>
                  </div>
                </div>
              </button>
            </div>

            {/* Numéro (nom) */}
            <div>
              <label className="mb-1.5 block text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                Numéro (nom)
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  type={qty > 1 ? 'text' : 'number'}
                  min={qty > 1 ? undefined : 1}
                  disabled={qty > 1}
                  value={qty > 1 ? '' : addTagNumber}
                  onChange={(e) => {
                    setAddTagError(null);
                    setAddTagNumber(e.target.value);
                  }}
                  placeholder={
                    qty > 1
                      ? 'Sera nommé selon numéro dispo'
                      : `Auto (#${nextTagNumbers[0] ?? 1})`
                  }
                  className="app-input w-full rounded-lg px-3 py-2 font-mono text-xs disabled:cursor-not-allowed disabled:opacity-60"
                />
                <button
                  type="button"
                  disabled={qty > 1 || nextTagNumbers.length === 0}
                  onClick={() => {
                    setAddTagError(null);
                    setAddTagNumber(String(nextTagNumbers[0]));
                  }}
                  title={`Appliquer le prochain numéro disponible (#${nextTagNumbers[0] ?? 1})`}
                  className="app-chip inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg px-2.5 py-2 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Hash className="h-3.5 w-3.5" />
                  {nextTagNumbers[0] ?? '—'}
                </button>
              </div>
              {addTagError && (
                <p className="mt-1 text-[11px] text-rose-400">{addTagError}</p>
              )}
            </div>

            {/* Sex + Qty */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1.5 block text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                  Sexe
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {(['M', 'F'] as Sex[]).map((sx) => (
                    <button
                      key={sx}
                      type="button"
                      onClick={() => setPickedSex(sx)}
                      className={`app-chip cursor-pointer rounded-lg py-2 text-xs font-semibold ${
                        pickedSex === sx ? 'app-chip-active' : ''
                      }`}
                    >
                      {sx === 'M' ? 'M · Mâle' : 'F · Femelle'}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                  Quantité
                </label>
                <div className="app-soft flex items-center justify-between rounded-lg p-1">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="app-chip h-7 w-8 cursor-pointer rounded-md text-xs font-bold"
                  >
                    −
                  </button>
                  <span className="font-mono text-sm font-bold">{qty}</span>
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.min(50, q + 1))}
                    className="app-chip h-7 w-8 cursor-pointer rounded-md text-xs font-bold"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

            {/* State pills */}
            <div>
              <label className="mb-1.5 block text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                État initial
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {(['fertile', 'feconde', 'sterile'] as FertilityState[]).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setAddState(st)}
                    className={`app-chip cursor-pointer rounded-lg py-1.5 text-xs ${
                      addState === st ? 'app-chip-active' : ''
                    }`}
                  >
                    {stateLabel(st)}
                  </button>
                ))}
              </div>
            </div>

            {/* Wild switch + optional parents */}
            <div className="space-y-2">
              <Switch checked={isWild} onChange={setIsWild} label="Monture sauvage (parents par recette)" />
              {!isWild && (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPickerTarget('p1')}
                    className="app-soft cursor-pointer rounded-lg px-3 py-2 text-left text-xs"
                  >
                    <div className="text-[10px]" style={{ color: 'var(--text-faint)' }}>
                      Parent 1
                    </div>
                    <div className="truncate font-semibold">{p1Def?.name ?? 'Recette auto'}</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPickerTarget('p2')}
                    className="app-soft cursor-pointer rounded-lg px-3 py-2 text-left text-xs"
                  >
                    <div className="text-[10px]" style={{ color: 'var(--text-faint)' }}>
                      Parent 2
                    </div>
                    <div className="truncate font-semibold">{p2Def?.name ?? 'Recette auto'}</div>
                  </button>
                </div>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                Note (optionnel)
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Ex: Reproductrice, Caméléone…"
                className="app-input w-full rounded-lg px-3 py-2 text-xs"
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="app-chip cursor-pointer rounded-lg px-3.5 py-2 text-xs font-medium"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="app-btn-primary inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-4 py-2 text-xs"
              >
                <Plus className="h-3.5 w-3.5" />
                Ajouter au stock
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Mount Modal */}
      {editingMountId && editDraft && (() => {
        const target = mounts.find((x) => x.id === editingMountId);
        if (!target) return null;
        const editDef = byDefId.get(editDraft.defId);
        const editP1Def = editDraft.p1DefId ? byDefId.get(editDraft.p1DefId) : undefined;
        const editP2Def = editDraft.p2DefId ? byDefId.get(editDraft.p2DefId) : undefined;
        const inEnclos = enclosByMountId.has(target.id);
        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
            onClick={() => {
              setEditingMountId(null);
              setEditDraft(null);
            }}
          >
            <form
              onClick={(e) => e.stopPropagation()}
              onSubmit={(e) => {
                e.preventDefault();
                const rawTag = editDraft.tagNumber.trim();
                let nextTag: number | undefined = undefined;
                if (rawTag !== '') {
                  const parsed = Math.floor(Number(rawTag));
                  if (!Number.isFinite(parsed) || parsed < 1) {
                    setEditError('Le numéro doit être un entier positif.');
                    return;
                  }
                  const duplicate = mounts.find(
                    (other) => other.id !== target.id && other.tagNumber === parsed
                  );
                  if (duplicate) {
                    setEditError(`Le numéro #${parsed} est déjà utilisé par une autre monture.`);
                    return;
                  }
                  nextTag = parsed;
                }
                const nextCode = editDef ? buildCode(editDef, editDraft.sex) : target.code;
                const isWildNext = !editDraft.p1DefId && !editDraft.p2DefId;
                onUpdateMount(target.id, {
                  tagNumber: nextTag,
                  defId: editDraft.defId,
                  sex: editDraft.sex,
                  state: inEnclos ? target.state : editDraft.state,
                  code: nextCode,
                  note: editDraft.note.trim() || undefined,
                  isWild: isWildNext,
                  p1DefId: editDraft.p1DefId || undefined,
                  p2DefId: editDraft.p2DefId || undefined,
                });
                setEditingMountId(null);
                setEditDraft(null);
              }}
              className="app-card w-full max-w-md space-y-4 rounded-2xl p-5 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Pencil className="h-4 w-4" style={{ color: 'var(--sp-text)' }} />
                  <h3 className="text-sm font-bold">Modifier la monture</h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingMountId(null);
                    setEditDraft(null);
                  }}
                  className="cursor-pointer rounded-lg p-1 opacity-70 hover:opacity-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {editError && (
                <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-400">
                  {editError}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                    Numéro (nom)
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min={1}
                      value={editDraft.tagNumber}
                      onChange={(e) => {
                        setEditError(null);
                        setEditDraft({ ...editDraft, tagNumber: e.target.value });
                      }}
                      placeholder="Ex: 12"
                      className="app-input w-full rounded-lg px-3 py-2 font-mono text-xs"
                    />
                    <button
                      type="button"
                      disabled={nextTagNumbers.length === 0}
                      onClick={() => {
                        setEditError(null);
                        setEditDraft({ ...editDraft, tagNumber: String(nextTagNumbers[0]) });
                      }}
                      title={`Appliquer le prochain numéro disponible (#${nextTagNumbers[0] ?? 1})`}
                      className="app-chip inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg px-2 py-2 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Hash className="h-3.5 w-3.5" />
                      {nextTagNumbers[0] ?? '—'}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                    Sexe
                  </label>
                  <select
                    value={editDraft.sex}
                    onChange={(e) => setEditDraft({ ...editDraft, sex: e.target.value as Sex })}
                    className="app-input w-full rounded-lg px-3 py-2 text-xs"
                  >
                    <option value="M">Mâle</option>
                    <option value="F">Femelle</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                  Type / Variété
                </label>
                <button
                  type="button"
                  onClick={() => setPickerTarget('edit-variety')}
                  className="app-input flex w-full cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-left text-xs"
                >
                  <span className="flex items-center gap-2 font-medium">
                    <MountAvatar species={species} name={editDef?.name ?? editDraft.defId} size="xs" />
                    <span>{editDef?.name ?? editDraft.defId}</span>
                    {editDef && <GenBadge gen={editDef.gen} />}
                  </span>
                  <span style={{ color: 'var(--text-faint)' }}>Changer</span>
                </button>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                  État de fertilité
                </label>
                <select
                  disabled={inEnclos}
                  value={editDraft.state}
                  onChange={(e) => setEditDraft({ ...editDraft, state: e.target.value as FertilityState })}
                  className="app-input w-full rounded-lg px-3 py-2 text-xs disabled:opacity-60"
                >
                  <option value="fertile">Fertile</option>
                  <option value="feconde">Féconde</option>
                  <option value="sterile">Stérile</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                  Parents (optionnel — vide = Sauvage)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPickerTarget('edit-p1')}
                    className="app-input flex cursor-pointer items-center gap-1.5 truncate rounded-lg px-2.5 py-2 text-left text-xs"
                  >
                    <span className="truncate">{editP1Def ? editP1Def.name : 'P1 : Sauvage'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPickerTarget('edit-p2')}
                    className="app-input flex cursor-pointer items-center gap-1.5 truncate rounded-lg px-2.5 py-2 text-left text-xs"
                  >
                    <span className="truncate">{editP2Def ? editP2Def.name : 'P2 : Sauvage'}</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                  Note
                </label>
                <input
                  type="text"
                  value={editDraft.note}
                  onChange={(e) => setEditDraft({ ...editDraft, note: e.target.value })}
                  placeholder="Ex: Reproductrice, Caméléone…"
                  className="app-input w-full rounded-lg px-3 py-2 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setEditingMountId(null);
                    setEditDraft(null);
                  }}
                  className="app-chip cursor-pointer rounded-lg px-3.5 py-2 text-xs font-medium"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="app-btn-primary inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-4 py-2 text-xs"
                >
                  Enregistrer
                </button>
              </div>
            </form>
          </div>
        );
      })()}

      {/* Visual Catalog Picker Modal */}
      <CatalogPickerModal
        open={pickerTarget !== null}
        title={
          pickerTarget === 'variety' || pickerTarget === 'edit-variety'
            ? 'Choisir une variété'
            : pickerTarget === 'p1' || pickerTarget === 'edit-p1'
              ? 'Choisir le Parent 1'
              : 'Choisir le Parent 2'
        }
        species={species}
        catalog={catalog}
        selectedDefId={
          pickerTarget === 'variety'
            ? pickedDefId
            : pickerTarget === 'p1'
              ? p1DefId
              : pickerTarget === 'p2'
                ? p2DefId
                : pickerTarget === 'edit-variety'
                  ? (editDraft?.defId ?? '')
                  : pickerTarget === 'edit-p1'
                    ? (editDraft?.p1DefId ?? '')
                    : (editDraft?.p2DefId ?? '')
        }
        allowEmpty={pickerTarget !== 'variety' && pickerTarget !== 'edit-variety'}
        onSelect={(defId) => {
          if (pickerTarget === 'variety') setPickedDefId(defId);
          else if (pickerTarget === 'p1') setP1DefId(defId);
          else if (pickerTarget === 'p2') setP2DefId(defId);
          else if (pickerTarget === 'edit-variety' && editDraft) {
            setEditDraft({ ...editDraft, defId });
          } else if (pickerTarget === 'edit-p1' && editDraft) {
            setEditDraft({ ...editDraft, p1DefId: defId });
          } else if (pickerTarget === 'edit-p2' && editDraft) {
            setEditDraft({ ...editDraft, p2DefId: defId });
          }
        }}
        onClose={() => setPickerTarget(null)}
      />

      <NextTagNumbersBanner numbers={nextTagNumbers} />
    </div>
  );
}

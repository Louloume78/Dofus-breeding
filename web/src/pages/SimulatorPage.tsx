import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, HeartHandshake, PlusCircle, Sparkles } from 'lucide-react';
import type {
  BreedingEvent,
  MountDefinition,
  MountInstance,
  Sex,
  Species,
} from '../core/types';
import type { ViewMode } from '../core/uiPrefs';
import { formatMountRef } from '../core/codes';
import { simulateBreeding } from '../core/genetics';
import { buildBreedInputFromInstance } from '../core/optimizer';
import { AncestorTree } from '../components/AncestorTree';
import { GenBadge, SexBadge, StatePill } from '../components/MountBadge';
import { MountAvatar } from '../components/MountAvatar';
import { CatalogPickerModal, StockPickerModal } from '../components/MountPickerModal';
import { Switch } from '../components/ui/Switch';

interface Props {
  species: Species;
  catalog: MountDefinition[];
  mounts: MountInstance[];
  viewMode: ViewMode;
  preselectedPair?: { maleId: string; femaleId: string } | null;
  onClearPreselect?: () => void;
  onRecordBreeding: (
    species: Species,
    p1: MountInstance,
    p2: MountInstance,
    babyDefId: string,
    babySex: Sex
  ) => { event: BreedingEvent; baby: MountInstance } | null;
  onAddExtraBaby: (eventId: string, babyDefId: string, babySex: Sex) => MountInstance | null;
}

type SandboxPickerSlot = 'p1' | 'gp1a' | 'gp1b' | 'p2' | 'gp2a' | 'gp2b' | 'extra';

export function SimulatorPage({
  species,
  catalog,
  mounts,
  viewMode,
  preselectedPair,
  onClearPreselect,
  onRecordBreeding,
  onAddExtraBaby,
}: Props) {
  const byDefId = useMemo(() => new Map(catalog.map((d) => [d.id, d])), [catalog]);
  const byInstId = useMemo(() => new Map(mounts.map((m) => [m.id, m])), [mounts]);

  const [mode, setMode] = useState<'stock' | 'sandbox'>('stock');
  const [includeFertile, setIncludeFertile] = useState(true);

  // Stock mode
  const [maleId, setMaleId] = useState('');
  const [femaleId, setFemaleId] = useState('');
  const [stockPickerSide, setStockPickerSide] = useState<null | 'M' | 'F'>(null);

  // Sandbox mode
  const [sbP1, setSbP1] = useState(catalog[0]?.id ?? '');
  const [sbGp1a, setSbGp1a] = useState('');
  const [sbGp1b, setSbGp1b] = useState('');
  const [sbP2, setSbP2] = useState(catalog[1]?.id ?? catalog[0]?.id ?? '');
  const [sbGp2a, setSbGp2a] = useState('');
  const [sbGp2b, setSbGp2b] = useState('');
  const [catalogPickerSlot, setCatalogPickerSlot] = useState<SandboxPickerSlot | null>(null);

  // Breed confirmation state
  const [babyDefId, setBabyDefId] = useState('');
  const [babySex, setBabySex] = useState<Sex>('M');
  const [lastEvent, setLastEvent] = useState<{
    event: BreedingEvent;
    babyName: string;
    extraAdded: boolean;
    extraBabyName?: string;
  } | null>(null);
  const [extraDefId, setExtraDefId] = useState('');
  const [extraSex, setExtraSex] = useState<Sex>('F');

  useEffect(() => {
    if (!byDefId.has(sbP1) && catalog[0]) setSbP1(catalog[0].id);
    if (!byDefId.has(sbP2) && catalog[0]) setSbP2(catalog[1]?.id ?? catalog[0].id);
  }, [byDefId, catalog, sbP1, sbP2]);

  useEffect(() => {
    if (preselectedPair) {
      setMode('stock');
      setMaleId(preselectedPair.maleId);
      setFemaleId(preselectedPair.femaleId);
      onClearPreselect?.();
    }
  }, [preselectedPair, onClearPreselect]);

  const eligibleMales = useMemo(
    () =>
      mounts.filter(
        (m) =>
          m.sex === 'M' &&
          (m.state === 'feconde' || (includeFertile && m.state === 'fertile'))
      ),
    [mounts, includeFertile]
  );

  const eligibleFemales = useMemo(
    () =>
      mounts.filter(
        (m) =>
          m.sex === 'F' &&
          (m.state === 'feconde' || (includeFertile && m.state === 'fertile'))
      ),
    [mounts, includeFertile]
  );

  const selectedMale = maleId ? byInstId.get(maleId) : undefined;
  const selectedFemale = femaleId ? byInstId.get(femaleId) : undefined;
  const selectedMaleDef = selectedMale ? byDefId.get(selectedMale.defId) : undefined;
  const selectedFemaleDef = selectedFemale ? byDefId.get(selectedFemale.defId) : undefined;

  const result = useMemo(() => {
    if (mode === 'stock') {
      if (!selectedMale || !selectedFemale) return null;
      return simulateBreeding(
        buildBreedInputFromInstance(selectedMale, byInstId),
        buildBreedInputFromInstance(selectedFemale, byInstId),
        catalog
      );
    }
    if (!sbP1 || !sbP2) return null;
    return simulateBreeding(
      {
        defId: sbP1,
        gpDefIds: sbGp1a || sbGp1b ? [sbGp1a || undefined, sbGp1b || undefined] : undefined,
      },
      {
        defId: sbP2,
        gpDefIds: sbGp2a || sbGp2b ? [sbGp2a || undefined, sbGp2b || undefined] : undefined,
      },
      catalog
    );
  }, [mode, selectedMale, selectedFemale, byInstId, catalog, sbP1, sbGp1a, sbGp1b, sbP2, sbGp2a, sbGp2b]);

  const targetOutcomes = useMemo(
    () => result?.outcomes.filter((o) => o.isTarget) ?? [],
    [result]
  );
  const otherOutcomes = useMemo(
    () => result?.outcomes.filter((o) => !o.isTarget) ?? [],
    [result]
  );

  useEffect(() => {
    if (result && result.outcomes.length > 0) {
      setBabyDefId((prev) =>
        result.outcomes.some((o) => o.defId === prev) ? prev : result.outcomes[0].defId
      );
      setExtraDefId((prev) =>
        result.outcomes.some((o) => o.defId === prev) ? prev : result.outcomes[0].defId
      );
    }
  }, [result]);

  function handleBreed() {
    if (!selectedMale || !selectedFemale || !babyDefId) return;
    const res = onRecordBreeding(species, selectedMale, selectedFemale, babyDefId, babySex);
    if (res) {
      const def = byDefId.get(babyDefId);
      setLastEvent({
        event: res.event,
        babyName: `${formatMountRef(res.baby)} (${def?.name ?? babyDefId})`,
        extraAdded: false,
      });
      setMaleId('');
      setFemaleId('');
    }
  }

  function handleAddExtra() {
    if (!lastEvent || !extraDefId) return;
    const baby = onAddExtraBaby(lastEvent.event.id, extraDefId, extraSex);
    const def = byDefId.get(extraDefId);
    setLastEvent({
      ...lastEvent,
      extraAdded: true,
      extraBabyName: baby ? `${formatMountRef(baby)} (${def?.name ?? extraDefId})` : undefined,
    });
  }

  const chosenBabyDef = byDefId.get(babyDefId);
  const extraBabyDef = byDefId.get(extraDefId);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Simulateur de croisement</h1>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            Arbre 6 ancêtres · base <strong style={{ color: 'var(--sp-text)' }}>30,30 %</strong> génération cible · clique une barre de résultat pour la présélectionner.
          </p>
        </div>
        <div
          className="inline-flex rounded-xl border p-1 text-xs"
          style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
        >
          <button
            type="button"
            onClick={() => setMode('stock')}
            className="cursor-pointer rounded-lg px-3 py-1.5 font-semibold transition"
            style={
              mode === 'stock'
                ? { backgroundColor: 'var(--sp)', color: 'var(--sp-ink)' }
                : { color: 'var(--text-muted)' }
            }
          >
            Depuis le stock
          </button>
          <button
            type="button"
            onClick={() => setMode('sandbox')}
            className="cursor-pointer rounded-lg px-3 py-1.5 font-semibold transition"
            style={
              mode === 'sandbox'
                ? { backgroundColor: 'var(--sp)', color: 'var(--sp-ink)' }
                : { color: 'var(--text-muted)' }
            }
          >
            Bac à sable
          </button>
        </div>
      </div>

      {/* Parent Selection */}
      {mode === 'stock' ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-faint)' }}>
              Couple sélectionné
            </span>
            <Switch
              checked={includeFertile}
              onChange={setIncludeFertile}
              label="Inclure les Fertiles"
            />
          </div>

          {viewMode === 'visual' ? (
            <div className="grid grid-cols-1 items-center gap-4 md:grid-cols-7">
              <button
                type="button"
                onClick={() => setStockPickerSide('M')}
                className="app-card cursor-pointer rounded-2xl p-4 text-left transition hover:opacity-95 md:col-span-3"
                style={{ borderColor: selectedMale ? 'var(--sp-border)' : 'var(--border)' }}
              >
                <div
                  className="mb-2 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider"
                  style={{ color: 'var(--sex-m-fg)' }}
                >
                  <span>M · Mâle ({eligibleMales.length} dispos)</span>
                  <span className="app-soft rounded-md px-2 py-0.5 text-[10px] font-medium normal-case" style={{ color: 'var(--text-muted)' }}>
                    Changer
                  </span>
                </div>
                {selectedMale && selectedMaleDef ? (
                  <div className="flex items-center gap-3">
                    <MountAvatar species={species} name={selectedMaleDef.name} size="xl" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-bold">{selectedMaleDef.name}</div>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <GenBadge gen={selectedMaleDef.gen} />
                        <span className="font-mono text-xs" style={{ color: 'var(--text-faint)' }} title={`GNNS : ${selectedMale.code}`}>
                          {formatMountRef(selectedMale)}
                        </span>
                        <StatePill state={selectedMale.state} />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="py-3 text-xs" style={{ color: 'var(--text-faint)' }}>
                    Cliquer pour choisir un mâle dans ton stock…
                  </div>
                )}
              </button>

              <div className="flex justify-center md:col-span-1">
                <div
                  className="flex h-10 w-10 items-center justify-center rounded-full border text-lg font-bold"
                  style={{
                    backgroundColor: 'var(--sp-soft)',
                    borderColor: 'var(--sp-border)',
                    color: 'var(--sp-text)',
                  }}
                >
                  ×
                </div>
              </div>

              <button
                type="button"
                onClick={() => setStockPickerSide('F')}
                className="app-card cursor-pointer rounded-2xl p-4 text-left transition hover:opacity-95 md:col-span-3"
                style={{ borderColor: selectedFemale ? 'var(--sp-border)' : 'var(--border)' }}
              >
                <div
                  className="mb-2 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider"
                  style={{ color: 'var(--sex-f-fg)' }}
                >
                  <span>F · Femelle ({eligibleFemales.length} dispos)</span>
                  <span className="app-soft rounded-md px-2 py-0.5 text-[10px] font-medium normal-case" style={{ color: 'var(--text-muted)' }}>
                    Changer
                  </span>
                </div>
                {selectedFemale && selectedFemaleDef ? (
                  <div className="flex items-center gap-3">
                    <MountAvatar species={species} name={selectedFemaleDef.name} size="xl" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-bold">{selectedFemaleDef.name}</div>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <GenBadge gen={selectedFemaleDef.gen} />
                        <span className="font-mono text-xs" style={{ color: 'var(--text-faint)' }} title={`GNNS : ${selectedFemale.code}`}>
                          {formatMountRef(selectedFemale)}
                        </span>
                        <StatePill state={selectedFemale.state} />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="py-3 text-xs" style={{ color: 'var(--text-faint)' }}>
                    Cliquer pour choisir une femelle dans ton stock…
                  </div>
                )}
              </button>
            </div>
          ) : (
            <div className="app-card grid grid-cols-1 gap-4 rounded-xl p-4 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold" style={{ color: 'var(--sex-m-fg)' }}>
                  M · Mâle ({eligibleMales.length})
                </label>
                <select
                  value={maleId}
                  onChange={(e) => setMaleId(e.target.value)}
                  className="app-input w-full rounded-lg px-3 py-2 text-sm"
                >
                  <option value="">-- Sélectionner un mâle --</option>
                  {eligibleMales.map((m) => {
                    const d = byDefId.get(m.defId);
                    return (
                      <option key={m.id} value={m.id}>
                        {formatMountRef(m)} · G{d?.gen ?? '?'} {d?.name ?? m.defId} ({m.state})
                      </option>
                    );
                  })}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold" style={{ color: 'var(--sex-f-fg)' }}>
                  F · Femelle ({eligibleFemales.length})
                </label>
                <select
                  value={femaleId}
                  onChange={(e) => setFemaleId(e.target.value)}
                  className="app-input w-full rounded-lg px-3 py-2 text-sm"
                >
                  <option value="">-- Sélectionner une femelle --</option>
                  {eligibleFemales.map((m) => {
                    const d = byDefId.get(m.defId);
                    return (
                      <option key={m.id} value={m.id}>
                        {formatMountRef(m)} · G{d?.gen ?? '?'} {d?.name ?? m.defId} ({m.state})
                      </option>
                    );
                  })}
                </select>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {(
            [
              {
                title: 'M · Parent 1 (et ses parents)',
                pSlot: 'p1' as SandboxPickerSlot,
                g1Slot: 'gp1a' as SandboxPickerSlot,
                g2Slot: 'gp1b' as SandboxPickerSlot,
                pId: sbP1,
                g1Id: sbGp1a,
                g2Id: sbGp1b,
                color: 'var(--sex-m-fg)',
              },
              {
                title: 'F · Parent 2 (et ses parents)',
                pSlot: 'p2' as SandboxPickerSlot,
                g1Slot: 'gp2a' as SandboxPickerSlot,
                g2Slot: 'gp2b' as SandboxPickerSlot,
                pId: sbP2,
                g1Id: sbGp2a,
                g2Id: sbGp2b,
                color: 'var(--sex-f-fg)',
              },
            ] as const
          ).map((side) => {
            const pDef = byDefId.get(side.pId);
            const g1Def = side.g1Id ? byDefId.get(side.g1Id) : undefined;
            const g2Def = side.g2Id ? byDefId.get(side.g2Id) : undefined;
            return (
              <div key={side.title} className="app-card space-y-3 rounded-2xl p-4">
                <div className="text-xs font-bold uppercase tracking-wider" style={{ color: side.color }}>
                  {side.title}
                </div>
                <button
                  type="button"
                  onClick={() => setCatalogPickerSlot(side.pSlot)}
                  className="app-soft flex w-full cursor-pointer items-center gap-3 rounded-xl p-2.5 text-left transition hover:opacity-90"
                >
                  {pDef && <MountAvatar species={species} name={pDef.name} size="md" />}
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-bold">{pDef?.name ?? 'Choisir…'}</div>
                    {pDef && <GenBadge gen={pDef.gen} />}
                  </div>
                </button>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { label: 'GP1', def: g1Def, slot: side.g1Slot },
                    { label: 'GP2', def: g2Def, slot: side.g2Slot },
                  ].map((gp) => (
                    <button
                      key={gp.label}
                      type="button"
                      onClick={() => setCatalogPickerSlot(gp.slot)}
                      className="app-soft flex cursor-pointer items-center gap-2 rounded-xl p-2 text-left text-xs transition hover:opacity-90"
                    >
                      {gp.def && <MountAvatar species={species} name={gp.def.name} size="xs" />}
                      <div className="min-w-0 flex-1">
                        <div className="text-[10px]" style={{ color: 'var(--text-faint)' }}>
                          {gp.label}
                        </div>
                        <div className="truncate font-semibold">{gp.def?.name ?? 'Recette auto'}</div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Last Breeding Event */}
      {lastEvent && (
        <div
          className="space-y-3 rounded-2xl border p-4"
          style={{
            backgroundColor: 'var(--state-feconde-bg)',
            borderColor: 'var(--state-feconde-bd)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-medium" style={{ color: 'var(--state-feconde-fg)' }}>
              <CheckCircle2 className="h-4 w-4" />
              Accouplement enregistré — bébé créé : <strong>{lastEvent.babyName}</strong> (parents passés en Stérile).
            </div>
            <button
              type="button"
              onClick={() => setLastEvent(null)}
              className="cursor-pointer text-xs opacity-75 hover:opacity-100"
            >
              Fermer
            </button>
          </div>
          {!lastEvent.extraAdded ? (
            <div
              className="flex flex-wrap items-center gap-2 border-t pt-3"
              style={{ borderColor: 'var(--state-feconde-bd)' }}
            >
              <span className="text-xs font-medium">Capacité Reproductrice (2ᵉ bébé) :</span>
              <button
                type="button"
                onClick={() => setCatalogPickerSlot('extra')}
                className="app-card inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold"
              >
                {extraBabyDef && <MountAvatar species={species} name={extraBabyDef.name} size="xs" />}
                <span>{extraBabyDef?.name ?? 'Choisir…'}</span>
              </button>
              <div
                className="inline-flex overflow-hidden rounded-lg border"
                style={{ borderColor: 'var(--border-strong)' }}
              >
                {(['M', 'F'] as Sex[]).map((sx) => {
                  const active = extraSex === sx;
                  return (
                    <button
                      key={sx}
                      type="button"
                      onClick={() => setExtraSex(sx)}
                      className="cursor-pointer px-2.5 py-1 text-xs font-bold transition"
                      style={
                        active
                          ? sx === 'M'
                            ? { backgroundColor: '#2563eb', color: '#ffffff' }
                            : { backgroundColor: '#db2777', color: '#ffffff' }
                          : { backgroundColor: 'var(--surface-2)', color: 'var(--text-muted)' }
                      }
                    >
                      {sx === 'M' ? 'M' : 'F'}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={handleAddExtra}
                className="app-btn-primary inline-flex cursor-pointer items-center gap-1 rounded-lg px-3 py-1 text-xs"
              >
                <PlusCircle className="h-3.5 w-3.5" />
                Ajouter 2ᵉ bébé
              </button>
            </div>
          ) : (
            <div className="text-xs font-semibold" style={{ color: 'var(--state-feconde-fg)' }}>
              {lastEvent.extraBabyName
                ? <>2ᵉ bébé ajouté : <strong>{lastEvent.extraBabyName}</strong> ✓</>
                : '2ᵉ bébé ajouté au stock ✓'}
            </div>
          )}
        </div>
      )}

      {/* Results */}
      {result && (
        <div className="space-y-5">
          <AncestorTree species={species} tree={result.resolvedTree} />

          {/* Target vs Other (clickable bars!) */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="app-card rounded-2xl p-4" style={{ borderColor: 'var(--sp-border)' }}>
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4" style={{ color: 'var(--sp)' }} />
                  <h3 className="text-sm font-bold">Génération cible (G{result.targetGen})</h3>
                </div>
                <span
                  className="rounded-full px-2.5 py-0.5 font-mono text-xs font-bold"
                  style={{ backgroundColor: 'var(--sp-soft)', color: 'var(--sp-text)' }}
                >
                  {result.targetTotalPct.toFixed(2).replace('.', ',')} %
                </span>
              </div>
              <div className="space-y-2">
                {targetOutcomes.map((o) => {
                  const selected = babyDefId === o.defId;
                  return (
                    <button
                      key={o.defId}
                      type="button"
                      onClick={() => setBabyDefId(o.defId)}
                      className="w-full cursor-pointer rounded-xl border p-2.5 text-left transition"
                      style={{
                        backgroundColor: selected ? 'var(--sp-soft)' : 'var(--surface-2)',
                        borderColor: selected ? 'var(--sp)' : 'var(--border)',
                      }}
                    >
                      <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                        <div className="flex min-w-0 items-center gap-2">
                          <MountAvatar species={species} name={o.name} size="sm" />
                          <GenBadge gen={o.gen} />
                          <span className="truncate font-semibold">{o.name}</span>
                        </div>
                        <span className="font-mono font-bold tabular-nums" style={{ color: 'var(--sp-text)' }}>
                          {o.probability.toFixed(2).replace('.', ',')} %
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full" style={{ backgroundColor: 'var(--bg)' }}>
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${Math.min(100, o.probability)}%`, backgroundColor: 'var(--sp)' }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="app-card rounded-2xl p-4">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-bold">Autres issues</h3>
                <span
                  className="app-soft rounded-full px-2.5 py-0.5 font-mono text-xs font-semibold"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {result.otherTotalPct.toFixed(2).replace('.', ',')} %
                </span>
              </div>
              <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                {otherOutcomes.length === 0 ? (
                  <p className="text-xs" style={{ color: 'var(--text-faint)' }}>
                    Aucune autre issue possible.
                  </p>
                ) : (
                  otherOutcomes.map((o) => {
                    const selected = babyDefId === o.defId;
                    return (
                      <button
                        key={o.defId}
                        type="button"
                        onClick={() => setBabyDefId(o.defId)}
                        className="w-full cursor-pointer rounded-xl border p-2 text-left transition"
                        style={{
                          backgroundColor: selected ? 'var(--sp-soft)' : 'var(--surface-2)',
                          borderColor: selected ? 'var(--sp)' : 'var(--border)',
                        }}
                      >
                        <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                          <div className="flex min-w-0 items-center gap-2">
                            <MountAvatar species={species} name={o.name} size="xs" />
                            <GenBadge gen={o.gen} />
                            <span className="truncate font-medium">{o.name}</span>
                          </div>
                          <span className="font-mono tabular-nums" style={{ color: 'var(--text-muted)' }}>
                            {o.probability.toFixed(2).replace('.', ',')} %
                          </span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full" style={{ backgroundColor: 'var(--bg)' }}>
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${Math.min(100, o.probability)}%`,
                              backgroundColor: 'var(--text-faint)',
                            }}
                          />
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* Execute Breed (stock mode) */}
          {mode === 'stock' && selectedMale && selectedFemale && (
            <div className="app-card rounded-2xl p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  {chosenBabyDef && <MountAvatar species={species} name={chosenBabyDef.name} size="md" />}
                  <div>
                    <div className="text-[11px]" style={{ color: 'var(--text-faint)' }}>
                      Bébé sélectionné (clique une barre ci-dessus pour changer)
                    </div>
                    <div className="flex items-center gap-2 text-sm font-bold">
                      {chosenBabyDef && <GenBadge gen={chosenBabyDef.gen} />}
                      <span>{chosenBabyDef?.name ?? '—'}</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex overflow-hidden rounded-lg border" style={{ borderColor: 'var(--border)' }}>
                    {(['M', 'F'] as Sex[]).map((sx) => (
                      <button
                        key={sx}
                        type="button"
                        onClick={() => setBabySex(sx)}
                        className="cursor-pointer px-3 py-1.5 text-xs font-semibold transition"
                        style={
                          babySex === sx
                            ? sx === 'M'
                              ? { backgroundColor: 'var(--sex-m-bg)', color: 'var(--sex-m-fg)' }
                              : { backgroundColor: 'var(--sex-f-bg)', color: 'var(--sex-f-fg)' }
                            : { color: 'var(--text-faint)' }
                        }
                      >
                        <SexBadge sex={sx} compact />
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={handleBreed}
                    className="app-btn-primary inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs"
                  >
                    <HeartHandshake className="h-4 w-4" />
                    Valider l'accouplement
                  </button>
                </div>
              </div>
              <p className="mt-2 text-xs" style={{ color: 'var(--text-faint)' }}>
                Les deux parents ({formatMountRef(selectedMale)} et {formatMountRef(selectedFemale)}) passeront automatiquement en{' '}
                <strong>Stérile</strong>.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Visual Stock Picker Modal */}
      <StockPickerModal
        open={stockPickerSide !== null}
        title={stockPickerSide === 'M' ? 'Choisir le Parent 1 (M · Mâle)' : 'Choisir le Parent 2 (F · Femelle)'}
        species={species}
        mounts={stockPickerSide === 'M' ? eligibleMales : eligibleFemales}
        byDefId={byDefId}
        selectedId={stockPickerSide === 'M' ? maleId : femaleId}
        onSelect={(id) => {
          if (stockPickerSide === 'M') setMaleId(id);
          else setFemaleId(id);
        }}
        onClose={() => setStockPickerSide(null)}
      />

      {/* Visual Catalog Picker Modal (Sandbox & Extra Baby) */}
      <CatalogPickerModal
        open={catalogPickerSlot !== null}
        title={
          catalogPickerSlot === 'extra'
            ? 'Choisir le 2ᵉ bébé (Reproductrice)'
            : catalogPickerSlot === 'p1'
              ? 'Choisir Parent 1'
              : catalogPickerSlot === 'p2'
                ? 'Choisir Parent 2'
                : 'Choisir un grand-parent'
        }
        species={species}
        catalog={catalog}
        allowEmpty={
          catalogPickerSlot === 'gp1a' ||
          catalogPickerSlot === 'gp1b' ||
          catalogPickerSlot === 'gp2a' ||
          catalogPickerSlot === 'gp2b'
        }
        selectedDefId={
          catalogPickerSlot === 'p1'
            ? sbP1
            : catalogPickerSlot === 'p2'
              ? sbP2
              : catalogPickerSlot === 'gp1a'
                ? sbGp1a
                : catalogPickerSlot === 'gp1b'
                  ? sbGp1b
                  : catalogPickerSlot === 'gp2a'
                    ? sbGp2a
                    : catalogPickerSlot === 'gp2b'
                      ? sbGp2b
                      : extraDefId
        }
        onSelect={(defId) => {
          if (catalogPickerSlot === 'p1') setSbP1(defId);
          else if (catalogPickerSlot === 'p2') setSbP2(defId);
          else if (catalogPickerSlot === 'gp1a') setSbGp1a(defId);
          else if (catalogPickerSlot === 'gp1b') setSbGp1b(defId);
          else if (catalogPickerSlot === 'gp2a') setSbGp2a(defId);
          else if (catalogPickerSlot === 'gp2b') setSbGp2b(defId);
          else if (catalogPickerSlot === 'extra') setExtraDefId(defId);
        }}
        onClose={() => setCatalogPickerSlot(null)}
      />
    </div>
  );
}

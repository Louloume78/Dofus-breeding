import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, HeartHandshake, PlusCircle, Sparkles } from 'lucide-react';
import type {
  BreedingEvent,
  MountDefinition,
  MountInstance,
  Sex,
  Species,
} from '../core/types';
import { simulateBreeding } from '../core/genetics';
import { buildBreedInputFromInstance } from '../core/optimizer';
import { AncestorTree } from '../components/AncestorTree';
import { GenBadge, StatePill } from '../components/MountBadge';

interface Props {
  species: Species;
  catalog: MountDefinition[];
  mounts: MountInstance[];
  preselectedPair?: { maleId: string; femaleId: string } | null;
  onClearPreselect?: () => void;
  onRecordBreeding: (
    species: Species,
    p1: MountInstance,
    p2: MountInstance,
    babyDefId: string,
    babySex: Sex
  ) => { event: BreedingEvent; baby: MountInstance } | null;
  onAddExtraBaby: (eventId: string, babyDefId: string, babySex: Sex) => void;
}

export function SimulatorPage({
  species,
  catalog,
  mounts,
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

  // Sandbox mode
  const [sbP1, setSbP1] = useState(catalog[0]?.id ?? '');
  const [sbGp1a, setSbGp1a] = useState('');
  const [sbGp1b, setSbGp1b] = useState('');
  const [sbP2, setSbP2] = useState(catalog[1]?.id ?? catalog[0]?.id ?? '');
  const [sbGp2a, setSbGp2a] = useState('');
  const [sbGp2b, setSbGp2b] = useState('');

  // Breed confirmation state
  const [babyDefId, setBabyDefId] = useState('');
  const [babySex, setBabySex] = useState<Sex>('M');
  const [lastEvent, setLastEvent] = useState<{ event: BreedingEvent; babyName: string; extraAdded: boolean } | null>(null);
  const [extraDefId, setExtraDefId] = useState('');
  const [extraSex, setExtraSex] = useState<Sex>('F');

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
        babyName: `${res.baby.code} (${def?.name ?? babyDefId})`,
        extraAdded: false,
      });
      setMaleId('');
      setFemaleId('');
    }
  }

  function handleAddExtra() {
    if (!lastEvent || !extraDefId) return;
    onAddExtraBaby(lastEvent.event.id, extraDefId, extraSex);
    setLastEvent({ ...lastEvent, extraAdded: true });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Simulateur de croisement</h1>
          <p className="text-sm text-slate-400">
            Arbre 6 ancêtres · Montures supposées niv. 1 (<strong className="text-amber-300">30,30 %</strong> génération cible) · Règle 2-pour-1
          </p>
        </div>
        <div className="inline-flex rounded-lg border border-slate-700 bg-slate-900 p-1 text-xs">
          <button
            type="button"
            onClick={() => setMode('stock')}
            className={`rounded-md px-3 py-1.5 font-medium transition ${
              mode === 'stock' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:text-white'
            }`}
          >
            Depuis le stock
          </button>
          <button
            type="button"
            onClick={() => setMode('sandbox')}
            className={`rounded-md px-3 py-1.5 font-medium transition ${
              mode === 'sandbox' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:text-white'
            }`}
          >
            Bac à sable
          </button>
        </div>
      </div>

      {/* Selection */}
      {mode === 'stock' ? (
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-200">Choisir un couple</h2>
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-300">
              <input
                type="checkbox"
                checked={includeFertile}
                onChange={(e) => setIncludeFertile(e.target.checked)}
                className="h-4 w-4 rounded border-slate-600 accent-amber-500"
              />
              Inclure les Fertiles (pas seulement Fécondes)
            </label>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-indigo-300">
                ♂ Mâle ({eligibleMales.length} dispos)
              </label>
              <select
                value={maleId}
                onChange={(e) => setMaleId(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-400 focus:outline-none"
              >
                <option value="">-- Sélectionner un mâle --</option>
                {eligibleMales.map((m) => {
                  const d = byDefId.get(m.defId);
                  return (
                    <option key={m.id} value={m.id}>
                      {m.code} · G{d?.gen ?? '?'} {d?.name ?? m.defId} ({m.state})
                    </option>
                  );
                })}
              </select>
              {selectedMale && (
                <div className="mt-2 flex items-center gap-2">
                  <StatePill state={selectedMale.state} />
                  <span className="text-xs text-slate-400">{selectedMale.note}</span>
                </div>
              )}
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-pink-300">
                ♀ Femelle ({eligibleFemales.length} dispos)
              </label>
              <select
                value={femaleId}
                onChange={(e) => setFemaleId(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-pink-400 focus:outline-none"
              >
                <option value="">-- Sélectionner une femelle --</option>
                {eligibleFemales.map((m) => {
                  const d = byDefId.get(m.defId);
                  return (
                    <option key={m.id} value={m.id}>
                      {m.code} · G{d?.gen ?? '?'} {d?.name ?? m.defId} ({m.state})
                    </option>
                  );
                })}
              </select>
              {selectedFemale && (
                <div className="mt-2 flex items-center gap-2">
                  <StatePill state={selectedFemale.state} />
                  <span className="text-xs text-slate-400">{selectedFemale.note}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {[
            {
              title: '♂ Parent 1 (et ses parents)',
              cls: 'border-indigo-500/30',
              p: sbP1,
              setP: setSbP1,
              g1: sbGp1a,
              setG1: setSbGp1a,
              g2: sbGp1b,
              setG2: setSbGp1b,
            },
            {
              title: '♀ Parent 2 (et ses parents)',
              cls: 'border-pink-500/30',
              p: sbP2,
              setP: setSbP2,
              g1: sbGp2a,
              setG1: setSbGp2a,
              g2: sbGp2b,
              setG2: setSbGp2b,
            },
          ].map((side) => (
            <div key={side.title} className={`rounded-xl border bg-slate-900/70 p-4 space-y-3 ${side.cls}`}>
              <h3 className="text-sm font-semibold text-slate-200">{side.title}</h3>
              <select
                value={side.p}
                onChange={(e) => side.setP(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              >
                {catalog.map((d) => (
                  <option key={d.id} value={d.id}>
                    G{d.gen} · {d.name}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={side.g1}
                  onChange={(e) => side.setG1(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-slate-200"
                >
                  <option value="">GP1 : sauvage/recette</option>
                  {catalog.map((d) => (
                    <option key={d.id} value={d.id}>
                      G{d.gen} · {d.name}
                    </option>
                  ))}
                </select>
                <select
                  value={side.g2}
                  onChange={(e) => side.setG2(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-slate-200"
                >
                  <option value="">GP2 : sauvage/recette</option>
                  {catalog.map((d) => (
                    <option key={d.id} value={d.id}>
                      G{d.gen} · {d.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Last Breeding Event (with manual 2nd baby option for Reproductrice) */}
      {lastEvent && (
        <div className="rounded-xl border border-emerald-500/35 bg-emerald-950/25 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-medium text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
              Accouplement enregistré — bébé créé : <code className="text-white">{lastEvent.babyName}</code> (parents passés en Stérile).
            </div>
            <button
              type="button"
              onClick={() => setLastEvent(null)}
              className="text-xs text-slate-400 hover:text-white"
            >
              Fermer
            </button>
          </div>
          {!lastEvent.extraAdded ? (
            <div className="flex flex-wrap items-center gap-2 border-t border-emerald-500/20 pt-3">
              <span className="text-xs text-slate-300">Cas capacité Reproductrice :</span>
              <select
                value={extraDefId}
                onChange={(e) => setExtraDefId(e.target.value)}
                className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-white"
              >
                {catalog.map((d) => (
                  <option key={d.id} value={d.id}>
                    G{d.gen} · {d.name}
                  </option>
                ))}
              </select>
              <select
                value={extraSex}
                onChange={(e) => setExtraSex(e.target.value as Sex)}
                className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-white"
              >
                <option value="M">Mâle</option>
                <option value="F">Femelle</option>
              </select>
              <button
                type="button"
                onClick={handleAddExtra}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-2.5 py-1 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
              >
                <PlusCircle className="h-3.5 w-3.5" />
                Ajouter un 2ᵉ bébé
              </button>
            </div>
          ) : (
            <div className="text-xs text-emerald-300">2ᵉ bébé ajouté au stock.</div>
          )}
        </div>
      )}

      {/* Results */}
      {result && (
        <div className="space-y-5">
          <AncestorTree tree={result.resolvedTree} />

          {/* Target vs Other */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-amber-500/40 bg-amber-950/15 p-4">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-amber-400" />
                  <h3 className="text-sm font-semibold text-amber-200">
                    Génération cible (G{result.targetGen})
                  </h3>
                </div>
                <span className="rounded-full bg-amber-500/20 px-2.5 py-0.5 text-xs font-bold text-amber-300">
                  {result.targetTotalPct.toFixed(2).replace('.', ',')} %
                </span>
              </div>
              <div className="space-y-2">
                {targetOutcomes.map((o) => (
                  <div key={o.defId} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <GenBadge gen={o.gen} />
                        <span className="font-medium text-white">{o.name}</span>
                      </div>
                      <span className="font-mono font-semibold text-amber-300">
                        {o.probability.toFixed(2).replace('.', ',')} %
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full rounded-full bg-amber-400"
                        style={{ width: `${Math.min(100, o.probability)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-200">Autres issues</h3>
                <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-xs font-semibold text-slate-300">
                  {result.otherTotalPct.toFixed(2).replace('.', ',')} %
                </span>
              </div>
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {otherOutcomes.length === 0 ? (
                  <p className="text-xs text-slate-500">Aucune autre issue possible.</p>
                ) : (
                  otherOutcomes.map((o) => (
                    <div key={o.defId} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <GenBadge gen={o.gen} />
                          <span className="text-slate-200">{o.name}</span>
                        </div>
                        <span className="font-mono text-slate-300">
                          {o.probability.toFixed(2).replace('.', ',')} %
                        </span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full rounded-full bg-slate-400"
                          style={{ width: `${Math.min(100, o.probability)}%` }}
                        />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Execute Breed (stock mode only) */}
          {mode === 'stock' && selectedMale && selectedFemale && (
            <div className="rounded-xl border border-slate-700 bg-slate-900 p-4">
              <div className="flex flex-wrap items-end gap-3">
                <div className="min-w-[220px] flex-1">
                  <label className="mb-1 block text-xs text-slate-400">
                    Bébé obtenu en jeu
                  </label>
                  <select
                    value={babyDefId}
                    onChange={(e) => setBabyDefId(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                  >
                    {result.outcomes.map((o) => (
                      <option key={o.defId} value={o.defId}>
                        G{o.gen} · {o.name} ({o.probability.toFixed(2).replace('.', ',')} %)
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-400">Sexe du bébé</label>
                  <select
                    value={babySex}
                    onChange={(e) => setBabySex(e.target.value as Sex)}
                    className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                  >
                    <option value="M">♂ Mâle</option>
                    <option value="F">♀ Femelle</option>
                  </select>
                </div>
                <button
                  type="button"
                  onClick={handleBreed}
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
                >
                  <HeartHandshake className="h-4 w-4" />
                  Valider l'accouplement
                </button>
              </div>
              <p className="mt-2 text-xs text-slate-400">
                Les deux parents ({selectedMale.code} et {selectedFemale.code}) passeront automatiquement en <strong>Stérile</strong>.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

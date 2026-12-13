import { useMemo, useState } from 'react';
import { History, PlusCircle, Undo2 } from 'lucide-react';
import type {
  BreedingEvent,
  MountDefinition,
  MountInstance,
  Sex,
  Species,
} from '../core/types';
import { GenBadge, SexBadge } from '../components/MountBadge';

interface Props {
  species: Species;
  catalog: MountDefinition[];
  mounts: MountInstance[];
  history: BreedingEvent[];
  onUndoEvent: (eventId: string) => void;
  onAddExtraBaby: (eventId: string, babyDefId: string, babySex: Sex) => void;
}

export function HistoryPage({
  species,
  catalog,
  mounts,
  history,
  onUndoEvent,
  onAddExtraBaby,
}: Props) {
  const byDefId = useMemo(() => new Map(catalog.map((d) => [d.id, d])), [catalog]);
  const byInstId = useMemo(() => new Map(mounts.map((m) => [m.id, m])), [mounts]);

  const [extraTarget, setExtraTarget] = useState<string | null>(null);
  const [extraDefId, setExtraDefId] = useState(catalog[0]?.id ?? '');
  const [extraSex, setExtraSex] = useState<Sex>('F');

  const events = useMemo(
    () => history.filter((h) => h.species === species),
    [history, species]
  );

  function handleConfirmExtra(eventId: string) {
    if (!extraDefId) return;
    onAddExtraBaby(eventId, extraDefId, extraSex);
    setExtraTarget(null);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">Historique</h1>
        <p className="text-sm text-slate-400">
          Journal des accouplements validés · possibilité d'<strong>annuler</strong> une erreur ou d'ajouter un <strong>2ᵉ bébé (Reproductrice)</strong>.
        </p>
      </div>

      {events.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-700 bg-slate-900/40 p-10 text-center">
          <History className="mx-auto mb-2 h-8 w-8 text-slate-600" />
          <p className="text-sm text-slate-400">
            Aucun accouplement enregistré pour l'instant.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {events.map((ev) => {
            const p1 = byInstId.get(ev.p1Id);
            const p2 = byInstId.get(ev.p2Id);
            const p1Def = p1 ? byDefId.get(p1.defId) : undefined;
            const p2Def = p2 ? byDefId.get(p2.defId) : undefined;
            const dateStr = new Date(ev.createdAt).toLocaleString('fr-FR', {
              dateStyle: 'short',
              timeStyle: 'short',
            });

            return (
              <div
                key={ev.id}
                className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <span className="font-mono text-xs text-indigo-300">{p1?.code ?? '?'}</span>
                      <span className="font-medium text-slate-200">{p1Def?.name ?? 'Inconnu'}</span>
                      <span className="text-slate-500">×</span>
                      <span className="font-mono text-xs text-pink-300">{p2?.code ?? '?'}</span>
                      <span className="font-medium text-slate-200">{p2Def?.name ?? 'Inconnu'}</span>
                    </div>
                    <div className="text-[11px] text-slate-500">{dateStr}</div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {ev.babyIds.length < 2 && (
                      <button
                        type="button"
                        onClick={() => {
                          setExtraTarget(extraTarget === ev.id ? null : ev.id);
                          setExtraDefId(catalog[0]?.id ?? '');
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20"
                      >
                        <PlusCircle className="h-3.5 w-3.5" />
                        + 2ᵉ bébé
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onUndoEvent(ev.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-xs font-medium text-rose-300 hover:bg-rose-500/20"
                    >
                      <Undo2 className="h-3.5 w-3.5" />
                      Annuler
                    </button>
                  </div>
                </div>

                {/* Babies list */}
                <div className="flex flex-wrap gap-2">
                  {ev.babyIds.map((bid) => {
                    const b = byInstId.get(bid);
                    const bDef = b ? byDefId.get(b.defId) : undefined;
                    if (!b) return null;
                    return (
                      <div
                        key={bid}
                        className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-950/70 px-2.5 py-1 text-xs"
                      >
                        <span className="font-mono text-amber-300">{b.code}</span>
                        {bDef && <GenBadge gen={bDef.gen} />}
                        <span className="font-medium text-white">{bDef?.name ?? b.defId}</span>
                        <SexBadge sex={b.sex} />
                      </div>
                    );
                  })}
                </div>

                {/* Inline add extra baby */}
                {extraTarget === ev.id && (
                  <div className="flex flex-wrap items-center gap-2 border-t border-slate-800 pt-3">
                    <span className="text-xs text-slate-400">2ᵉ bébé (Reproductrice) :</span>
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
                      <option value="M">♂ Mâle</option>
                      <option value="F">♀ Femelle</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => handleConfirmExtra(ev.id)}
                      className="rounded-lg bg-emerald-500 px-3 py-1 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
                    >
                      Ajouter
                    </button>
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

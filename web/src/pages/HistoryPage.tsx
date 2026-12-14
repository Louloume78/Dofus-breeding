import { useMemo } from 'react';
import { History, Undo2 } from 'lucide-react';
import type {
  BreedingEvent,
  MountDefinition,
  MountInstance,
  Species,
} from '../core/types';
import type { ViewMode } from '../core/uiPrefs';
import { MountAvatar } from '../components/MountAvatar';
import { GenBadge, SexBadge } from '../components/MountBadge';
import { buildCode, formatMountRef } from '../core/codes';

interface Props {
  species: Species;
  catalog: MountDefinition[];
  mounts: MountInstance[];
  history: BreedingEvent[];
  viewMode: ViewMode;
  onUndoEvent: (eventId: string) => void;
}

export function HistoryPage({
  species,
  catalog,
  mounts,
  history,
  onUndoEvent,
}: Props) {
  const byDefId = useMemo(() => new Map(catalog.map((d) => [d.id, d])), [catalog]);
  const byInstId = useMemo(() => new Map(mounts.map((m) => [m.id, m])), [mounts]);

  const events = useMemo(
    () => history.filter((h) => h.species === species),
    [history, species]
  );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Historique</h1>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          Timeline des accouplements validés · possibilité d'<strong>annuler</strong>.
        </p>
      </div>

      {events.length === 0 ? (
        <div className="app-soft rounded-2xl border-dashed p-10 text-center">
          <History className="mx-auto mb-2 h-8 w-8 opacity-40" />
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            Aucun accouplement enregistré pour l'instant.
          </p>
        </div>
      ) : (
        <div className="relative space-y-4 pl-6">
          <div
            className="absolute top-2 bottom-2 left-2 w-0.5 rounded-full"
            style={{ backgroundColor: 'var(--border-strong)' }}
          />
          {events.map((ev) => {
            const p1 = byInstId.get(ev.p1Id);
            const p2 = byInstId.get(ev.p2Id);
            // Fallback for older events where parent was deleted before snapshot fields existed
            const sampleBaby = ev.babyIds
              .map((bid) => byInstId.get(bid))
              .find((b) => b !== undefined);
            const p1DefId = p1?.defId ?? ev.p1DefId ?? sampleBaby?.p1DefId;
            const p2DefId = p2?.defId ?? ev.p2DefId ?? sampleBaby?.p2DefId;
            const p1Def = p1DefId ? byDefId.get(p1DefId) : undefined;
            const p2Def = p2DefId ? byDefId.get(p2DefId) : undefined;
            const p1Code = p1?.code ?? ev.p1Code ?? (p1Def ? buildCode(p1Def, 'M') : undefined);
            const p2Code = p2?.code ?? ev.p2Code ?? (p2Def ? buildCode(p2Def, 'F') : undefined);
            const p1Tag = p1?.tagNumber ?? ev.p1TagNumber;
            const p2Tag = p2?.tagNumber ?? ev.p2TagNumber;
            const p1Ref = p1Code ? formatMountRef({ tagNumber: p1Tag, code: p1Code }) : '?';
            const p2Ref = p2Code ? formatMountRef({ tagNumber: p2Tag, code: p2Code }) : '?';
            const dateStr = new Date(ev.createdAt).toLocaleString('fr-FR', {
              dateStyle: 'short',
              timeStyle: 'short',
            });

            return (
              <div key={ev.id} className="app-card relative space-y-3 rounded-2xl p-4">
                <span
                  className="absolute top-5 -left-[22px] h-3 w-3 rounded-full border-2"
                  style={{ backgroundColor: 'var(--sp)', borderColor: 'var(--bg)' }}
                />

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2.5 text-sm">
                    <span
                      className="app-soft rounded-md px-2 py-0.5 font-mono text-[11px]"
                      style={{ color: 'var(--text-faint)' }}
                    >
                      {dateStr}
                    </span>

                    <div className="flex items-center gap-1.5">
                      <MountAvatar species={species} name={p1Def?.name ?? '?'} size="sm" />
                      <span
                        className="font-mono text-xs font-semibold"
                        style={{ color: 'var(--sex-m-fg)' }}
                        title={p1Code ? `GNNS : ${p1Code}${!p1 ? ' (supprimé)' : ''}` : undefined}
                      >
                        {p1Ref}
                      </span>
                      <span className="text-xs font-semibold">{p1Def?.name ?? 'Inconnu'}</span>
                    </div>

                    <span className="opacity-45">×</span>

                    <div className="flex items-center gap-1.5">
                      <MountAvatar species={species} name={p2Def?.name ?? '?'} size="sm" />
                      <span
                        className="font-mono text-xs font-semibold"
                        style={{ color: 'var(--sex-f-fg)' }}
                        title={p2Code ? `GNNS : ${p2Code}${!p2 ? ' (supprimé)' : ''}` : undefined}
                      >
                        {p2Ref}
                      </span>
                      <span className="text-xs font-semibold">{p2Def?.name ?? 'Inconnu'}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onUndoEvent(ev.id)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition hover:opacity-85"
                      style={{
                        backgroundColor: 'var(--state-sterile-bg)',
                        borderColor: 'var(--state-sterile-bd)',
                        color: 'var(--state-sterile-fg)',
                      }}
                    >
                      <Undo2 className="h-3.5 w-3.5" />
                      Annuler
                    </button>
                  </div>
                </div>

                {/* Babies list */}
                <div
                  className="flex flex-wrap items-center gap-2 border-t pt-2.5"
                  style={{ borderColor: 'var(--border)' }}
                >
                  <span className="text-xs" style={{ color: 'var(--text-faint)' }}>
                    → Obtenu :
                  </span>
                  {ev.babyIds.map((bid) => {
                    const b = byInstId.get(bid);
                    const bDef = b ? byDefId.get(b.defId) : undefined;
                    if (!b) return null;
                    return (
                      <div
                        key={bid}
                        className="app-soft inline-flex items-center gap-2 rounded-xl px-2.5 py-1 text-xs"
                      >
                        <MountAvatar species={species} name={bDef?.name ?? b.defId} size="xs" />
                        <span className="font-mono font-semibold" style={{ color: 'var(--sp-text)' }} title={`GNNS : ${b.code}`}>
                          {formatMountRef(b)}
                        </span>
                        {bDef && <GenBadge gen={bDef.gen} />}
                        <span className="font-semibold">{bDef?.name ?? b.defId}</span>
                        <SexBadge sex={b.sex} compact />
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

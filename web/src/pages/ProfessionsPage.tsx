import { useState } from 'react';
import {
  formatKamas,
  getXpForLevel,
  type ProfessionCategory,
  type SharedState,
} from '../core/carburants';
import type { ProfileId } from '../core/profiles';
import { XP_TABLE } from '../data/shared';

interface Props {
  state: SharedState;
  readOnly?: boolean;
  onSetProfessionLevel: (name: string, profileId: ProfileId, level: number) => void;
  onSetCharacterLevel: (profileId: ProfileId, level: number) => void;
}

const CATEGORIES: Array<'all' | ProfessionCategory> = ['all', 'Récolte', 'Artisanat', 'Forgemagie'];

export function ProfessionsPage({
  state,
  readOnly = false,
  onSetProfessionLevel,
  onSetCharacterLevel,
}: Props) {
  const [filter, setFilter] = useState<'all' | ProfessionCategory>('all');
  const breeder = state.professions.find((p) => p.name === 'Éleveur');

  const rows =
    filter === 'all'
      ? state.professions
      : state.professions.filter((p) => p.type === filter);

  const renderSummaryCard = (id: ProfileId, label: string, initial: string, badgeBg: string) => {
    const lvl = state.characterLevels[id];
    const xp = getXpForLevel(XP_TABLE, lvl);
    const nextXp = getXpForLevel(XP_TABLE, Math.min(200, lvl + 1));
    const maxXp200 = getXpForLevel(XP_TABLE, 200);
    const pct = maxXp200 > 0 ? Math.min(100, (xp / maxXp200) * 100) : 0;
    const breederLvl = breeder ? breeder[id] : 1;

    return (
      <div className="app-card rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-xl text-sm font-bold text-slate-950 ${badgeBg}`}
            >
              {initial}
            </div>
            <div>
              <div className="text-sm font-semibold">{label}</div>
              <div className="text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
                Éleveur niv. {breederLvl} • {formatKamas(xp)} XP
              </div>
            </div>
          </div>

          <label className="space-y-0.5 text-right">
            <span className="block text-[11px]" style={{ color: 'var(--text-muted)' }}>
              Niveau perso
            </span>
            <input
              type="number"
              min={1}
              max={200}
              disabled={readOnly}
              value={lvl}
              onChange={(e) => onSetCharacterLevel(id, Number(e.target.value) || 1)}
              className="w-16 rounded-lg border px-2 py-1 text-right text-sm font-bold tabular-nums focus:outline-none disabled:opacity-70"
              style={{
                backgroundColor: 'var(--surface-2)',
                borderColor: 'var(--border)',
                color: 'var(--text)',
              }}
            />
          </label>
        </div>

        <div className="space-y-1">
          <div
            className="h-1.5 w-full overflow-hidden rounded-full"
            style={{ backgroundColor: 'var(--surface-2)' }}
          >
            <div
              className="h-full rounded-full transition-all"
              style={{ width: `${pct}%`, backgroundColor: 'var(--sp)' }}
            />
          </div>
          <div className="flex justify-between text-[11px] tabular-nums" style={{ color: 'var(--text-faint)' }}>
            <span>{pct.toFixed(1)}% vers niv. 200</span>
            <span>{lvl < 200 ? `Suivant : ${formatKamas(nextXp)} XP` : 'Niveau max'}</span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {renderSummaryCard('vincent', 'Vincent', 'V', 'bg-sky-400')}
        {renderSummaryCard('louis', 'Louis', 'L', 'bg-amber-400')}
      </div>

      <div className="app-card overflow-hidden rounded-2xl">
        <div
          className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5"
          style={{ borderColor: 'var(--border)' }}
        >
          <span className="text-xs font-semibold">
            Métiers ({rows.length}) — le niveau Éleveur pilote automatiquement <em>Prix Carburants</em>
          </span>
          <div className="flex flex-wrap gap-1">
            {CATEGORIES.map((cat) => {
              const active = filter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFilter(cat)}
                  className="rounded-md border px-2.5 py-1 text-xs transition"
                  style={{
                    backgroundColor: active ? 'var(--sp-soft)' : 'transparent',
                    borderColor: active ? 'var(--sp-border)' : 'var(--border)',
                    color: active ? 'var(--sp-text)' : 'var(--text-muted)',
                    fontWeight: active ? 600 : 500,
                  }}
                >
                  {cat === 'all' ? 'Tous' : cat}
                </button>
              );
            })}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead
              className="border-b"
              style={{
                backgroundColor: 'var(--surface-2)',
                borderColor: 'var(--border)',
                color: 'var(--text-muted)',
              }}
            >
              <tr>
                <th className="px-3 py-2 text-left font-medium">Métier</th>
                <th className="px-2 py-2 text-left font-medium">Type</th>
                <th className="px-2 py-2 text-right font-medium">Vincent</th>
                <th className="px-2 py-2 text-right font-medium">Louis</th>
                <th className="px-2 py-2 text-right font-medium">Diff</th>
                <th className="px-3 py-2 text-right font-medium">Max</th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: 'var(--border)' }}>
              {rows.map((p) => {
                const diff = Math.abs(p.vincent - p.louis);
                const max = Math.max(p.vincent, p.louis);
                const leader = p.vincent > p.louis ? 'V' : p.louis > p.vincent ? 'L' : '=';
                return (
                  <tr key={p.name}>
                    <td className="px-3 py-2 font-medium">{p.name}</td>
                    <td className="px-2 py-2" style={{ color: 'var(--text-muted)' }}>
                      {p.type}
                    </td>
                    <td className="px-2 py-1.5 text-right">
                      <input
                        type="number"
                        min={1}
                        max={200}
                        disabled={readOnly}
                        value={p.vincent}
                        onChange={(e) =>
                          onSetProfessionLevel(p.name, 'vincent', Number(e.target.value) || 1)
                        }
                        className="w-16 rounded border px-1.5 py-1 text-right text-xs tabular-nums focus:outline-none disabled:opacity-70"
                        style={{
                          backgroundColor: 'var(--surface-2)',
                          borderColor: 'var(--border)',
                          color: 'var(--text)',
                        }}
                      />
                    </td>
                    <td className="px-2 py-1.5 text-right">
                      <input
                        type="number"
                        min={1}
                        max={200}
                        disabled={readOnly}
                        value={p.louis}
                        onChange={(e) =>
                          onSetProfessionLevel(p.name, 'louis', Number(e.target.value) || 1)
                        }
                        className="w-16 rounded border px-1.5 py-1 text-right text-xs tabular-nums focus:outline-none disabled:opacity-70"
                        style={{
                          backgroundColor: 'var(--surface-2)',
                          borderColor: 'var(--border)',
                          color: 'var(--text)',
                        }}
                      />
                    </td>
                    <td
                      className="px-2 py-2 text-right tabular-nums"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {diff}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 text-right font-semibold tabular-nums">
                      {max}
                      <span
                        className="ml-1.5 inline-block rounded border px-1.5 py-0.5 text-[11px]"
                        style={{
                          backgroundColor: 'var(--surface-2)',
                          borderColor: 'var(--border)',
                          color:
                            leader === 'V'
                              ? '#38bdf8'
                              : leader === 'L'
                              ? '#fbbf24'
                              : 'var(--text-muted)',
                        }}
                      >
                        {leader}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

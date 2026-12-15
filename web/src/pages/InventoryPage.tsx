import {
  BREEDING_ITEMS,
  BREEDING_SIZES,
  computeColumnTotals,
  formatKamas,
  T1_THRESHOLD,
  T2_THRESHOLD,
  type InventoryGridState,
  type InventorySeries,
} from '../core/carburants';
import type { ProfileId } from '../core/profiles';

interface Props {
  profileId: ProfileId;
  profileName: string;
  inventory: InventoryGridState;
  readOnly?: boolean;
  onSetCell: (
    profileId: ProfileId,
    series: InventorySeries,
    rowIdx: number,
    colIdx: number,
    value: number
  ) => void;
}

export function InventoryPage({
  profileId,
  profileName,
  inventory,
  readOnly = false,
  onSetCell,
}: Props) {
  const seriesList: Array<{ key: InventorySeries; label: string; thresholdLabel: string; threshold: number }> = [
    { key: 't1', label: 'Série T1', thresholdLabel: `Seuil : ≥ ${T1_THRESHOLD} pts pondérés`, threshold: T1_THRESHOLD },
    { key: 't2', label: 'Série T2', thresholdLabel: `Seuil cumulé T2 + T3 : ≥ ${T2_THRESHOLD} pts pondérés`, threshold: T2_THRESHOLD },
    { key: 't3', label: 'Série T3', thresholdLabel: `Seuil cumulé T2 + T3 : ≥ ${T2_THRESHOLD} pts pondérés`, threshold: T2_THRESHOLD },
  ];

  return (
    <div className="space-y-4 pb-64 sm:pb-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold">Inventaire — {profileName}</h2>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            Stock d&apos;objets d&apos;élevage (seuils : T1 ≥ {T1_THRESHOLD} pts pondérés • T2 + T3 ≥{' '}
            {T2_THRESHOLD} pts pondérés)
          </p>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        {BREEDING_ITEMS.map((item, colIdx) => {
          const t1 = computeColumnTotals(inventory.t1, colIdx);
          const t2 = computeColumnTotals(inventory.t2, colIdx);
          const t3 = computeColumnTotals(inventory.t3, colIdx);
          const ok1 = t1.weighted >= T1_THRESHOLD;
          const ok23 = t2.weighted + t3.weighted >= T2_THRESHOLD;
          return (
            <div key={item} className="app-card rounded-xl p-3 space-y-1.5">
              <div className="truncate text-xs font-semibold">{item}</div>
              <div className="flex items-center justify-between text-xs tabular-nums">
                <span style={{ color: 'var(--text-muted)' }}>T1</span>
                <span className={`inline-flex items-center gap-1.5 font-medium ${ok1 ? 'text-emerald-500' : 'text-rose-400'}`}>
                  <span className={`h-2 w-2 shrink-0 rounded-full ${ok1 ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                  {formatKamas(t1.pts)}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs tabular-nums">
                <span style={{ color: 'var(--text-muted)' }}>T2</span>
                <span style={{ color: 'var(--text-muted)' }}>
                  {formatKamas(t2.pts)}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs tabular-nums">
                <span style={{ color: 'var(--text-muted)' }}>T3</span>
                <span style={{ color: 'var(--text-muted)' }}>
                  {formatKamas(t3.pts)}
                </span>
              </div>
              <div
                className="flex items-center justify-between border-t pt-1 text-xs tabular-nums"
                style={{ borderColor: 'var(--border)' }}
              >
                <span style={{ color: 'var(--text-muted)' }}>T2+T3</span>
                <span className={`inline-flex items-center gap-1.5 font-medium ${ok23 ? 'text-emerald-500' : 'text-rose-400'}`}>
                  <span className={`h-2 w-2 shrink-0 rounded-full ${ok23 ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                  {formatKamas(t2.pts + t3.pts)}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Series tables */}
      {seriesList.map(({ key, label, thresholdLabel }) => {
        const grid = inventory[key];
        return (
          <div key={key} className="app-card overflow-hidden rounded-2xl">
            <div
              className="flex items-center justify-between border-b px-4 py-2.5"
              style={{ borderColor: 'var(--border)' }}
            >
              <span className="text-xs font-semibold">
                {label} — {profileName}
              </span>
              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {thresholdLabel}
              </span>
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
                    <th className="px-3 py-2 text-left font-medium">Taille</th>
                    {BREEDING_ITEMS.map((item) => (
                      <th key={item} className="px-2 py-2 text-right font-medium">
                        {item}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y" style={{ borderColor: 'var(--border)' }}>
                  {BREEDING_SIZES.map((size, rowIdx) => (
                    <tr key={size.label}>
                      <td className="whitespace-nowrap px-3 py-2 font-medium">
                        {size.label}{' '}
                        <span className="font-normal" style={{ color: 'var(--text-faint)' }}>
                          (×{size.pts})
                        </span>
                      </td>
                      {BREEDING_ITEMS.map((_, colIdx) => {
                        const val = grid[rowIdx]?.[colIdx] ?? 0;
                        return (
                          <td key={colIdx} className="px-2 py-1.5 text-right">
                            <input
                              type="number"
                              min={0}
                              disabled={readOnly}
                              placeholder="0"
                              value={val === 0 ? '' : val}
                              onChange={(e) =>
                                onSetCell(
                                  profileId,
                                  key,
                                  rowIdx,
                                  colIdx,
                                  Number(e.target.value) || 0
                                )
                              }
                              className="w-16 rounded border px-1.5 py-1 text-right text-xs tabular-nums focus:outline-none disabled:opacity-70"
                              style={{
                                backgroundColor: 'var(--surface-2)',
                                borderColor: 'var(--border)',
                                color: 'var(--text)',
                              }}
                            />
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                  <tr
                    className="font-semibold"
                    style={{ backgroundColor: 'var(--surface-2)' }}
                  >
                    <td className="px-3 py-2">Total {key.toUpperCase()}</td>
                    {BREEDING_ITEMS.map((_, colIdx) => {
                      const col = computeColumnTotals(grid, colIdx);
                      const isT1 = key === 't1';
                      const combinedWeighted = isT1
                        ? col.weighted
                        : computeColumnTotals(inventory.t2, colIdx).weighted +
                          computeColumnTotals(inventory.t3, colIdx).weighted;
                      const ok = isT1
                        ? col.weighted >= T1_THRESHOLD
                        : combinedWeighted >= T2_THRESHOLD;
                      return (
                        <td
                          key={colIdx}
                          className={`whitespace-nowrap px-2 py-2 text-right tabular-nums ${
                            ok ? 'text-emerald-500' : 'text-rose-400'
                          }`}
                          title={isT1 ? undefined : `T2+T3 pondéré : ${combinedWeighted} / ${T2_THRESHOLD}`}
                        >
                          <span className="inline-flex items-center justify-end gap-1.5">
                            <span
                              className={`h-2 w-2 shrink-0 rounded-full ${
                                ok ? 'bg-emerald-500' : 'bg-rose-500'
                              }`}
                            />
                            {formatKamas(col.pts)}
                          </span>
                        </td>
                      );
                    })}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        );
      })}
    </div>
  );
}

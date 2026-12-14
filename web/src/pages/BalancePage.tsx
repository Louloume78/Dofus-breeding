import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Lock,
  Scale,
  ShoppingCart,
  Sparkles,
  Tag,
} from 'lucide-react';
import type { Goal, MountDefinition, MountInstance, Species } from '../core/types';
import { analyzeSexBalance } from '../core/sexBalance';
import { GenBadge, SexBadge } from '../components/MountBadge';
import { MountAvatar } from '../components/MountAvatar';
import { Switch } from '../components/ui/Switch';

interface Props {
  species: Species;
  catalog: MountDefinition[];
  mounts: MountInstance[];
  goals: Goal[];
  unlockedDefIds?: string[];
}

export function BalancePage({ species, catalog, mounts, goals, unlockedDefIds = [] }: Props) {
  const unlockedSet = useMemo(() => new Set(unlockedDefIds), [unlockedDefIds]);
  const [includeFertile, setIncludeFertile] = useState(true);
  const [margin, setMargin] = useState(2);
  const [showOnlyUnmatched, setShowOnlyUnmatched] = useState(true);

  const speciesGoals = useMemo(
    () => goals.filter((g) => g.species === species),
    [goals, species]
  );

  const report = useMemo(
    () => analyzeSexBalance(mounts, catalog, speciesGoals, { includeFertile, margin }),
    [mounts, catalog, speciesGoals, includeFertile, margin]
  );

  const byDefId = useMemo(() => new Map(catalog.map((d) => [d.id, d])), [catalog]);

  const totalUnmatched = report.totalUnmatchedMales + report.totalUnmatchedFemales;
  const visibleVarieties = showOnlyUnmatched
    ? report.varieties.filter((v) => v.unmatchedMales + v.unmatchedFemales > 0)
    : report.varieties;

  return (
    <div className="space-y-8">
      {/* Page header + controls */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Balance des sexes</h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--text-muted)' }}>
            Comparaison croisée sur les recettes directes (<code>parents</code>) avec marge de sécurité par variété.
          </p>
        </div>

        <div className="app-card flex flex-wrap items-center gap-3 rounded-xl px-3 py-1.5">
          <Switch checked={includeFertile} onChange={setIncludeFertile} label="Inclure Fertiles" />
          <div className="h-5 w-px" style={{ backgroundColor: 'var(--border)' }} />
          <div className="flex items-center gap-2 text-xs">
            <span style={{ color: 'var(--text-muted)' }}>Marge / variété</span>
            <div
              className="inline-flex items-center overflow-hidden rounded-lg border"
              style={{ borderColor: 'var(--border)' }}
            >
              {[0, 1, 2, 3, 4, 5].map((val) => {
                const active = margin === val;
                return (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setMargin(val)}
                    className="cursor-pointer px-2.5 py-1 font-mono text-[11px] font-semibold transition"
                    style={
                      active
                        ? { backgroundColor: 'var(--sp)', color: '#fff' }
                        : { color: 'var(--text-muted)' }
                    }
                  >
                    {val}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="app-card rounded-2xl p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-faint)' }}>
            Couples compatibles
          </div>
          <div className="mt-1.5 font-mono text-2xl font-bold" style={{ color: 'var(--sp-text)' }}>
            {report.matchedPairsCount}
          </div>
          <div className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
            sur {report.eligibleCount} éligibles
          </div>
        </div>

        <div className="app-card rounded-2xl p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-faint)' }}>
            Bloquées
          </div>
          <div className="mt-1.5 font-mono text-2xl font-bold">
            {totalUnmatched}
          </div>
          <div className="mt-1 text-xs font-mono" style={{ color: 'var(--text-muted)' }}>
            <span style={{ color: 'var(--sex-m-fg)' }}>{report.totalUnmatchedMales} M</span>
            <span className="mx-1 opacity-40">·</span>
            <span style={{ color: 'var(--sex-f-fg)' }}>{report.totalUnmatchedFemales} F</span>
          </div>
        </div>

        <div className="app-card rounded-2xl p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-faint)' }}>
            En réserve
          </div>
          <div className="mt-1.5 font-mono text-2xl font-bold" style={{ color: '#d97706' }}>
            {report.totalReserveCount}
          </div>
          <div className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
            marge ≤ {margin} / variété
          </div>
        </div>

        <div className="app-card rounded-2xl p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-faint)' }}>
            Surplus vendable
          </div>
          <div className="mt-1.5 font-mono text-2xl font-bold" style={{ color: '#dc2626' }}>
            {report.totalSurplusToSell}
          </div>
          <div className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
            au-delà de la marge
          </div>
        </div>
      </div>

      {/* Section 1: À acheter */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <ShoppingCart className="h-4 w-4" style={{ color: 'var(--sp)' }} />
          <h2 className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--sp-text)' }}>
            À acheter pour débloquer ({totalUnmatched} monture{totalUnmatched > 1 ? 's' : ''} bloquée{totalUnmatched > 1 ? 's' : ''})
          </h2>
        </div>

        {totalUnmatched === 0 ? (
          <div className="app-soft flex items-center gap-3 rounded-2xl p-5 text-sm" style={{ color: 'var(--text-muted)' }}>
            <CheckCircle2 className="h-5 w-5 shrink-0" style={{ color: '#059669' }} />
            <span>Toutes tes montures éligibles ont un partenaire compatible par recette directe. Aucun achat nécessaire.</span>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Alternative éco */}
            {report.buyBudgetSuggestions.length > 0 && (
              <div className="space-y-2.5">
                <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                  Alternative éco — si la variété exacte coûte trop cher en HDV :
                </p>
                <div className="flex flex-wrap gap-2.5">
                  {report.buyBudgetSuggestions.map((b) => (
                    <div
                      key={`${b.sex}-${b.gen}`}
                      className="app-card flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs"
                    >
                      <SexBadge sex={b.sex} compact />
                      <GenBadge gen={b.gen} />
                      <span className="font-mono text-sm font-bold">×{b.blockedCount}</span>
                      {b.candidateDefNames.length > 0 && (
                        <span
                          className="max-w-[220px] truncate text-[11px]"
                          style={{ color: 'var(--text-muted)' }}
                          title={b.candidateDefNames.join(', ')}
                        >
                          {b.candidateDefNames.slice(0, 3).join(', ')}
                          {b.candidateDefNames.length > 3 ? '…' : ''}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* À fort levier */}
            {(() => {
              const buyableRecs = report.buyExactRecommendations.filter((rec) =>
                unlockedSet.has(rec.def.id)
              );
              const lockedRecs = report.buyExactRecommendations.filter(
                (rec) => !unlockedSet.has(rec.def.id)
              );
              return (
                <div className="space-y-5">
                  <div className="space-y-2.5">
                    <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                      À fort levier — variétés débloquées en Succès pouvant être achetées au marché :
                    </p>
                    {buyableRecs.length === 0 ? (
                      <div className="app-soft rounded-2xl p-5 text-sm" style={{ color: 'var(--text-muted)' }}>
                        {lockedRecs.length > 0
                          ? "Aucune variété achetable n'est encore débloquée en Succès. Coche tes variétés déjà obtenues dans l'onglet Succès ou débloque-les par reproduction."
                          : "Les montures bloquées restantes n'ont pas de recette directe renseignée dans le catalogue."}
                      </div>
                    ) : (
                      <div className="grid gap-3 md:grid-cols-2">
                        {buyableRecs.map((rec) => (
                          <div
                            key={`${rec.def.id}-${rec.sex}`}
                            className="app-card flex items-start justify-between gap-4 rounded-2xl p-4"
                          >
                            <div className="flex min-w-0 items-start gap-3">
                              <MountAvatar species={species} name={rec.def.name} size="md" />
                              <div className="min-w-0 space-y-1.5">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="text-sm font-bold">{rec.def.name}</span>
                                  <span className="font-mono text-xs" style={{ color: 'var(--text-faint)' }}>
                                    {`${rec.def.genCode}${rec.def.num}${rec.sex === 'M' ? '1' : '2'}`}
                                  </span>
                                  <SexBadge sex={rec.sex} compact />
                                  <GenBadge gen={rec.def.gen} />
                                  {rec.isGoalRelevant && (
                                    <span
                                      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold"
                                      style={{ backgroundColor: 'var(--sp-soft)', color: 'var(--sp-text)' }}
                                    >
                                      <Sparkles className="h-2.5 w-2.5" />
                                      Objectif
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                                  Débloque jusqu&apos;à <strong>{rec.totalUnlockableCount}</strong> monture{rec.totalUnlockableCount > 1 ? 's' : ''} :{' '}
                                  {rec.unlockedDefs
                                    .slice(0, 3)
                                    .map((u) => `${u.name} (${u.count})`)
                                    .join(', ')}
                                  {rec.unlockedDefs.length > 3 ? '…' : ''}
                                </p>
                                {rec.bestChild && (
                                  <p className="text-[11px]" style={{ color: 'var(--text-faint)' }}>
                                    Meilleur enfant : G{rec.bestChild.gen} · {rec.bestChild.name}
                                  </p>
                                )}
                              </div>
                            </div>

                            <span
                              className="shrink-0 rounded-xl px-2.5 py-1.5 font-mono text-sm font-bold"
                              style={{ backgroundColor: 'var(--sp-soft)', color: 'var(--sp-text)' }}
                            >
                              +{rec.recommendedQty}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {lockedRecs.length > 0 && (
                    <div className="space-y-2.5">
                      <p className="flex items-center gap-1.5 text-xs font-medium" style={{ color: 'var(--text-faint)' }}>
                        <Lock className="h-3.5 w-3.5 text-rose-400" />
                        À débloquer par reproduction (exclues de l&apos;achat tant qu&apos;elles ne sont pas cochées en Succès) :
                      </p>
                      <div className="grid gap-3 md:grid-cols-2">
                        {lockedRecs.map((rec) => (
                          <div
                            key={`${rec.def.id}-${rec.sex}`}
                            className="app-soft flex items-start justify-between gap-4 rounded-2xl p-4 opacity-75"
                          >
                            <div className="flex min-w-0 items-start gap-3">
                              <MountAvatar species={species} name={rec.def.name} size="md" />
                              <div className="min-w-0 space-y-1.5">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="text-sm font-bold">{rec.def.name}</span>
                                  <span className="font-mono text-xs" style={{ color: 'var(--text-faint)' }}>
                                    {`${rec.def.genCode}${rec.def.num}${rec.sex === 'M' ? '1' : '2'}`}
                                  </span>
                                  <SexBadge sex={rec.sex} compact />
                                  <GenBadge gen={rec.def.gen} />
                                  <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/30 bg-rose-500/15 px-2 py-0.5 text-[10px] font-semibold text-rose-400">
                                    <Lock className="h-2.5 w-2.5" />
                                    Succès requis
                                  </span>
                                </div>
                                <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                                  Débloquerait jusqu&apos;à <strong>{rec.totalUnlockableCount}</strong> monture{rec.totalUnlockableCount > 1 ? 's' : ''} :{' '}
                                  {rec.unlockedDefs
                                    .slice(0, 3)
                                    .map((u) => `${u.name} (${u.count})`)
                                    .join(', ')}
                                  {rec.unlockedDefs.length > 3 ? '…' : ''}
                                </p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        )}
      </section>

      {/* Section 2: À vendre */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Tag className="h-4 w-4" style={{ color: '#dc2626' }} />
          <h2 className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--sp-text)' }}>
            Surplus à vendre ({report.totalSurplusToSell})
          </h2>
        </div>

        {report.sellRecommendations.length === 0 ? (
          <div className="app-soft rounded-2xl p-5 text-sm" style={{ color: 'var(--text-muted)' }}>
            Aucun surplus au-delà de la marge de sécurité ({margin} par variété). Les montures non appariées sont conservées en réserve.
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {report.sellRecommendations.map((s) => (
              <div
                key={`${s.def.id}-${s.sex}`}
                className="app-card flex items-start justify-between gap-4 rounded-2xl p-4"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <MountAvatar species={species} name={s.def.name} size="md" />
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm font-bold">{s.def.name}</span>
                      <span className="font-mono text-xs" style={{ color: 'var(--text-faint)' }}>
                        {`${s.def.genCode}${s.def.num}${s.sex === 'M' ? '1' : '2'}`}
                      </span>
                      <SexBadge sex={s.sex} compact />
                      <GenBadge gen={s.def.gen} />
                      {s.isGoalRelevant && (
                        <span
                          className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                          style={{ backgroundColor: 'rgba(217, 119, 6, 0.16)', color: '#b45309' }}
                        >
                          Liée objectif
                        </span>
                      )}
                    </div>
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      {s.unmatchedCount} bloquée{s.unmatchedCount > 1 ? 's' : ''} · marge conservée :{' '}
                      <strong>{s.keepMarginCount}</strong>
                    </p>
                    {s.partnerNames.length > 0 && (
                      <p
                        className="truncate text-[11px]"
                        style={{ color: 'var(--text-faint)' }}
                        title={s.partnerNames.join(', ')}
                      >
                        Partenaires : {s.partnerNames.slice(0, 4).join(', ')}
                        {s.partnerNames.length > 4 ? '…' : ''}
                      </p>
                    )}
                  </div>
                </div>

                <span
                  className="shrink-0 rounded-xl px-2.5 py-1.5 font-mono text-sm font-bold"
                  style={{ backgroundColor: 'rgba(220, 38, 38, 0.12)', color: '#dc2626' }}
                >
                  −{s.surplusCount}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Section 3: Détail croisé */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Scale className="h-4 w-4" style={{ color: 'var(--text-faint)' }} />
            <h2 className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--sp-text)' }}>
              Détail croisé par variété ({visibleVarieties.length})
            </h2>
          </div>

          <button
            type="button"
            onClick={() => setShowOnlyUnmatched((v) => !v)}
            className={`app-chip cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold ${
              showOnlyUnmatched ? 'app-chip-active' : ''
            }`}
          >
            {showOnlyUnmatched ? 'Déséquilibrées seules' : 'Toutes les variétés'}
          </button>
        </div>

        <div className="app-card overflow-hidden rounded-2xl">
          {visibleVarieties.length === 0 ? (
            <div className="p-8 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
              Aucune variété déséquilibrée.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr
                    className="border-b text-[10px] font-bold uppercase tracking-wider"
                    style={{ borderColor: 'var(--border)', color: 'var(--text-faint)' }}
                  >
                    <th className="px-4 py-3">Variété</th>
                    <th className="px-3 py-3 text-center">Stock M / F</th>
                    <th className="px-3 py-3 text-center">Appariés</th>
                    <th className="px-3 py-3">Partenaires compatibles</th>
                    <th className="px-4 py-3 text-right">Statut</th>
                  </tr>
                </thead>
                <tbody className="divide-y" style={{ borderColor: 'var(--border)' }}>
                  {visibleVarieties.map((v) => {
                    const pNames = v.partnerDefIds
                      .map((pid) => byDefId.get(pid)?.name)
                      .filter((n): n is string => Boolean(n));
                    return (
                      <tr key={v.def.id}>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            <MountAvatar species={species} name={v.def.name} size="sm" />
                            <GenBadge gen={v.def.gen} />
                            <span className="font-semibold">{v.def.name}</span>
                            <span className="font-mono text-xs" style={{ color: 'var(--text-faint)' }}>
                              {`${v.def.genCode}${v.def.num}1/${v.def.genCode}${v.def.num}2`}
                            </span>
                          </div>
                        </td>
                        <td className="px-3 py-3 text-center font-mono text-sm">
                          <span style={{ color: 'var(--sex-m-fg)' }}>{v.malesCount} M</span>
                          <span className="mx-1 opacity-40">/</span>
                          <span style={{ color: 'var(--sex-f-fg)' }}>{v.femalesCount} F</span>
                        </td>
                        <td className="px-3 py-3 text-center font-mono">
                          <span style={{ color: 'var(--sex-m-fg)' }}>{v.matchedMales} M</span>
                          <span className="mx-1 opacity-40">/</span>
                          <span style={{ color: 'var(--sex-f-fg)' }}>{v.matchedFemales} F</span>
                        </td>
                        <td className="px-3 py-3">
                          {pNames.length === 0 ? (
                            <span className="text-[11px] opacity-60">Aucune recette directe</span>
                          ) : (
                            <div className="space-y-0.5">
                              <div className="font-mono text-xs">
                                <span style={{ color: 'var(--sex-m-fg)' }}>{v.partnerMalesInStock} M</span>
                                <span className="mx-1 opacity-40">/</span>
                                <span style={{ color: 'var(--sex-f-fg)' }}>{v.partnerFemalesInStock} F</span>
                                <span className="ml-1.5 font-sans text-[11px]" style={{ color: 'var(--text-faint)' }}>
                                  disponibles
                                </span>
                              </div>
                              <div
                                className="max-w-[300px] truncate text-[11px]"
                                style={{ color: 'var(--text-muted)' }}
                                title={pNames.join(', ')}
                              >
                                {pNames.join(', ')}
                              </div>
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {v.status === 'ok' ? (
                            <span
                              className="inline-block rounded-full px-2.5 py-1 text-[11px] font-semibold"
                              style={{ background: 'rgba(16, 185, 129, 0.14)', color: '#059669' }}
                            >
                              OK
                            </span>
                          ) : v.status === 'reserve' ? (
                            <span
                              className="inline-block rounded-full px-2.5 py-1 text-[11px] font-semibold"
                              style={{ background: 'rgba(217, 119, 6, 0.15)', color: '#b45309' }}
                            >
                              Réserve (<span style={{ color: 'var(--sex-m-fg)' }}>{v.reserveMales} M</span>{' '}
                              <span style={{ color: 'var(--sex-f-fg)' }}>{v.reserveFemales} F</span>)
                            </span>
                          ) : (
                            <span
                              className="inline-block rounded-full px-2.5 py-1 text-[11px] font-semibold"
                              style={{ background: 'rgba(220, 38, 38, 0.14)', color: '#dc2626' }}
                            >
                              Surplus ({v.surplusMales > 0 ? `−${v.surplusMales} M` : ''}
                              {v.surplusMales > 0 && v.surplusFemales > 0 ? ' ' : ''}
                              {v.surplusFemales > 0 ? `−${v.surplusFemales} F` : ''})
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

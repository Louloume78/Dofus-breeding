import { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  HeartHandshake,
  Plus,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import type {
  BreedingEvent,
  Goal,
  MountDefinition,
  MountInstance,
  Sex,
  Species,
} from '../core/types';
import type { ViewMode } from '../core/uiPrefs';
import { computeOptimalStrategy, type StrategyPairing } from '../core/optimizer';
import { GenBadge, GpLabel, SexBadge, StatePill } from '../components/MountBadge';
import { MountAvatar } from '../components/MountAvatar';
import { Switch } from '../components/ui/Switch';

interface Props {
  species: Species;
  catalog: MountDefinition[];
  mounts: MountInstance[];
  goals: Goal[];
  unlockedDefIds: string[];
  viewMode: ViewMode;
  onOpenInSimulator: (maleId: string, femaleId: string) => void;
  onRecordBreeding: (
    species: Species,
    p1: MountInstance,
    p2: MountInstance,
    babyDefId: string,
    babySex: Sex
  ) => { event: BreedingEvent; baby: MountInstance } | null;
  onAddExtraBaby: (eventId: string, babyDefId: string, babySex: Sex) => void;
}

export function StrategyPage({
  species,
  catalog,
  mounts,
  goals,
  unlockedDefIds,
  viewMode,
  onOpenInSimulator,
  onRecordBreeding,
  onAddExtraBaby,
}: Props) {
  const byDefId = useMemo(() => new Map(catalog.map((d) => [d.id, d])), [catalog]);
  const [includeFertile, setIncludeFertile] = useState(false);
  const [includeNoGenUp, setIncludeNoGenUp] = useState(false);
  const [allowHigherGenForLower, setAllowHigherGenForLower] = useState(false);
  const [includeDeadEnds, setIncludeDeadEnds] = useState(false);

  const [choices, setChoices] = useState<Record<string, { defId: string; sex: Sex }>>({});
  const [showAllFor, setShowAllFor] = useState<Record<string, boolean>>({});
  const sortedCatalog = useMemo(
    () => [...catalog].sort((a, b) => a.gen - b.gen || a.name.localeCompare(b.name, 'fr')),
    [catalog]
  );
  const [validatedPairs, setValidatedPairs] = useState<
    Array<{
      key: string;
      eventId: string;
      priorityGroup: StrategyPairing['priorityGroup'];
      male: MountInstance;
      female: MountInstance;
      outcomes: StrategyPairing['simulation']['outcomes'];
      babies: Array<{ code: string; defId: string; sex: Sex }>;
      extraOpen: boolean;
      extraDefId: string;
      extraSex: Sex;
    }>
  >([]);

  const speciesGoals = useMemo(
    () => goals.filter((g) => g.species === species),
    [goals, species]
  );

  const pairings = useMemo(
    () =>
      computeOptimalStrategy(
        speciesGoals,
        mounts,
        catalog,
        includeFertile,
        includeNoGenUp,
        allowHigherGenForLower,
        unlockedDefIds,
        includeDeadEnds
      ),
    [
      speciesGoals,
      mounts,
      catalog,
      includeFertile,
      includeNoGenUp,
      allowHigherGenForLower,
      unlockedDefIds,
      includeDeadEnds,
    ]
  );

  const goalPairs = pairings.filter((p) => p.priorityGroup === 'goal');
  const genUpPairs = pairings.filter((p) => p.priorityGroup === 'gen_up');
  const otherPairs = pairings.filter((p) => p.priorityGroup === 'other');

  function getRowChoice(p: StrategyPairing) {
    const key = `${p.male.id}:${p.female.id}`;
    return (
      choices[key] ?? {
        defId: p.simulation.outcomes[0]?.defId ?? p.targetDefId,
        sex: 'M' as Sex,
      }
    );
  }

  function updateChoice(p: StrategyPairing, patch: Partial<{ defId: string; sex: Sex }>) {
    const key = `${p.male.id}:${p.female.id}`;
    const cur = getRowChoice(p);
    setChoices((prev) => ({ ...prev, [key]: { ...cur, ...patch } }));
  }

  function handleValidateRow(p: StrategyPairing) {
    const ch = getRowChoice(p);
    const res = onRecordBreeding(species, p.male, p.female, ch.defId, ch.sex);
    if (res) {
      setValidatedPairs((prev) => [
        ...prev,
        {
          key: `${p.male.id}:${p.female.id}`,
          eventId: res.event.id,
          priorityGroup: p.priorityGroup,
          male: p.male,
          female: p.female,
          outcomes: p.simulation.outcomes,
          babies: [{ code: res.baby.code, defId: ch.defId, sex: ch.sex }],
          extraOpen: false,
          extraDefId: ch.defId,
          extraSex: ch.sex,
        },
      ]);
    }
  }

  function updateValidated(
    key: string,
    patch: Partial<{ extraOpen: boolean; extraDefId: string; extraSex: Sex }>
  ) {
    setValidatedPairs((prev) => prev.map((v) => (v.key === key ? { ...v, ...patch } : v)));
  }

  function handleAddExtraBabyRow(key: string) {
    const v = validatedPairs.find((item) => item.key === key);
    if (!v) return;
    onAddExtraBaby(v.eventId, v.extraDefId, v.extraSex);
    const def = byDefId.get(v.extraDefId);
    const code = def ? `${def.genCode}${def.num}${v.extraSex === 'M' ? '1' : '2'}` : v.extraDefId;
    setValidatedPairs((prev) =>
      prev.map((item) =>
        item.key === key
          ? {
              ...item,
              extraOpen: false,
              babies: [...item.babies, { code, defId: v.extraDefId, sex: v.extraSex }],
            }
          : item
      )
    );
  }

  function renderGroup(
    title: string,
    icon: React.ReactNode,
    list: StrategyPairing[],
    groupKey: StrategyPairing['priorityGroup']
  ) {
    const groupValidated = validatedPairs.filter((v) => v.priorityGroup === groupKey);
    if (list.length === 0 && groupValidated.length === 0) return null;
    return (
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          {icon}
          <h2 className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--sp-text)' }}>
            {title} ({list.length})
          </h2>
        </div>

        <div className="space-y-3">
          {groupValidated.map((v) => {
            const mDef = byDefId.get(v.male.defId);
            const fDef = byDefId.get(v.female.defId);
            const babiesLabel = v.babies
              .map((b) => `${byDefId.get(b.defId)?.name ?? b.defId} (${b.code})`)
              .join(' + ');
            const topOutcomes = v.outcomes.slice(0, 6);
            return (
              <div
                key={`validated-${v.key}`}
                className="app-card flex min-h-[126px] flex-col justify-between gap-3 rounded-2xl p-4"
                style={{
                  background: 'rgba(16, 185, 129, 0.14)',
                  borderColor: 'rgba(16, 185, 129, 0.45)',
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2 text-sm font-semibold" style={{ color: '#059669' }}>
                    <CheckCircle2 className="h-5 w-5 shrink-0" />
                    <span>
                      {mDef?.name ?? v.male.defId} ({v.male.code}) + {fDef?.name ?? v.female.defId} ({v.female.code}) ={' '}
                      {babiesLabel}
                    </span>
                  </div>
                  <span
                    className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                    style={{ background: 'rgba(16, 185, 129, 0.2)', color: '#047857' }}
                  >
                    Accouplement validé
                  </span>
                </div>

                <div
                  className="flex flex-wrap items-center justify-between gap-2.5 border-t pt-3"
                  style={{ borderColor: 'rgba(16, 185, 129, 0.28)' }}
                >
                  {!v.extraOpen ? (
                    <>
                      <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        {v.babies.length} bébé{v.babies.length > 1 ? 's' : ''} ajouté{v.babies.length > 1 ? 's' : ''} au stock (parents passés en Stérile).
                      </span>
                      <button
                        type="button"
                        onClick={() => updateValidated(v.key, { extraOpen: true })}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-500"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        {v.babies.length >= 2 ? 'Ajouter un autre bébé' : 'Créer un 2nd bébé'}
                      </button>
                    </>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="mr-1 text-[11px] font-medium" style={{ color: '#047857' }}>
                          {v.babies.length + 1}ᵉ bébé :
                        </span>
                        {showAllFor[`extra:${v.key}`] ? (
                          <select
                            value={v.extraDefId}
                            onChange={(e) => updateValidated(v.key, { extraDefId: e.target.value })}
                            className="app-input rounded-lg px-2.5 py-1.5 text-xs"
                          >
                            {sortedCatalog.map((d) => (
                              <option key={d.id} value={d.id}>
                                G{d.gen} · {d.name}
                              </option>
                            ))}
                          </select>
                        ) : viewMode === 'visual' ? (
                          topOutcomes.map((o) => {
                            const active = v.extraDefId === o.defId;
                            return (
                              <button
                                key={o.defId}
                                type="button"
                                onClick={() => updateValidated(v.key, { extraDefId: o.defId })}
                                className={`app-chip inline-flex cursor-pointer items-center gap-1.5 rounded-full py-0.5 pr-2.5 pl-1 text-xs ${
                                  active ? 'app-chip-active' : ''
                                }`}
                              >
                                <MountAvatar species={species} name={o.name} size="xs" />
                                <span className="max-w-[130px] truncate">{o.name}</span>
                                <span className="font-mono text-[10px] opacity-75">
                                  {o.probability.toFixed(0)}%
                                </span>
                              </button>
                            );
                          })
                        ) : (
                          <select
                            value={v.extraDefId}
                            onChange={(e) => updateValidated(v.key, { extraDefId: e.target.value })}
                            className="app-input rounded-lg px-2.5 py-1.5 text-xs"
                          >
                            {v.outcomes.map((o) => (
                              <option key={o.defId} value={o.defId}>
                                {o.isTarget ? '★ ' : ''}G{o.gen} · {o.name} ({o.probability.toFixed(1)}%)
                              </option>
                            ))}
                          </select>
                        )}
                        <label
                          className="ml-1 inline-flex cursor-pointer items-center gap-1 text-[10px] opacity-70 transition hover:opacity-100"
                          title="Afficher toutes les variétés (si les GP ne sont pas renseignés)"
                        >
                          <input
                            type="checkbox"
                            checked={Boolean(showAllFor[`extra:${v.key}`])}
                            onChange={(e) =>
                              setShowAllFor((prev) => ({
                                ...prev,
                                [`extra:${v.key}`]: e.target.checked,
                              }))
                            }
                            className="h-3 w-3 cursor-pointer rounded"
                          />
                          <span>Autre</span>
                        </label>
                      </div>

                      <div className="ml-auto flex items-center gap-2">
                        <div className="app-soft flex overflow-hidden rounded-lg p-0.5">
                          <button
                            type="button"
                            onClick={() => updateValidated(v.key, { extraSex: 'M' })}
                            className={`cursor-pointer rounded px-2 py-1 text-[11px] font-bold transition ${
                              v.extraSex === 'M' ? 'bg-sky-500/25 text-sky-600 dark:text-sky-300' : 'opacity-60 hover:opacity-100'
                            }`}
                          >
                            M
                          </button>
                          <button
                            type="button"
                            onClick={() => updateValidated(v.key, { extraSex: 'F' })}
                            className={`cursor-pointer rounded px-2 py-1 text-[11px] font-bold transition ${
                              v.extraSex === 'F' ? 'bg-pink-500/25 text-pink-600 dark:text-pink-300' : 'opacity-60 hover:opacity-100'
                            }`}
                          >
                            F
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleAddExtraBabyRow(v.key)}
                          className="cursor-pointer rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-500"
                        >
                          Valider
                        </button>
                        <button
                          type="button"
                          onClick={() => updateValidated(v.key, { extraOpen: false })}
                          className="cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-medium opacity-75 hover:opacity-100"
                          style={{ backgroundColor: 'var(--surface-2)', color: 'var(--text-muted)' }}
                        >
                          Annuler
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            );
          })}
          {list.map((p, idx) => {
            const mDef = byDefId.get(p.male.defId);
            const fDef = byDefId.get(p.female.defId);
            const tDef = byDefId.get(p.targetDefId);
            const ch = getRowChoice(p);
            const topOutcomes = p.simulation.outcomes.slice(0, 6);

            return (
              <div key={`${p.male.id}-${p.female.id}`} className="app-card space-y-3 rounded-2xl p-4">
                {/* Pair header */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2.5 text-sm">
                    <span
                      className="app-soft flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {idx + 1}
                    </span>

                    <div className="flex items-center gap-2">
                      <MountAvatar species={species} name={mDef?.name ?? p.male.defId} size="sm" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold">{mDef?.name}</span>
                          <SexBadge sex="M" compact />
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-[10px]" style={{ color: 'var(--text-faint)' }}>
                            {p.male.code}
                          </span>
                          <StatePill state={p.male.state} />
                        </div>
                        <GpLabel
                          gp1={p.simulation.resolvedTree.gp1[0]}
                          gp2={p.simulation.resolvedTree.gp1[1]}
                          isFallback={p.simulation.resolvedTree.p1UsedRecipeFallback}
                          className="max-w-[200px]"
                        />
                      </div>
                    </div>

                    <span className="font-bold opacity-45">×</span>

                    <div className="flex items-center gap-2">
                      <MountAvatar species={species} name={fDef?.name ?? p.female.defId} size="sm" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold">{fDef?.name}</span>
                          <SexBadge sex="F" compact />
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-[10px]" style={{ color: 'var(--text-faint)' }}>
                            {p.female.code}
                          </span>
                          <StatePill state={p.female.state} />
                        </div>
                        <GpLabel
                          gp1={p.simulation.resolvedTree.gp2[0]}
                          gp2={p.simulation.resolvedTree.gp2[1]}
                          isFallback={p.simulation.resolvedTree.p2UsedRecipeFallback}
                          className="max-w-[200px]"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <div className="flex items-center gap-1.5">
                      {tDef && <MountAvatar species={species} name={tDef.name} size="sm" />}
                      <GenBadge gen={p.targetGen} />
                      <span className="font-mono text-sm font-bold tabular-nums" style={{ color: 'var(--sp-text)' }}>
                        {p.targetProbability.toFixed(1).replace('.', ',')} %
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenInSimulator(p.male.id, p.female.id)}
                      className="app-chip inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-medium"
                    >
                      Simulateur
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                </div>

                {/* Probability bar */}
                <div
                  className="h-1.5 overflow-hidden rounded-full"
                  style={{ backgroundColor: 'var(--surface-2)' }}
                >
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.min(100, Math.max(4, p.targetProbability))}%`,
                      backgroundColor: 'var(--sp)',
                    }}
                  />
                </div>

                {/* Inline baby selection + Validate */}
                <div
                  className="flex flex-wrap items-center justify-between gap-2.5 border-t pt-3"
                  style={{ borderColor: 'var(--border)' }}
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="mr-1 text-[11px]" style={{ color: 'var(--text-faint)' }}>
                      {p.priorityGroup === 'goal'
                        ? p.stepType === 'direct'
                          ? `Objectif : ${p.targetName}`
                          : `Intermédiaire : ${p.targetName}`
                        : p.priorityGroup === 'gen_up'
                          ? p.utilityReason === 'fallback_parent'
                            ? `G${p.maxParentGen} → G${p.targetGen} (dernier recours)`
                            : p.utilityReason === 'intermediate'
                              ? `G${p.maxParentGen} → G${p.targetGen} (parent manquant)`
                              : `G${p.maxParentGen} → G${p.targetGen} (succès)`
                          : p.utilityReason === 'dead_end'
                            ? `G${p.targetGen} (déjà obtenu / cul-de-sac)`
                            : `G${p.targetGen}`}
                    </span>

                    {showAllFor[`${p.male.id}:${p.female.id}`] ? (
                      <select
                        value={ch.defId}
                        onChange={(e) => updateChoice(p, { defId: e.target.value })}
                        className="app-input rounded-lg px-2.5 py-1.5 text-xs"
                      >
                        {sortedCatalog.map((d) => (
                          <option key={d.id} value={d.id}>
                            G{d.gen} · {d.name}
                          </option>
                        ))}
                      </select>
                    ) : viewMode === 'visual' ? (
                      topOutcomes.map((o) => {
                        const active = ch.defId === o.defId;
                        return (
                          <button
                            key={o.defId}
                            type="button"
                            onClick={() => updateChoice(p, { defId: o.defId })}
                            className={`app-chip inline-flex cursor-pointer items-center gap-1.5 rounded-full py-0.5 pr-2.5 pl-1 text-xs ${
                              active ? 'app-chip-active' : ''
                            }`}
                          >
                            <MountAvatar species={species} name={o.name} size="xs" />
                            <span className="max-w-[130px] truncate">{o.name}</span>
                            <span className="font-mono text-[10px] opacity-75">
                              {o.probability.toFixed(0)}%
                            </span>
                          </button>
                        );
                      })
                    ) : (
                      <select
                        value={ch.defId}
                        onChange={(e) => updateChoice(p, { defId: e.target.value })}
                        className="app-input rounded-lg px-2.5 py-1.5 text-xs"
                      >
                        {p.simulation.outcomes.map((o) => (
                          <option key={o.defId} value={o.defId}>
                            {o.isTarget ? '★ ' : ''}G{o.gen} · {o.name} ({o.probability.toFixed(1)}%)
                          </option>
                        ))}
                      </select>
                    )}
                    <label
                      className="ml-1 inline-flex cursor-pointer items-center gap-1 text-[10px] opacity-70 transition hover:opacity-100"
                      style={{ color: 'var(--text-faint)' }}
                      title="Afficher toutes les variétés (si les GP ne sont pas renseignés)"
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(showAllFor[`${p.male.id}:${p.female.id}`])}
                        onChange={(e) =>
                          setShowAllFor((prev) => ({
                            ...prev,
                            [`${p.male.id}:${p.female.id}`]: e.target.checked,
                          }))
                        }
                        className="h-3 w-3 cursor-pointer rounded"
                      />
                      <span>Autre</span>
                    </label>
                  </div>

                  <div className="ml-auto flex items-center gap-2">
                    <div
                      className="inline-flex overflow-hidden rounded-lg border"
                      style={{ borderColor: 'var(--border)' }}
                    >
                      {(['M', 'F'] as Sex[]).map((sx) => (
                        <button
                          key={sx}
                          type="button"
                          onClick={() => updateChoice(p, { sex: sx })}
                          className="cursor-pointer px-2.5 py-1 text-xs font-semibold transition"
                          style={
                            ch.sex === sx
                              ? sx === 'M'
                                ? { backgroundColor: 'var(--sex-m-bg)', color: 'var(--sex-m-fg)' }
                                : { backgroundColor: 'var(--sex-f-bg)', color: 'var(--sex-f-fg)' }
                              : { color: 'var(--text-faint)' }
                          }
                        >
                          {sx === 'M' ? 'M' : 'F'}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleValidateRow(p)}
                      className="app-btn-primary inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs"
                    >
                      <HeartHandshake className="h-3.5 w-3.5" />
                      Valider
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Stratégie optimale</h1>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            Calcul automatique sans doublons : <strong>1)</strong> objectifs · <strong>2)</strong> montée de génération · validation directe.
          </p>
        </div>
        <div className="app-card flex flex-wrap items-center gap-1 rounded-xl px-2 py-1">
          <Switch checked={includeFertile} onChange={setIncludeFertile} label="Inclure Fertiles" />
          <Switch checked={includeNoGenUp} onChange={setIncludeNoGenUp} label="Sans montée gén." />
          <Switch
            checked={allowHigherGenForLower}
            onChange={setAllowHigherGenForLower}
            label="Gén. ≥ cible"
          />
          <Switch
            checked={includeDeadEnds}
            onChange={setIncludeDeadEnds}
            label="Déjà obtenus / culs-de-sac"
          />
        </div>
      </div>

      {pairings.length === 0 && validatedPairs.length === 0 ? (
        <div className="app-soft rounded-2xl border-dashed p-10 text-center">
          <Compass className="mx-auto mb-2 h-8 w-8 opacity-40" />
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            Aucun accouplement pertinent trouvé avec le stock disponible. Vérifie les sexes/états ou active « Sans montée gén. ».
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {renderGroup(
            'Priorité 1 · Objectifs fixés',
            <Sparkles className="h-4 w-4" style={{ color: 'var(--sp)' }} />,
            goalPairs,
            'goal'
          )}
          {renderGroup(
            'Priorité 2 · Montée de génération',
            <TrendingUp className="h-4 w-4" style={{ color: 'var(--sp)' }} />,
            genUpPairs,
            'gen_up'
          )}
          {renderGroup(
            'Autres couples possibles (même génération)',
            <Compass className="h-4 w-4" style={{ color: 'var(--text-faint)' }} />,
            otherPairs,
            'other'
          )}
        </div>
      )}
    </div>
  );
}

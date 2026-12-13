import { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  BookOpen,
  Compass,
  Eye,
  FlaskConical,
  History,
  ListChecks,
  Lock,
  Pencil,
  Target,
  Timer,
} from 'lucide-react';
import type { Species } from './core/types';
import {
  getProfileById,
  loadActiveSession,
  loadSavedPin,
  PROFILES,
  saveActiveSession,
  savePin,
  type AccessMode,
  type Profile,
  type ProfileId,
  type ProfileSession,
} from './core/profiles';
import { isSupabaseConfigured, verifyRemotePin } from './core/supabase';
import { getCatalog, SPECIES_META } from './data';
import { useBreedingStore, type SyncStatus } from './store/useBreedingStore';
import { TrombinoscopePage } from './pages/TrombinoscopePage';
import { EnclosPage } from './pages/EnclosPage';
import { SimulatorPage } from './pages/SimulatorPage';
import { GoalsPage } from './pages/GoalsPage';
import { StrategyPage } from './pages/StrategyPage';
import { HistoryPage } from './pages/HistoryPage';
import { CatalogPage } from './pages/CatalogPage';

type TabId = 'trombi' | 'enclos' | 'sim' | 'goals' | 'strategy' | 'history' | 'catalog';

const TABS: Array<{ id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'trombi', label: 'Trombinoscope', icon: ListChecks },
  { id: 'enclos', label: 'Enclos', icon: Timer },
  { id: 'strategy', label: 'Stratégie', icon: Compass },
  { id: 'goals', label: 'Objectifs', icon: Target },
  { id: 'sim', label: 'Simulateur', icon: FlaskConical },
  { id: 'history', label: 'Historique', icon: History },
  { id: 'catalog', label: 'Recettes', icon: BookOpen },
];

const SYNC_LABEL: Record<SyncStatus, { text: string; dot: string }> = {
  local: { text: 'Stockage local', dot: 'bg-slate-500' },
  loading: { text: 'Chargement…', dot: 'bg-amber-400 animate-pulse' },
  synced: { text: 'En ligne (sync)', dot: 'bg-emerald-400' },
  saving: { text: 'Sauvegarde…', dot: 'bg-amber-400 animate-pulse' },
  error: { text: 'Erreur sync', dot: 'bg-rose-400' },
};

export default function App() {
  const [pin, setPin] = useState<string | null>(() => (isSupabaseConfigured ? loadSavedPin() : null));
  const [session, setSession] = useState<ProfileSession | null>(loadActiveSession);

  function handleSelectSession(profileId: ProfileId, mode: AccessMode) {
    const next: ProfileSession = { profileId, mode };
    saveActiveSession(next);
    setSession(next);
  }

  function handleSwitchProfile() {
    saveActiveSession(null);
    setSession(null);
  }

  function handleUnlock(validPin: string) {
    savePin(validPin);
    setPin(validPin);
  }

  function handleLock() {
    savePin(null);
    setPin(null);
  }

  if (isSupabaseConfigured && !pin) {
    return <PinGate onUnlock={handleUnlock} />;
  }

  const profile = getProfileById(session?.profileId ?? null);

  if (!profile || !session) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 p-4 text-slate-100">
        <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900/90 p-6 shadow-2xl">
          <div className="mb-6 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500 text-lg font-bold text-slate-950">
                D
              </div>
              <div>
                <h1 className="text-lg font-bold text-white">Élevage Dofus</h1>
                <p className="text-xs text-slate-400">Qui se connecte ?</p>
              </div>
            </div>
            {isSupabaseConfigured && (
              <button
                type="button"
                onClick={handleLock}
                title="Verrouiller l'accès"
                className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs font-medium text-slate-400 transition hover:border-amber-500/50 hover:text-white"
              >
                <Lock className="h-3.5 w-3.5" />
                Verrouiller
              </button>
            )}
          </div>

          <div className="space-y-3">
            {PROFILES.map((p) => (
              <div
                key={p.id}
                className="rounded-xl border border-slate-800 bg-slate-950/70 p-4"
              >
                <div className="flex items-center gap-3.5">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold ${p.accentClass}`}
                  >
                    {p.initial}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-white">{p.name}</div>
                    <div className="truncate text-xs text-slate-400">{p.description}</div>
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleSelectSession(p.id, 'edit')}
                    className="flex items-center justify-center gap-1.5 rounded-lg bg-amber-500 px-3 py-2 text-xs font-semibold text-slate-950 transition hover:bg-amber-400"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Éditer
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectSession(p.id, 'readonly')}
                    className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-sky-500/50 hover:text-sky-300"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Lecture seule
                  </button>
                </div>
              </div>
            ))}
          </div>

          <p className="mt-5 text-center text-[11px] text-slate-500">
            Chaque compte possède ses propres montures, enclos, objectifs et historique.
          </p>
        </div>
      </div>
    );
  }

  return (
    <BreedingWorkspace
      key={`${profile.id}-${session.mode}`}
      profile={profile}
      mode={session.mode}
      pin={pin}
      onInvalidPin={handleLock}
      onChangeMode={(nextMode) => handleSelectSession(profile.id, nextMode)}
      onSwitchProfile={handleSwitchProfile}
    />
  );
}

function PinGate({ onUnlock }: { onUnlock: (pin: string) => void }) {
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) return;
    setChecking(true);
    setError(null);
    try {
      const ok = await verifyRemotePin(trimmed);
      if (ok) {
        onUnlock(trimmed);
      } else {
        setError('PIN invalide.');
      }
    } catch {
      setError('Impossible de vérifier le PIN (vérifie la configuration Supabase).');
    } finally {
      setChecking(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 p-4 text-slate-100">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm rounded-2xl border border-slate-800 bg-slate-900/90 p-6 shadow-2xl"
      >
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500 text-slate-950">
            <Lock className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-white">Élevage Dofus</h1>
            <p className="text-xs text-slate-400">Accès protégé par PIN</p>
          </div>
        </div>

        <label className="mb-1.5 block text-xs font-medium text-slate-300" htmlFor="app-pin">
          Code PIN
        </label>
        <input
          id="app-pin"
          type="password"
          autoFocus
          autoComplete="off"
          placeholder="Entrez le PIN commun"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-amber-500"
        />

        {error && (
          <p className="mt-2.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={checking || !value.trim()}
          className="mt-4 w-full rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {checking ? 'Vérification…' : 'Déverrouiller'}
        </button>
      </form>
    </div>
  );
}

function BreedingWorkspace({
  profile,
  mode,
  pin,
  onInvalidPin,
  onChangeMode,
  onSwitchProfile,
}: {
  profile: Profile;
  mode: AccessMode;
  pin: string | null;
  onInvalidPin: () => void;
  onChangeMode: (mode: AccessMode) => void;
  onSwitchProfile: () => void;
}) {
  const [species, setSpecies] = useState<Species>('dragodinde');
  const [tab, setTab] = useState<TabId>('trombi');
  const [preselectedPair, setPreselectedPair] = useState<{
    maleId: string;
    femaleId: string;
  } | null>(null);

  const readOnly = mode === 'readonly';
  const store = useBreedingStore(profile.id, readOnly, pin, onInvalidPin);
  const syncInfo = SYNC_LABEL[store.syncStatus];
  const catalog = useMemo(() => getCatalog(species), [species]);
  const speciesMounts = useMemo(
    () => store.mounts.filter((m) => m.species === species),
    [store.mounts, species]
  );

  // Badge count for active timers in sidebar
  const activeTimersCount = useMemo(
    () => store.enclos.filter((e) => e.endAt !== undefined).length,
    [store.enclos]
  );

  function handleOpenInSimulator(maleId: string, femaleId: string) {
    setPreselectedPair({ maleId, femaleId });
    setTab('sim');
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-950 text-slate-100 md:flex-row">
      {/* Sidebar */}
      <aside className="flex w-full shrink-0 flex-col border-b border-slate-800 bg-slate-900/80 md:sticky md:top-0 md:h-screen md:w-64 md:border-b-0 md:border-r">
        <div className="p-4">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500 font-bold text-slate-950">
              D
            </div>
            <div>
              <div className="text-sm font-bold text-white">Élevage Dofus</div>
              <div className="text-[11px] text-slate-400">
                Niv. Éleveur {store.breederLevel} · {store.unlockedEnclos} enclos
              </div>
            </div>
          </div>

          {/* Species selector */}
          <div className="mt-4">
            <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
              Espèce
            </div>
            <div className="grid grid-cols-3 gap-1 rounded-lg border border-slate-800 bg-slate-950 p-1">
              {(['dragodinde', 'volkorne', 'muldo'] as Species[]).map((sp) => (
                <button
                  key={sp}
                  type="button"
                  onClick={() => setSpecies(sp)}
                  className={`rounded-md py-1.5 text-xs font-semibold transition ${
                    species === sp
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {SPECIES_META[sp].short}
                </button>
              ))}
            </div>
            <div className="mt-1.5 text-[11px] text-slate-400">
              {SPECIES_META[species].countLabel}
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col md:overflow-visible">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`flex items-center justify-between gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition ${
                tab === id
                  ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                  : 'text-slate-400 border border-transparent hover:bg-slate-800/70 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Icon className="h-4 w-4" />
                {label}
              </span>
              {id === 'enclos' && activeTimersCount > 0 && (
                <span className="rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold text-slate-950">
                  {activeTimersCount}
                </span>
              )}
              {id === 'history' && store.history.filter((h) => h.species === species).length > 0 && (
                <span className="rounded-full bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300">
                  {store.history.filter((h) => h.species === species).length}
                </span>
              )}
            </button>
          ))}
        </nav>

        {/* Active profile footer */}
        <div className="mt-auto border-t border-slate-800 p-3">
          <div className="rounded-lg bg-slate-950/70 p-2.5">
            <div className="flex items-center gap-2.5">
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${profile.accentClass}`}
              >
                {profile.initial}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-sm font-semibold text-white">{profile.name}</span>
                  {readOnly && (
                    <span className="inline-flex items-center gap-0.5 rounded bg-sky-500/20 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-sky-300">
                      <Eye className="h-2.5 w-2.5" />
                      Lecture
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                  <span className={`h-1.5 w-1.5 rounded-full ${syncInfo.dot}`} />
                  <span>{syncInfo.text}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={onSwitchProfile}
                title="Changer de compte"
                className="flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs font-medium text-slate-300 transition hover:border-amber-500/50 hover:text-white"
              >
                <ArrowLeftRight className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Switch</span>
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-7xl flex-1 p-4 md:p-8">
        {readOnly && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-500/30 bg-sky-500/10 px-4 py-2.5 text-xs text-sky-200">
            <div className="flex items-center gap-2">
              <Eye className="h-4 w-4 shrink-0 text-sky-300" />
              <span>
                Mode <strong>lecture seule</strong> sur le compte <strong>{profile.name}</strong> —
                les modifications sont désactivées.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onChangeMode('edit')}
                className="rounded-md border border-sky-400/40 bg-sky-500/20 px-2.5 py-1 font-semibold text-sky-100 transition hover:bg-sky-500/30"
              >
                Passer en édition
              </button>
              <button
                type="button"
                onClick={onSwitchProfile}
                className="rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 font-medium text-slate-200 transition hover:text-white"
              >
                Switch
              </button>
            </div>
          </div>
        )}
        {tab === 'trombi' && (
          <TrombinoscopePage
            species={species}
            catalog={catalog}
            mounts={speciesMounts}
            enclos={store.enclos}
            unlockedEnclos={store.unlockedEnclos}
            onAddMountsBatch={store.addMountsBatch}
            onUpdateState={store.updateMountState}
            onDeleteMount={store.deleteMount}
            onAssignToEnclos={store.assignMountsToEnclos}
            onImportSeed={store.importSeedLouis}
            onExportJson={store.exportJson}
            onImportJson={store.importJson}
          />
        )}
        {tab === 'enclos' && (
          <EnclosPage
            breederLevel={store.breederLevel}
            unlockedEnclos={store.unlockedEnclos}
            enclos={store.enclos}
            mounts={speciesMounts}
            catalog={catalog}
            onSetBreederLevel={store.setBreederLevel}
            onAssignMounts={store.assignMountsToEnclos}
            onRemoveMount={store.removeMountFromEnclos}
            onUpdateTierMix={store.updateEnclosTierMix}
            onStartTimer={store.startEnclosTimer}
            onStopTimer={store.stopEnclosTimer}
            onMarkNotified={store.markEnclosNotified}
            onValidateBatch={store.validateEnclosBatchFeconde}
          />
        )}
        {tab === 'strategy' && (
          <StrategyPage
            species={species}
            catalog={catalog}
            mounts={speciesMounts}
            goals={store.goals}
            onOpenInSimulator={handleOpenInSimulator}
            onRecordBreeding={store.recordBreeding}
          />
        )}
        {tab === 'goals' && (
          <GoalsPage
            species={species}
            catalog={catalog}
            mounts={speciesMounts}
            goals={store.goals}
            onAddGoal={store.addGoal}
            onDeleteGoal={store.deleteGoal}
          />
        )}
        {tab === 'sim' && (
          <SimulatorPage
            species={species}
            catalog={catalog}
            mounts={speciesMounts}
            preselectedPair={preselectedPair}
            onClearPreselect={() => setPreselectedPair(null)}
            onRecordBreeding={store.recordBreeding}
            onAddExtraBaby={store.addExtraBabyToEvent}
          />
        )}
        {tab === 'history' && (
          <HistoryPage
            species={species}
            catalog={catalog}
            mounts={speciesMounts}
            history={store.history}
            onUndoEvent={store.undoBreedingEvent}
            onAddExtraBaby={store.addExtraBabyToEvent}
          />
        )}
        {tab === 'catalog' && <CatalogPage catalog={catalog} />}
      </main>
    </div>
  );
}

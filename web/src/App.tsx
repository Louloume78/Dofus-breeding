import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  AlertTriangle,
  Award,
  BookOpen,
  Compass,
  Dna,
  Download,
  Eye,
  FlaskConical,
  History,
  BarChart3,
  Coins,
  LayoutGrid,
  List,
  ListChecks,
  Lock,
  Moon,
  Package,
  Pencil,
  RefreshCw,
  Scale,
  Sun,
  Target,
  Timer,
  X,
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
import { fetchRemoteStateWithVersion, isSupabaseConfigured, verifyRemotePin } from './core/supabase';
import { APP_BUILD_DATE, APP_VERSION, formatFrDateTime } from './core/version';
import {
  loadLastSpecies,
  loadLastTab,
  loadThemeMode,
  loadViewMode,
  saveLastSpecies,
  saveLastTab,
  saveThemeMode,
  saveViewMode,
  type ThemeMode,
  type ViewMode,
} from './core/uiPrefs';
import { getSpeciesRepresentativeSprite } from './core/sprites';
import { unlockedEnclosCount } from './core/enclos';
import { ALL_CATALOG, getCatalog, SPECIES_META } from './data';
import { useBreedingStore, type SyncStatus } from './store/useBreedingStore';
import { useSharedStore } from './store/useSharedStore';
import { TrombinoscopePage } from './pages/TrombinoscopePage';
import { EnclosPage } from './pages/EnclosPage';
import { SimulatorPage } from './pages/SimulatorPage';
import { GoalsPage } from './pages/GoalsPage';
import { StrategyPage } from './pages/StrategyPage';
import { BalancePage } from './pages/BalancePage';
import { CloningPage } from './pages/CloningPage';
import { SuccesPage } from './pages/SuccesPage';
import { HistoryPage } from './pages/HistoryPage';
import { StatsPage } from './pages/StatsPage';
import { CatalogPage } from './pages/CatalogPage';
import { InventoryPage } from './pages/InventoryPage';
import { VentePage } from './pages/VentePage';
import { CommunWorkspace } from './pages/CommunWorkspace';

type TabId = 'trombi' | 'enclos' | 'inventory' | 'sim' | 'goals' | 'vente' | 'strategy' | 'balance' | 'cloning' | 'succes' | 'history' | 'stats' | 'catalog';

const TAB_IDS: readonly TabId[] = ['trombi', 'enclos', 'inventory', 'strategy', 'cloning', 'balance', 'goals', 'vente', 'succes', 'sim', 'history', 'stats', 'catalog'];

const TABS: Array<{ id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'trombi', label: 'Trombinoscope', icon: ListChecks },
  { id: 'enclos', label: 'Enclos', icon: Timer },
  { id: 'inventory', label: 'Inventaire', icon: Package },
  { id: 'strategy', label: 'Accouplement', icon: Compass },
  { id: 'cloning', label: 'Clonage', icon: Dna },
  { id: 'balance', label: 'Balance sexes', icon: Scale },
  { id: 'goals', label: 'Objectifs', icon: Target },
  { id: 'vente', label: 'Vente', icon: Coins },
  { id: 'succes', label: 'Succès', icon: Award },
  { id: 'sim', label: 'Simulateur', icon: FlaskConical },
  { id: 'history', label: 'Historique', icon: History },
  { id: 'stats', label: 'Stats', icon: BarChart3 },
  { id: 'catalog', label: 'Recettes', icon: BookOpen },
];

const SYNC_LABEL: Record<SyncStatus, { text: string; dot: string }> = {
  local: { text: 'Stockage local', dot: 'bg-slate-400' },
  loading: { text: 'Chargement…', dot: 'bg-amber-400 animate-pulse' },
  synced: { text: 'En ligne (sync)', dot: 'bg-emerald-400' },
  saving: { text: 'Sauvegarde…', dot: 'bg-amber-400 animate-pulse' },
  error: { text: 'Erreur sync', dot: 'bg-rose-400' },
  conflict: { text: 'Conflit détecté', dot: 'bg-rose-500 animate-pulse' },
};

export default function App() {
  const [pin, setPin] = useState<string | null>(() => (isSupabaseConfigured ? loadSavedPin() : null));
  const [session, setSession] = useState<ProfileSession | null>(loadActiveSession);
  const [communMode, setCommunMode] = useState<AccessMode | null>(() => {
    try {
      const saved = localStorage.getItem('dofus-elevage-commun-mode');
      return saved === 'edit' || saved === 'readonly' ? saved : null;
    } catch {
      return null;
    }
  });
  const [theme, setTheme] = useState<ThemeMode>(loadThemeMode);
  const [viewMode, setViewMode] = useState<ViewMode>(loadViewMode);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    saveThemeMode(theme);
  }, [theme]);

  useEffect(() => {
    saveViewMode(viewMode);
  }, [viewMode]);

  useEffect(() => {
    if (!document.documentElement.dataset.species) {
      document.documentElement.dataset.species = 'dragodinde';
    }
  }, []);

  function toggleTheme() {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }

  function handleSelectSession(profileId: ProfileId, mode: AccessMode) {
    try {
      localStorage.removeItem('dofus-elevage-commun-mode');
    } catch {
      // ignore
    }
    setCommunMode(null);
    const next: ProfileSession = { profileId, mode };
    saveActiveSession(next);
    setSession(next);
  }

  function handleSelectCommun(mode: AccessMode) {
    saveActiveSession(null);
    setSession(null);
    try {
      localStorage.setItem('dofus-elevage-commun-mode', mode);
    } catch {
      // ignore
    }
    setCommunMode(mode);
  }

  function handleSwitchProfile() {
    saveActiveSession(null);
    setSession(null);
    try {
      localStorage.removeItem('dofus-elevage-commun-mode');
    } catch {
      // ignore
    }
    setCommunMode(null);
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
    return <PinGate theme={theme} onToggleTheme={toggleTheme} onUnlock={handleUnlock} />;
  }

  if (communMode) {
    return (
      <CommunWorkspace
        mode={communMode}
        pin={pin}
        theme={theme}
        onToggleTheme={toggleTheme}
        onInvalidPin={handleLock}
        onChangeMode={handleSelectCommun}
        onSwitchProfile={handleSwitchProfile}
      />
    );
  }

  const profile = getProfileById(session?.profileId ?? null);

  if (!profile || !session) {
    return (
      <ProfilePickerScreen
        pin={pin}
        theme={theme}
        onToggleTheme={toggleTheme}
        onLock={handleLock}
        onSelectSession={handleSelectSession}
        onSelectCommun={handleSelectCommun}
      />
    );
  }

  return (
    <BreedingWorkspace
      key={`${profile.id}-${session.mode}`}
      profile={profile}
      mode={session.mode}
      pin={pin}
      theme={theme}
      viewMode={viewMode}
      onToggleTheme={toggleTheme}
      onChangeViewMode={setViewMode}
      onInvalidPin={handleLock}
      onChangeMode={(nextMode) => handleSelectSession(profile.id, nextMode)}
      onSwitchProfile={handleSwitchProfile}
    />
  );
}

function ProfilePickerScreen({
  pin,
  theme,
  onToggleTheme,
  onLock,
  onSelectSession,
  onSelectCommun,
}: {
  pin: string | null;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onLock: () => void;
  onSelectSession: (profileId: ProfileId, mode: AccessMode) => void;
  onSelectCommun: (mode: AccessMode) => void;
}) {
  const [dbDates, setDbDates] = useState<Partial<Record<ProfileId | 'commun', string | null>>>({});
  const [loadingDb, setLoadingDb] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured || !pin) return;
    let cancelled = false;
    setLoadingDb(true);
    const scopes: Array<ProfileId | 'commun'> = [...PROFILES.map((p) => p.id), 'commun'];
    Promise.all(
      scopes.map(async (scope) => {
        try {
          const env = await fetchRemoteStateWithVersion<unknown>(scope, pin);
          return [scope, env?.updatedAt ?? null] as const;
        } catch {
          return [scope, null] as const;
        }
      })
    ).then((entries) => {
      if (cancelled) return;
      const next: Partial<Record<ProfileId | 'commun', string | null>> = {};
      for (const [k, v] of entries) next[k] = v;
      setDbDates(next);
      setLoadingDb(false);
    });
    return () => {
      cancelled = true;
    };
  }, [pin]);

  const latestDbDate = useMemo(() => {
    const valid = Object.values(dbDates).filter((d): d is string => typeof d === 'string');
    if (valid.length === 0) return null;
    return valid.reduce((a, b) => (new Date(a).getTime() >= new Date(b).getTime() ? a : b));
  }, [dbDates]);

  return (
    <div
      className="flex min-h-screen items-center justify-center p-4"
      style={{ backgroundColor: 'var(--bg)', color: 'var(--text)' }}
    >
      <div className="app-card w-full max-w-md rounded-2xl p-6">
        <div className="mb-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500 text-lg font-bold text-slate-950 shadow-sm">
              D
            </div>
            <div>
              <h1 className="text-lg font-bold">Élevage Dofus</h1>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Qui se connecte ?
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleTheme}
              title="Basculer Sombre / Clair pro"
              className="app-chip inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium"
            >
              {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              {theme === 'dark' ? 'Clair' : 'Sombre'}
            </button>
            {isSupabaseConfigured && (
              <button
                type="button"
                onClick={onLock}
                title="Verrouiller l'accès"
                className="app-chip inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium"
              >
                <Lock className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="space-y-3">
          {PROFILES.map((p) => (
            <div key={p.id} className="app-soft rounded-xl p-4">
              <div className="flex items-center gap-3.5">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold ${p.accentClass}`}
                >
                  {p.initial}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-semibold">{p.name}</div>
                  {isSupabaseConfigured && (
                    <div className="text-[11px]" style={{ color: 'var(--text-faint)' }}>
                      DB : {loadingDb ? 'chargement…' : formatFrDateTime(dbDates[p.id])}
                    </div>
                  )}
                </div>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onSelectSession(p.id, 'edit')}
                  className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-amber-500 px-3 py-2 text-xs font-semibold text-slate-950 transition hover:bg-amber-400"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Éditer
                </button>
                <button
                  type="button"
                  onClick={() => onSelectSession(p.id, 'readonly')}
                  className="app-chip flex cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold"
                >
                  <Eye className="h-3.5 w-3.5" />
                  Lecture seule
                </button>
              </div>
            </div>
          ))}

          <div className="app-soft rounded-xl border border-emerald-500/40 p-4">
            <div className="flex items-center gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-sm font-bold text-slate-950">
                C
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 font-semibold">
                  Commun
                  <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-400">
                    Partagé
                  </span>
                </div>
                <div className="truncate text-xs" style={{ color: 'var(--text-muted)' }}>
                  Prix carburants, ressources &amp; métiers
                </div>
                {isSupabaseConfigured && (
                  <div className="text-[11px]" style={{ color: 'var(--text-faint)' }}>
                    DB : {loadingDb ? 'chargement…' : formatFrDateTime(dbDates.commun)}
                  </div>
                )}
              </div>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onSelectCommun('edit')}
                className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-2 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400"
              >
                <Pencil className="h-3.5 w-3.5" />
                Éditer
              </button>
              <button
                type="button"
                onClick={() => onSelectCommun('readonly')}
                className="app-chip flex cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold"
              >
                <Eye className="h-3.5 w-3.5" />
                Lecture seule
              </button>
            </div>
          </div>
        </div>

        <p className="mt-5 text-center text-[11px]" style={{ color: 'var(--text-faint)' }}>
          Chaque compte possède ses propres montures, enclos, objectifs et historique.
        </p>

        <div
          className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-[11px]"
          style={{ borderColor: 'var(--border)', color: 'var(--text-faint)' }}
        >
          <span>
            Version <strong>v{APP_VERSION}</strong> · MAJ {formatFrDateTime(APP_BUILD_DATE)}
          </span>
          {isSupabaseConfigured && (
            <span>
              DB : {loadingDb ? 'chargement…' : formatFrDateTime(latestDbDate)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

function PinGate({
  theme,
  onToggleTheme,
  onUnlock,
}: {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onUnlock: (pin: string) => void;
}) {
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
    <div
      className="flex min-h-screen items-center justify-center p-4"
      style={{ backgroundColor: 'var(--bg)', color: 'var(--text)' }}
    >
      <form onSubmit={handleSubmit} className="app-card w-full max-w-sm rounded-2xl p-6">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500 text-slate-950 shadow-sm">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold">Élevage Dofus</h1>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Accès protégé par PIN
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleTheme}
            title="Basculer Sombre / Clair pro"
            className="app-chip inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1.5 text-xs"
          >
            {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          </button>
        </div>

        <label className="mb-1.5 block text-xs font-medium" style={{ color: 'var(--text-muted)' }} htmlFor="app-pin">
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
          className="app-input w-full rounded-lg px-3 py-2.5 text-sm"
        />

        {error && (
          <p
            className="mt-2.5 rounded-lg border px-3 py-2 text-xs"
            style={{
              backgroundColor: 'var(--state-sterile-bg)',
              borderColor: 'var(--state-sterile-bd)',
              color: 'var(--state-sterile-fg)',
            }}
          >
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={checking || !value.trim()}
          className="mt-4 w-full cursor-pointer rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-50"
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
  theme,
  viewMode,
  onToggleTheme,
  onChangeViewMode,
  onInvalidPin,
  onChangeMode,
  onSwitchProfile,
}: {
  profile: Profile;
  mode: AccessMode;
  pin: string | null;
  theme: ThemeMode;
  viewMode: ViewMode;
  onToggleTheme: () => void;
  onChangeViewMode: (next: ViewMode) => void;
  onInvalidPin: () => void;
  onChangeMode: (mode: AccessMode) => void;
  onSwitchProfile: () => void;
}) {
  const [species, setSpecies] = useState<Species>(() => loadLastSpecies(profile.id));
  const [tab, setTab] = useState<TabId>(() => loadLastTab(profile.id, TAB_IDS, 'trombi'));
  const [heavyEditActive, setHeavyEditActive] = useState(false);
  const [preselectedPair, setPreselectedPair] = useState<{
    maleId: string;
    femaleId: string;
  } | null>(null);
  const [strategyFocus, setStrategyFocus] = useState<{
    defId: string;
    goalId?: string;
    isIntermediate?: boolean;
  } | null>(null);
  const [achievementToasts, setAchievementToasts] = useState<
    Array<{ id: string; species: Species; name: string; gen: number }>
  >([]);

  const handleAchievementUnlocked = useCallback((sp: Species, defId: string) => {
    const def = getCatalog(sp).find((d) => d.id === defId);
    if (!def) return;
    const toastId = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setAchievementToasts((prev) => [...prev, { id: toastId, species: sp, name: def.name, gen: def.gen }]);
    window.setTimeout(() => {
      setAchievementToasts((prev) => prev.filter((t) => t.id !== toastId));
    }, 4500);
  }, []);

  function confirmLeaveHeavyEdit() {
    if (!heavyEditActive) return true;
    const ok = window.confirm(
      'Le mode édition lourde est actif. Si vous changez d’onglet, les modifications non validées seront annulées. Continuer ?'
    );
    if (ok) setHeavyEditActive(false);
    return ok;
  }

  useEffect(() => {
    document.documentElement.dataset.species = species;
    saveLastSpecies(profile.id, species);
  }, [profile.id, species]);

  useEffect(() => {
    saveLastTab(profile.id, tab);
  }, [profile.id, tab]);

  const readOnly = mode === 'readonly';
  const store = useBreedingStore(profile.id, readOnly, pin, onInvalidPin, handleAchievementUnlocked);
  const shared = useSharedStore(pin, onInvalidPin, readOnly);

  const sharedEleveurLevel = shared.state.professions.find((p) => p.name === 'Éleveur')?.[profile.id];
  const syncedBreederLevel =
    shared.syncStatus !== 'loading' && typeof sharedEleveurLevel === 'number'
      ? sharedEleveurLevel
      : store.breederLevel;
  const syncedUnlockedEnclos = unlockedEnclosCount(syncedBreederLevel);

  useEffect(() => {
    if (
      !readOnly &&
      shared.syncStatus === 'synced' &&
      store.syncStatus === 'synced' &&
      typeof sharedEleveurLevel === 'number' &&
      sharedEleveurLevel !== store.breederLevel
    ) {
      store.setBreederLevel(sharedEleveurLevel);
    }
  }, [readOnly, shared.syncStatus, store.syncStatus, sharedEleveurLevel, store.breederLevel, store.setBreederLevel]);

  function handleDownloadLocalBackup() {
    try {
      const blob = new Blob([store.exportJson()], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `elevage-${profile.id}-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      // ignore
    }
  }

  function handleSetBreederLevel(lvl: number) {
    store.setBreederLevel(lvl);
    shared.setProfessionLevel('Éleveur', profile.id, lvl);
  }

  const syncInfo = SYNC_LABEL[store.syncStatus];
  const catalog = useMemo(() => getCatalog(species), [species]);
  const speciesMounts = useMemo(
    () => store.mounts.filter((m) => m.species === species),
    [store.mounts, species]
  );

  const activeTimersCount = useMemo(
    () => store.enclos.filter((e) => e.endAt !== undefined).length,
    [store.enclos]
  );

  function handleOpenInSimulator(maleId: string, femaleId: string) {
    setPreselectedPair({ maleId, femaleId });
    setTab('sim');
  }

  function handleOpenGoalInStrategy(target: {
    defId: string;
    goalId?: string;
    isIntermediate?: boolean;
  }) {
    setStrategyFocus(target);
    setTab('strategy');
  }

  return (
    <div
      className="flex min-h-screen flex-col md:flex-row"
      style={{ backgroundColor: 'var(--bg)', color: 'var(--text)' }}
    >
      {/* Sidebar */}
      <aside
        className="flex w-full shrink-0 flex-col border-b md:sticky md:top-0 md:h-screen md:w-64 md:border-r md:border-b-0"
        style={{ backgroundColor: 'var(--sidebar)', borderColor: 'var(--border)' }}
      >
        <div className="space-y-4 p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500 font-bold text-slate-950 shadow-sm">
                D
              </div>
              <div>
                <div className="text-sm font-bold leading-tight">Élevage Dofus</div>
                <div className="text-[11px]" style={{ color: 'var(--text-faint)' }}>
                  Niv. {syncedBreederLevel} · {syncedUnlockedEnclos} enclos
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleTheme}
              title="Basculer Sombre / Clair pro"
              className="app-chip inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium"
            >
              {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{theme === 'dark' ? 'Clair' : 'Sombre'}</span>
            </button>
          </div>

          {/* Species selector */}
          <div>
            <div
              className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider"
              style={{ color: 'var(--text-faint)' }}
            >
              Espèce
            </div>
            <div
              className="grid grid-cols-3 gap-1 rounded-lg border p-1"
              style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
            >
              {(['dragodinde', 'muldo', 'volkorne'] as Species[]).map((sp) => {
                const active = species === sp;
                return (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => {
                      if (sp !== species && !confirmLeaveHeavyEdit()) return;
                      setStrategyFocus(null);
                      setSpecies(sp);
                    }}
                    className="flex cursor-pointer items-center justify-center gap-1 rounded-md py-1.5 text-xs font-semibold transition"
                    style={
                      active
                        ? { backgroundColor: 'var(--sp)', color: 'var(--sp-ink)' }
                        : { color: 'var(--text-muted)' }
                    }
                  >
                    <img
                      src={getSpeciesRepresentativeSprite(sp)}
                      alt=""
                      className="h-4 w-4 object-contain"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                    {SPECIES_META[sp].short}
                  </button>
                );
              })}
            </div>
            <div
              className="mt-1.5 flex items-center gap-1.5 text-[11px]"
              style={{ color: 'var(--text-muted)' }}
            >
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: 'var(--sp)' }} />
              <span>{SPECIES_META[species].countLabel}</span>
            </div>
          </div>

          {/* Global View Mode Toggle */}
          <div>
            <div
              className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider"
              style={{ color: 'var(--text-faint)' }}
            >
              Mode d'affichage
            </div>
            <div
              className="grid grid-cols-2 gap-1 rounded-lg border p-1"
              style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
            >
              <button
                type="button"
                onClick={() => {
                  if (viewMode !== 'visual' && !confirmLeaveHeavyEdit()) return;
                  onChangeViewMode('visual');
                }}
                className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-semibold transition"
                style={
                  viewMode === 'visual'
                    ? {
                        backgroundColor: 'var(--surface)',
                        color: 'var(--text)',
                        boxShadow: '0 1px 2px rgba(0,0,0,0.18)',
                      }
                    : { color: 'var(--text-muted)' }
                }
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                Visuel
              </button>
              <button
                type="button"
                onClick={() => onChangeViewMode('fast')}
                className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-semibold transition"
                style={
                  viewMode === 'fast'
                    ? {
                        backgroundColor: 'var(--surface)',
                        color: 'var(--text)',
                        boxShadow: '0 1px 2px rgba(0,0,0,0.18)',
                      }
                    : { color: 'var(--text-muted)' }
                }
              >
                <List className="h-3.5 w-3.5" />
                Rapide
              </button>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 md:min-h-0 md:flex-1 md:flex-col md:overflow-x-hidden md:overflow-y-auto">
          {TABS.map(({ id, label, icon: Icon }) => {
            const active = tab === id;
            const historyCount =
              id === 'history' ? store.history.filter((h) => h.species === species).length : 0;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  if (id !== tab && !confirmLeaveHeavyEdit()) return;
                  setTab(id);
                }}
                className="flex cursor-pointer items-center justify-between gap-2 whitespace-nowrap rounded-lg border px-3 py-2 text-sm transition"
                style={
                  active
                    ? {
                        backgroundColor: 'var(--sp-soft)',
                        borderColor: 'var(--sp-border)',
                        color: 'var(--sp-text)',
                        fontWeight: 600,
                      }
                    : {
                        borderColor: 'transparent',
                        color: 'var(--text-muted)',
                      }
                }
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4" />
                  {label}
                </span>
                {id === 'trombi' && speciesMounts.length > 0 && (
                  <span
                    className="rounded-full px-1.5 py-0.5 text-[10px] font-semibold"
                    style={{ backgroundColor: 'var(--surface-2)', color: 'var(--text-muted)' }}
                  >
                    {speciesMounts.length}
                  </span>
                )}
                {id === 'enclos' && activeTimersCount > 0 && (
                  <span
                    className="rounded-full px-1.5 py-0.5 text-[10px] font-bold"
                    style={{ backgroundColor: 'var(--sp)', color: 'var(--sp-ink)' }}
                  >
                    {activeTimersCount}
                  </span>
                )}
                {id === 'history' && historyCount > 0 && (
                  <span
                    className="rounded-full px-1.5 py-0.5 text-[10px] font-semibold"
                    style={{ backgroundColor: 'var(--surface-2)', color: 'var(--text-muted)' }}
                  >
                    {historyCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Active profile footer */}
        <div className="mt-auto border-t p-3" style={{ borderColor: 'var(--border)' }}>
          <div className="app-soft rounded-xl p-2.5">
            <div className="flex items-center gap-2.5">
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${profile.accentClass}`}
              >
                {profile.initial}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-sm font-semibold">{profile.name}</span>
                  {readOnly && (
                    <span
                      className="inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide"
                      style={{
                        backgroundColor: 'var(--state-fertile-bg)',
                        color: 'var(--state-fertile-fg)',
                      }}
                    >
                      <Eye className="h-2.5 w-2.5" />
                      Lecture
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5 text-[10px]" style={{ color: 'var(--text-faint)' }}>
                  <span className={`h-1.5 w-1.5 rounded-full ${syncInfo.dot}`} />
                  <span>{syncInfo.text}</span>
                  {isSupabaseConfigured && (
                    <button
                      type="button"
                      onClick={() => {
                        store.refreshFromRemote();
                        shared.refreshFromRemote();
                      }}
                      title="Rafraîchir depuis Supabase"
                      className="ml-0.5 inline-flex cursor-pointer items-center rounded p-0.5 hover:opacity-80"
                    >
                      <RefreshCw
                        className={`h-2.5 w-2.5 ${store.syncStatus === 'loading' ? 'animate-spin' : ''}`}
                      />
                    </button>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={onSwitchProfile}
                title="Changer de compte"
                className="app-chip flex cursor-pointer items-center gap-1 rounded-md px-2 py-1.5 text-xs font-medium"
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
        {(store.syncStatus === 'conflict' || shared.syncStatus === 'conflict') && (
          <div
            className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs"
            style={{
              backgroundColor: 'rgba(244, 63, 94, 0.12)',
              borderColor: 'rgba(244, 63, 94, 0.45)',
              color: 'var(--text)',
            }}
          >
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <div>
                <div className="font-semibold text-rose-300">
                  Conflit de synchronisation détecté
                  {store.syncStatus === 'conflict' && shared.syncStatus === 'conflict'
                    ? ' (profil et espace commun)'
                    : shared.syncStatus === 'conflict'
                    ? ' (espace commun)'
                    : ` (profil ${profile.name})`}
                </div>
                <p className="mt-0.5 opacity-90">
                  Une version plus récente existe en ligne (modifiée depuis un autre appareil ou onglet).
                  Aucune donnée en ligne n&apos;a été écrasée.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {store.syncStatus === 'conflict' && (
                <button
                  type="button"
                  onClick={handleDownloadLocalBackup}
                  className="app-chip inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium"
                >
                  <Download className="h-3.5 w-3.5" />
                  Exporter local (.json)
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  if (store.syncStatus === 'conflict') store.refreshFromRemote();
                  if (shared.syncStatus === 'conflict') shared.refreshFromRemote();
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-rose-500 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-rose-400"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Charger la version en ligne
              </button>
            </div>
          </div>
        )}
        {readOnly && (
          <div
            className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-2.5 text-xs"
            style={{
              backgroundColor: 'var(--state-fertile-bg)',
              borderColor: 'var(--state-fertile-bd)',
              color: 'var(--state-fertile-fg)',
            }}
          >
            <div className="flex items-center gap-2">
              <Eye className="h-4 w-4 shrink-0" />
              <span>
                Mode <strong>lecture seule</strong> sur le compte <strong>{profile.name}</strong> —
                les modifications sont désactivées.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onChangeMode('edit')}
                className="app-btn-primary cursor-pointer rounded-md px-2.5 py-1 text-xs"
              >
                Passer en édition
              </button>
              <button
                type="button"
                onClick={onSwitchProfile}
                className="app-chip cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium"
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
            unlockedEnclos={syncedUnlockedEnclos}
            salePipeline={store.salePipeline}
            viewMode={viewMode}
            onAddMountsBatch={store.addMountsBatch}
            onUpdateState={store.updateMountState}
            onUpdateMount={store.updateMount}
            onDeleteMount={store.deleteMount}
            onAssignToEnclos={store.assignMountsToEnclos}
            onExportJson={store.exportJson}
            onImportJson={store.importJson}
            onHeavyEditChange={setHeavyEditActive}
          />
        )}
        {tab === 'enclos' && (
          <EnclosPage
            species={species}
            breederLevel={syncedBreederLevel}
            unlockedEnclos={syncedUnlockedEnclos}
            enclos={store.enclos}
            mounts={speciesMounts}
            catalog={catalog}
            allMounts={store.mounts}
            allCatalog={ALL_CATALOG}
            goals={store.goals}
            unlockedDefIds={store.unlockedDefIds}
            mountSalePrices={shared.state.mountSalePrices ?? {}}
            viewMode={viewMode}
            onSetBreederLevel={handleSetBreederLevel}
            onAssignMounts={store.assignMountsToEnclos}
            onRemoveMount={store.removeMountFromEnclos}
            onUpdateTierMix={store.updateEnclosTierMix}
            onStartTimer={store.startEnclosTimer}
            onStopTimer={store.stopEnclosTimer}
            onMarkNotified={store.markEnclosNotified}
            onAdvanceStage={store.advanceEnclosStage}
            onValidateBatch={(enclosId) => {
              const target = store.enclos.find((en) => en.id === enclosId);
              store.validateEnclosBatchFeconde(enclosId);
              if (target && !readOnly) {
                shared.deductInventoryPoints(profile.id, target.tierMix, [2, 3, 4], 20);
              }
            }}
          />
        )}
        {tab === 'inventory' && (
          <InventoryPage
            profileId={profile.id}
            profileName={profile.name}
            inventory={shared.state.inventories[profile.id]}
            readOnly={readOnly}
            onSetCell={shared.setInventoryCell}
          />
        )}
        {tab === 'strategy' && (
          <StrategyPage
            species={species}
            catalog={catalog}
            mounts={speciesMounts}
            goals={store.goals}
            unlockedDefIds={store.unlockedDefIds}
            mountSalePrices={shared.state.mountSalePrices ?? {}}
            viewMode={viewMode}
            focusTarget={strategyFocus}
            onClearFocus={() => setStrategyFocus(null)}
            onOpenInSimulator={handleOpenInSimulator}
            onRecordBreeding={store.recordBreeding}
            onAddExtraBaby={store.addExtraBabyToEvent}
          />
        )}
        {tab === 'balance' && (
          <BalancePage
            species={species}
            catalog={catalog}
            mounts={speciesMounts}
            goals={store.goals}
            unlockedDefIds={store.unlockedDefIds}
          />
        )}
        {tab === 'cloning' && (
          <CloningPage
            species={species}
            catalog={catalog}
            mounts={speciesMounts}
            goals={store.goals}
            unlockedDefIds={store.unlockedDefIds}
            unlockedEnclos={syncedUnlockedEnclos}
            mountSalePrices={shared.state.mountSalePrices ?? {}}
            salePipeline={store.salePipeline}
            readOnly={readOnly}
            onClone={store.cloneMounts}
          />
        )}
        {tab === 'succes' && (
          <SuccesPage
            species={species}
            catalog={catalog}
            unlockedDefIds={store.unlockedDefIds}
            onToggleUnlocked={store.toggleUnlockedDefId}
            onSetUnlockedBatch={store.setUnlockedDefIdsBatch}
          />
        )}
        {tab === 'goals' && (
          <GoalsPage
            species={species}
            catalog={catalog}
            mounts={speciesMounts}
            goals={store.goals}
            viewMode={viewMode}
            onAddGoal={store.addGoal}
            onDeleteGoal={store.deleteGoal}
            onOpenInStrategy={handleOpenGoalInStrategy}
          />
        )}
        {tab === 'vente' && (
          <VentePage
            species={species}
            catalog={catalog}
            mounts={speciesMounts}
            goals={store.goals}
            unlockedDefIds={store.unlockedDefIds}
            salePipeline={store.salePipeline}
            mountSalePrices={shared.state.mountSalePrices ?? {}}
            readOnly={readOnly}
            onSetMountSalePrice={(defId, price) =>
              shared.setMountSalePrice(defId, price, profile.id)
            }
            onSetMountSellability={(defId, sellability) =>
              shared.setMountSaleSellability(defId, sellability, profile.id)
            }
            onAddToSalePipeline={store.addToSalePipeline}
            onUpdateSaleItem={store.updateSalePipelineItem}
            onConfirmSaleItem={store.confirmSaleItem}
            onRemoveSaleItem={store.removeFromSalePipeline}
            onAddGoal={store.addGoal}
          />
        )}
        {tab === 'sim' && (
          <SimulatorPage
            species={species}
            catalog={catalog}
            mounts={speciesMounts}
            viewMode={viewMode}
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
            viewMode={viewMode}
            onUndoEvent={store.undoBreedingEvent}
          />
        )}
        {tab === 'stats' && (
          <StatsPage
            species={species}
            activeProfileId={profile.id}
            activeProfileStats={store.breedingStats}
            pin={pin}
          />
        )}
        {tab === 'catalog' && (
          <CatalogPage species={species} catalog={catalog} mounts={speciesMounts} viewMode={viewMode} />
        )}
      </main>

      {achievementToasts.length > 0 && (
        <div
          aria-live="polite"
          className="pointer-events-none fixed top-4 right-4 z-50 flex flex-col gap-2"
        >
          {achievementToasts.map((t) => (
            <div
              key={t.id}
              className="pointer-events-auto flex items-center gap-3 rounded-xl border border-emerald-500/40 bg-slate-900/95 px-4 py-3 text-slate-100 shadow-xl backdrop-blur-md"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-400">
                <Award className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
                  Succès débloqué !
                </div>
                <div className="truncate text-sm font-bold">
                  {t.name} <span className="font-mono text-xs text-slate-400">G{t.gen}</span>
                </div>
              </div>
              <button
                type="button"
                aria-label="Fermer la notification"
                onClick={() =>
                  setAchievementToasts((prev) => prev.filter((item) => item.id !== t.id))
                }
                className="ml-1 cursor-pointer rounded-md p-1 text-slate-400 transition hover:bg-slate-800 hover:text-slate-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

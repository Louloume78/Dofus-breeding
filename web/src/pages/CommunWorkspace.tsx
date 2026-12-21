import { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Eye,
  Flame,
  GraduationCap,
  Lock,
  Moon,
  Package,
  Pencil,
  RefreshCw,
  Sparkles,
  Sun,
} from 'lucide-react';
import type { AccessMode } from '../core/profiles';
import type { ThemeMode } from '../core/uiPrefs';
import { isSupabaseConfigured } from '../core/supabase';
import type { SyncStatus } from '../store/useBreedingStore';
import { useSharedStore } from '../store/useSharedStore';
import { FuelPricesPage } from './FuelPricesPage';
import { OptimakinaPage } from './OptimakinaPage';
import { ResourcesPage } from './ResourcesPage';
import { MakinaResourcesPage } from './MakinaResourcesPage';
import { ProfessionsPage } from './ProfessionsPage';

type CommunTabId = 'fuel' | 'optimakina' | 'resources' | 'makina-resources' | 'professions';

const COMMUN_TABS: Array<{
  id: CommunTabId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'fuel', label: 'Prix Carburants', icon: Flame },
  { id: 'resources', label: 'Ressources & Recettes', icon: Package },
  { id: 'optimakina', label: 'Optimakina', icon: Sparkles },
  { id: 'makina-resources', label: 'Ressources Optimakina', icon: Package },
  { id: 'professions', label: 'Niveaux & Métiers', icon: GraduationCap },
];

const SYNC_LABEL: Record<SyncStatus, { text: string; dot: string }> = {
  local: { text: 'Stockage local', dot: 'bg-slate-400' },
  loading: { text: 'Chargement…', dot: 'bg-amber-400 animate-pulse' },
  synced: { text: 'En ligne (sync)', dot: 'bg-emerald-400' },
  saving: { text: 'Sauvegarde…', dot: 'bg-amber-400 animate-pulse' },
  error: { text: 'Erreur sync', dot: 'bg-rose-400' },
  conflict: { text: 'Conflit détecté', dot: 'bg-rose-500 animate-pulse' },
};

interface Props {
  mode: AccessMode;
  pin: string | null;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onInvalidPin: () => void;
  onChangeMode: (nextMode: AccessMode) => void;
  onSwitchProfile: () => void;
}

export function CommunWorkspace({
  mode,
  pin,
  theme,
  onToggleTheme,
  onInvalidPin,
  onChangeMode,
  onSwitchProfile,
}: Props) {
  const [tab, setTab] = useState<CommunTabId>('fuel');
  const [recipeFilter, setRecipeFilter] = useState<{
    label: string;
    ingredients: string[];
  } | null>(null);
  const [makinaRecipeFilter, setMakinaRecipeFilter] = useState<{
    label: string;
    ingredients: string[];
  } | null>(null);
  const readOnly = mode === 'readonly';
  const shared = useSharedStore(pin, onInvalidPin, readOnly);
  const syncMeta = SYNC_LABEL[shared.syncStatus];

  function handleInspectIngredients(ingredients: string[], recipeLabel: string) {
    setRecipeFilter({ label: recipeLabel, ingredients });
    setTab('resources');
  }

  function handleInspectMakinaIngredients(ingredients: string[], recipeLabel: string) {
    setMakinaRecipeFilter({ label: recipeLabel, ingredients });
    setTab('makina-resources');
  }

  return (
    <div
      className="min-h-screen"
      style={{ backgroundColor: 'var(--bg)', color: 'var(--text)' }}
    >
      {/* Top header */}
      <header
        className="sticky top-0 z-20 border-b backdrop-blur-md"
        style={{
          backgroundColor: 'color-mix(in srgb, var(--sidebar) 92%, transparent)',
          borderColor: 'var(--border)',
        }}
      >
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500 text-sm font-bold text-slate-950">
              C
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-bold">Espace Commun</h1>
                <span
                  className="inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px]"
                  style={{
                    backgroundColor: 'var(--surface-2)',
                    borderColor: 'var(--border)',
                    color: 'var(--text-muted)',
                  }}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${syncMeta.dot}`} />
                  {syncMeta.text}
                  {isSupabaseConfigured && (
                    <button
                      type="button"
                      onClick={() => shared.refreshFromRemote()}
                      title="Rafraîchir depuis Supabase"
                      className="ml-0.5 inline-flex cursor-pointer items-center rounded p-0.5 hover:opacity-80"
                    >
                      <RefreshCw
                        className={`h-3 w-3 ${shared.syncStatus === 'loading' ? 'animate-spin' : ''}`}
                      />
                    </button>
                  )}
                </span>
              </div>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Prix carburants, ressources &amp; métiers partagés (Louis / Vincent)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => onChangeMode(readOnly ? 'edit' : 'readonly')}
              className="app-chip inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium"
              title="Basculer Édition / Lecture seule"
            >
              {readOnly ? <Eye className="h-3.5 w-3.5" /> : <Pencil className="h-3.5 w-3.5" />}
              {readOnly ? 'Lecture seule' : 'Édition'}
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              className="app-chip inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium"
              title="Basculer Sombre / Clair"
            >
              {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={onSwitchProfile}
              className="app-chip inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" />
              Changer d&apos;espace
            </button>
            {isSupabaseConfigured && (
              <button
                type="button"
                onClick={onInvalidPin}
                className="app-chip inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium"
                title="Verrouiller"
              >
                <Lock className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Sub-tabs */}
        <div className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 pb-2.5">
          {COMMUN_TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-medium transition"
                style={{
                  backgroundColor: active ? 'var(--sp-soft)' : 'transparent',
                  borderColor: active ? 'var(--sp-border)' : 'transparent',
                  color: active ? 'var(--sp-text)' : 'var(--text-muted)',
                }}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-5">
        {shared.syncStatus === 'conflict' && (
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
                  Conflit de synchronisation détecté (espace commun)
                </div>
                <p className="mt-0.5 opacity-90">
                  Les champs horodatés (prix) sont fusionnés automatiquement, mais un champ non horodaté
                  (inventaires, métiers ou niveaux) a été modifié sur un autre appareil. Aucune donnée
                  en ligne n&apos;a été écrasée.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => shared.refreshFromRemote()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-rose-500 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-rose-400"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Charger la version en ligne
            </button>
          </div>
        )}
        {readOnly && (
          <div
            className="mb-4 rounded-xl border px-3.5 py-2 text-xs"
            style={{
              backgroundColor: 'var(--surface)',
              borderColor: 'var(--border)',
              color: 'var(--text-muted)',
            }}
          >
            Mode <strong>lecture seule</strong> activé — les prix et niveaux ne sont pas modifiables.
          </div>
        )}

        {tab === 'fuel' && (
          <FuelPricesPage
            state={shared.state}
            readOnly={readOnly}
            onSetPrice={shared.setFuelMarketPrice}
            onTouchRow={shared.touchFuelRow}
            onTouchEffect={shared.touchFuelEffect}
            onUpdateSettings={shared.updateFuelSettings}
            onAddToInventory={shared.addInventoryQuantity}
            onInspectIngredients={handleInspectIngredients}
          />
        )}
        {tab === 'optimakina' && (
          <OptimakinaPage
            state={shared.state}
            readOnly={readOnly}
            onSetPrice={shared.setOptimakinaPrice}
            onTouchRow={shared.touchOptimakinaRow}
            onInspectIngredients={handleInspectMakinaIngredients}
          />
        )}
        {tab === 'resources' && (
          <ResourcesPage
            state={shared.state}
            readOnly={readOnly}
            onSetResourcePrice={shared.setResourcePrice}
            onTouchResource={shared.touchResource}
            recipeFilter={recipeFilter}
            onClearRecipeFilter={() => setRecipeFilter(null)}
          />
        )}
        {tab === 'makina-resources' && (
          <MakinaResourcesPage
            state={shared.state}
            readOnly={readOnly}
            onSetResourcePrice={shared.setResourcePrice}
            onTouchResource={shared.touchResource}
            recipeFilter={makinaRecipeFilter}
            onClearRecipeFilter={() => setMakinaRecipeFilter(null)}
          />
        )}
        {tab === 'professions' && (
          <ProfessionsPage
            state={shared.state}
            readOnly={readOnly}
            onSetProfessionLevel={shared.setProfessionLevel}
            onSetCharacterLevel={shared.setCharacterLevel}
          />
        )}
      </main>
    </div>
  );
}

import type { ProfileId } from './profiles';
import type { Species } from './types';

export type ThemeMode = 'dark' | 'light';
export type ViewMode = 'visual' | 'fast';
export type TrombiLayout = 'cards' | 'table';

const THEME_KEY = 'dofus-breeding-theme';
const VIEW_MODE_KEY = 'dofus-breeding-view-mode';
const TROMBI_LAYOUT_KEY = 'dofus-breeding-trombi-layout';
const LAST_SPECIES_KEY = 'dofus-breeding-last-species';
const LAST_TAB_KEY = 'dofus-breeding-last-tab';

const VALID_SPECIES: Species[] = ['dragodinde', 'volkorne', 'muldo'];

export function loadLastSpecies(profileId: ProfileId): Species {
  try {
    const raw = localStorage.getItem(`${LAST_SPECIES_KEY}:${profileId}`);
    if (raw && VALID_SPECIES.includes(raw as Species)) {
      return raw as Species;
    }
    return 'dragodinde';
  } catch {
    return 'dragodinde';
  }
}

export function saveLastSpecies(profileId: ProfileId, species: Species): void {
  try {
    localStorage.setItem(`${LAST_SPECIES_KEY}:${profileId}`, species);
  } catch {
    // ignore
  }
}

export function loadLastTab<T extends string>(profileId: ProfileId, validTabs: readonly T[], fallback: T): T {
  try {
    const raw = localStorage.getItem(`${LAST_TAB_KEY}:${profileId}`);
    if (raw && (validTabs as readonly string[]).includes(raw)) {
      return raw as T;
    }
    return fallback;
  } catch {
    return fallback;
  }
}

export function saveLastTab(profileId: ProfileId, tab: string): void {
  try {
    localStorage.setItem(`${LAST_TAB_KEY}:${profileId}`, tab);
  } catch {
    // ignore
  }
}

export function loadThemeMode(): ThemeMode {
  try {
    const raw = localStorage.getItem(THEME_KEY);
    return raw === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export function saveThemeMode(theme: ThemeMode): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // ignore
  }
}

export function loadViewMode(): ViewMode {
  try {
    const raw = localStorage.getItem(VIEW_MODE_KEY);
    return raw === 'fast' ? 'fast' : 'visual';
  } catch {
    return 'visual';
  }
}

export function saveViewMode(mode: ViewMode): void {
  try {
    localStorage.setItem(VIEW_MODE_KEY, mode);
  } catch {
    // ignore
  }
}

export function loadTrombiLayout(): TrombiLayout {
  try {
    const raw = localStorage.getItem(TROMBI_LAYOUT_KEY);
    return raw === 'table' ? 'table' : 'cards';
  } catch {
    return 'cards';
  }
}

export function saveTrombiLayout(layout: TrombiLayout): void {
  try {
    localStorage.setItem(TROMBI_LAYOUT_KEY, layout);
  } catch {
    // ignore
  }
}

export type ThemeMode = 'dark' | 'light';
export type ViewMode = 'visual' | 'fast';

const THEME_KEY = 'dofus-breeding-theme';
const VIEW_MODE_KEY = 'dofus-breeding-view-mode';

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

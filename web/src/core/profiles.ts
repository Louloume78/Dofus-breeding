export type ProfileId = 'louis' | 'vincent';
export type AccessMode = 'edit' | 'readonly';

export interface Profile {
  id: ProfileId;
  name: string;
  initial: string;
  description: string;
  defaultBreederLevel: number;
  seedLouis: boolean;
  accentClass: string;
}

export interface ProfileSession {
  profileId: ProfileId;
  mode: AccessMode;
}

export const PROFILES: Profile[] = [
  {
    id: 'louis',
    name: 'Louis',
    initial: 'L',
    description: 'Élevage principal (seed Louis)',
    defaultBreederLevel: 145,
    seedLouis: true,
    accentClass: 'bg-amber-500 text-slate-950',
  },
  {
    id: 'vincent',
    name: 'Vincent',
    initial: 'V',
    description: 'Élevage indépendant',
    defaultBreederLevel: 1,
    seedLouis: false,
    accentClass: 'bg-sky-500 text-slate-950',
  },
];

export const ACTIVE_PROFILE_KEY = 'dofus-elevage-active-profile';
export const APP_PIN_KEY = 'dofus-elevage-pin';

export function loadSavedPin(): string | null {
  try {
    const raw = localStorage.getItem(APP_PIN_KEY);
    return raw && raw.length > 0 ? raw : null;
  } catch {
    return null;
  }
}

export function savePin(pin: string | null): void {
  try {
    if (pin === null || pin.length === 0) {
      localStorage.removeItem(APP_PIN_KEY);
    } else {
      localStorage.setItem(APP_PIN_KEY, pin);
    }
  } catch {
    // ignore storage errors
  }
}

export function getProfileById(id: string | null): Profile | null {
  if (!id) return null;
  return PROFILES.find((p) => p.id === id) ?? null;
}

export function loadActiveSession(): ProfileSession | null {
  try {
    const raw = localStorage.getItem(ACTIVE_PROFILE_KEY);
    if (!raw) return null;
    if (raw.startsWith('{')) {
      const parsed = JSON.parse(raw) as Partial<ProfileSession>;
      const profile = getProfileById(parsed.profileId ?? null);
      if (!profile) return null;
      return {
        profileId: profile.id,
        mode: parsed.mode === 'readonly' ? 'readonly' : 'edit',
      };
    }
    // Legacy plain profile id fallback
    const profile = getProfileById(raw);
    return profile ? { profileId: profile.id, mode: 'edit' } : null;
  } catch {
    return null;
  }
}

export function saveActiveSession(session: ProfileSession | null): void {
  try {
    if (session === null) {
      localStorage.removeItem(ACTIVE_PROFILE_KEY);
    } else {
      localStorage.setItem(ACTIVE_PROFILE_KEY, JSON.stringify(session));
    }
  } catch {
    // ignore storage errors
  }
}

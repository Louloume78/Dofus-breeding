import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { ProfileId } from './profiles';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase: SupabaseClient | null =
  supabaseUrl && supabaseAnonKey
    ? createClient(supabaseUrl, supabaseAnonKey, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      })
    : null;

export function isInvalidPinError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { code?: string; message?: string };
  return e.code === '42501' || (e.message?.toLowerCase().includes('pin invalide') ?? false);
}

export async function verifyRemotePin(pin: string): Promise<boolean> {
  if (!supabase) return true;
  const { data, error } = await supabase.rpc('verify_app_pin', { p_pin: pin });
  if (error) throw error;
  return Boolean(data);
}

export type RemoteScope = ProfileId | 'commun';

export interface RemoteStateEnvelope<T> {
  data: T;
  updatedAt: string;
}

export type SaveStateCasResult<T> =
  | { ok: true; updatedAt: string }
  | { ok: false; conflict: true; updatedAt: string | null; data: T | null };

export async function fetchRemoteState<T>(
  profileId: RemoteScope,
  pin: string
): Promise<T | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('get_breeding_state', {
    p_profile_id: profileId,
    p_pin: pin,
  });
  if (error) throw error;
  return (data as T | null) ?? null;
}

export async function fetchRemoteStateWithVersion<T>(
  profileId: RemoteScope,
  pin: string
): Promise<RemoteStateEnvelope<T> | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('get_breeding_state_v2', {
    p_profile_id: profileId,
    p_pin: pin,
  });
  if (error) throw error;
  if (!data || typeof data !== 'object') return null;
  const env = data as { data?: T; updated_at?: string };
  if (typeof env.updated_at !== 'string') return null;
  return {
    data: env.data as T,
    updatedAt: env.updated_at,
  };
}

export async function pushRemoteState<T>(
  profileId: RemoteScope,
  pin: string,
  payload: T
): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.rpc('save_breeding_state', {
    p_profile_id: profileId,
    p_pin: pin,
    p_data: payload,
  });
  if (error) throw error;
}

export async function pushRemoteStateCas<T>(
  profileId: RemoteScope,
  pin: string,
  payload: T,
  expectedUpdatedAt: string | null
): Promise<SaveStateCasResult<T>> {
  if (!supabase) {
    throw new Error('Supabase non configuré');
  }
  const { data, error } = await supabase.rpc('save_breeding_state_cas', {
    p_profile_id: profileId,
    p_pin: pin,
    p_data: payload,
    p_expected_updated_at: expectedUpdatedAt,
  });
  if (error) throw error;
  const res = data as {
    ok?: boolean;
    conflict?: boolean;
    updated_at?: string | null;
    data?: T | null;
  } | null;
  if (res?.ok && typeof res.updated_at === 'string') {
    return { ok: true, updatedAt: res.updated_at };
  }
  return {
    ok: false,
    conflict: true,
    updatedAt: typeof res?.updated_at === 'string' ? res.updated_at : null,
    data: (res?.data as T | null | undefined) ?? null,
  };
}

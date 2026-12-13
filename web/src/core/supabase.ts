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

export async function fetchRemoteState<T>(profileId: ProfileId): Promise<T | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('breeding_state')
    .select('data')
    .eq('profile_id', profileId)
    .maybeSingle();
  if (error) throw error;
  return (data?.data as T | undefined) ?? null;
}

export async function pushRemoteState<T>(profileId: ProfileId, payload: T): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('breeding_state').upsert(
    {
      profile_id: profileId,
      data: payload,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'profile_id' }
  );
  if (error) throw error;
}

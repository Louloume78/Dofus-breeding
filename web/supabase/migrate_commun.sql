-- Migration à exécuter une seule fois dans Supabase SQL Editor
-- Autorise l'espace partagé 'commun' dans la table breeding_state et les fonctions RPC.

alter table public.breeding_state
  drop constraint if exists breeding_state_profile_id_check;

alter table public.breeding_state
  add constraint breeding_state_profile_id_check
  check (profile_id in ('louis', 'vincent', 'commun'));

create or replace function public.get_breeding_state(p_profile_id text, p_pin text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  result jsonb;
begin
  if not public.verify_app_pin(p_pin) then
    raise exception 'PIN invalide' using errcode = '42501';
  end if;

  if p_profile_id not in ('louis', 'vincent', 'commun') then
    raise exception 'Profil invalide' using errcode = '22023';
  end if;

  select data into result
  from public.breeding_state
  where profile_id = p_profile_id;

  return result;
end;
$$;

create or replace function public.save_breeding_state(
  p_profile_id text,
  p_pin text,
  p_data jsonb
)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if not public.verify_app_pin(p_pin) then
    raise exception 'PIN invalide' using errcode = '42501';
  end if;

  if p_profile_id not in ('louis', 'vincent', 'commun') then
    raise exception 'Profil invalide' using errcode = '22023';
  end if;

  insert into public.breeding_state (profile_id, data, updated_at)
  values (p_profile_id, p_data, now())
  on conflict (profile_id) do update
    set data = excluded.data,
        updated_at = now();
end;
$$;

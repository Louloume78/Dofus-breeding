-- À exécuter dans l'éditeur SQL de Supabase (Projet > SQL Editor)
-- Protège tout le site (lecture + écriture) avec un PIN commun vérifié côté serveur.
-- Le PIN n'est jamais stocké sur GitHub ni dans le code JS du site.

create extension if not exists pgcrypto;

-- 1. Table principale (les données d'élevage)
create table if not exists public.breeding_state (
  profile_id text primary key check (profile_id in ('louis', 'vincent', 'commun')),
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- 2. Table du hash du PIN (inaccessible au rôle anon)
create table if not exists public.app_access (
  id text primary key check (id = 'global'),
  pin_hash text not null,
  updated_at timestamptz not null default now()
);

alter table public.breeding_state enable row level security;
alter table public.app_access enable row level security;

-- Retire tout accès direct aux tables depuis le client public
revoke all on public.breeding_state from anon, authenticated;
revoke all on public.app_access from anon, authenticated;

drop policy if exists "public read breeding_state" on public.breeding_state;
drop policy if exists "public write breeding_state" on public.breeding_state;
drop policy if exists "public update breeding_state" on public.breeding_state;

-- 3. Fonctions RPC sécurisées (SECURITY DEFINER)
create or replace function public.verify_app_pin(p_pin text)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  stored_hash text;
begin
  select pin_hash into stored_hash
  from public.app_access
  where id = 'global';

  if stored_hash is null or p_pin is null then
    return false;
  end if;

  return crypt(p_pin, stored_hash) = stored_hash;
end;
$$;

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

create or replace function public.get_breeding_state_v2(
  p_profile_id text,
  p_pin text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  row_data jsonb;
  row_updated_at timestamptz;
begin
  if not public.verify_app_pin(p_pin) then
    raise exception 'PIN invalide' using errcode = '42501';
  end if;

  if p_profile_id not in ('louis', 'vincent', 'commun') then
    raise exception 'Profil invalide' using errcode = '22023';
  end if;

  select data, updated_at
    into row_data, row_updated_at
  from public.breeding_state
  where profile_id = p_profile_id;

  if not found then
    return null;
  end if;

  return jsonb_build_object(
    'data', row_data,
    'updated_at', row_updated_at
  );
end;
$$;

create or replace function public.save_breeding_state_cas(
  p_profile_id text,
  p_pin text,
  p_data jsonb,
  p_expected_updated_at timestamptz default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  existing_data jsonb;
  existing_updated_at timestamptz;
  new_updated_at timestamptz;
begin
  if not public.verify_app_pin(p_pin) then
    raise exception 'PIN invalide' using errcode = '42501';
  end if;

  if p_profile_id not in ('louis', 'vincent', 'commun') then
    raise exception 'Profil invalide' using errcode = '22023';
  end if;

  select data, updated_at
    into existing_data, existing_updated_at
  from public.breeding_state
  where profile_id = p_profile_id
  for update;

  if not found then
    if p_expected_updated_at is not null then
      return jsonb_build_object(
        'ok', false,
        'conflict', true,
        'updated_at', null,
        'data', null
      );
    end if;

    insert into public.breeding_state (profile_id, data, updated_at)
    values (p_profile_id, p_data, now())
    returning updated_at into new_updated_at;

    return jsonb_build_object(
      'ok', true,
      'conflict', false,
      'updated_at', new_updated_at
    );
  end if;

  if p_expected_updated_at is null or existing_updated_at <> p_expected_updated_at then
    return jsonb_build_object(
      'ok', false,
      'conflict', true,
      'updated_at', existing_updated_at,
      'data', existing_data
    );
  end if;

  update public.breeding_state
    set data = p_data,
        updated_at = now()
  where profile_id = p_profile_id
  returning updated_at into new_updated_at;

  return jsonb_build_object(
    'ok', true,
    'conflict', false,
    'updated_at', new_updated_at
  );
end;
$$;

-- Autorise uniquement l'appel des fonctions RPC
revoke all on function public.verify_app_pin(text) from public;
revoke all on function public.get_breeding_state(text, text) from public;
revoke all on function public.save_breeding_state(text, text, jsonb) from public;
revoke all on function public.get_breeding_state_v2(text, text) from public;
revoke all on function public.save_breeding_state_cas(text, text, jsonb, timestamptz) from public;

grant execute on function public.verify_app_pin(text) to anon;
grant execute on function public.get_breeding_state(text, text) to anon;
grant execute on function public.save_breeding_state(text, text, jsonb) to anon;
grant execute on function public.get_breeding_state_v2(text, text) to anon;
grant execute on function public.save_breeding_state_cas(text, text, jsonb, timestamptz) to anon;

-- 4. Définir (ou changer) votre PIN commun UNIQUEMENT dans Supabase SQL Editor :
--    insert into public.app_access (id, pin_hash)
--    values ('global', crypt('VOTRE_PIN_ICI', gen_salt('bf')))
--    on conflict (id) do update
--      set pin_hash = excluded.pin_hash,
--          updated_at = now();

-- Migration à exécuter une seule fois dans Supabase SQL Editor
-- Ajoute le contrôle de version optimiste (Compare-And-Swap) via get_breeding_state_v2
-- et save_breeding_state_cas afin d'empêcher tout écrasement silencieux par un onglet périmé.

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

revoke all on function public.get_breeding_state_v2(text, text) from public;
revoke all on function public.save_breeding_state_cas(text, text, jsonb, timestamptz) from public;

grant execute on function public.get_breeding_state_v2(text, text) to anon;
grant execute on function public.save_breeding_state_cas(text, text, jsonb, timestamptz) to anon;

-- OPTIONNEL (à exécuter UNIQUEMENT une fois que la nouvelle version du site est déployée
-- et rechargée sur tous vos appareils) : empêche d'anciens onglets en cache d'appeler
-- l'ancienne fonction save_breeding_state qui écrasait sans contrôle de version.
-- revoke execute on function public.save_breeding_state(text, text, jsonb) from anon;

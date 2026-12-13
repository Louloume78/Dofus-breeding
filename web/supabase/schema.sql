-- À exécuter dans l'éditeur SQL de Supabase (Projet > SQL Editor)

create table if not exists public.breeding_state (
  profile_id text primary key check (profile_id in ('louis', 'vincent')),
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- Droits de base nécessaires pour le rôle anon (clé sb_publishable_...)
grant select, insert, update on public.breeding_state to anon;

-- Option A (accès simple sans mot de passe, entre Louis et Vincent)
alter table public.breeding_state enable row level security;

drop policy if exists "public read breeding_state" on public.breeding_state;
create policy "public read breeding_state"
  on public.breeding_state
  for select
  using (true);

drop policy if exists "public write breeding_state" on public.breeding_state;
create policy "public write breeding_state"
  on public.breeding_state
  for insert
  with check (profile_id in ('louis', 'vincent'));

drop policy if exists "public update breeding_state" on public.breeding_state;
create policy "public update breeding_state"
  on public.breeding_state
  for update
  using (profile_id in ('louis', 'vincent'))
  with check (profile_id in ('louis', 'vincent'));

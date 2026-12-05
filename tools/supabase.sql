-- Fit Thuis: tabel voor synchroniseren tussen apparaten.
-- Plak dit in Supabase > SQL Editor en klik Run.
create table if not exists public.fit_data (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.fit_data enable row level security;
drop policy if exists "eigen gegevens lezen" on public.fit_data;
drop policy if exists "eigen gegevens toevoegen" on public.fit_data;
drop policy if exists "eigen gegevens wijzigen" on public.fit_data;
create policy "eigen gegevens lezen" on public.fit_data for select to authenticated using (auth.uid() = user_id);
create policy "eigen gegevens toevoegen" on public.fit_data for insert to authenticated with check (auth.uid() = user_id);
create policy "eigen gegevens wijzigen" on public.fit_data for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
grant select, insert, update on public.fit_data to authenticated;

-- Project 365 stores one private JSONB workspace per Supabase Auth user.
create table if not exists public.workspaces (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null default '{"resolutions":[],"habits":[],"journal":[],"reviews":[]}'::jsonb,
  updated_at timestamptz not null default now(),
  constraint workspaces_data_is_object check (jsonb_typeof(data) = 'object')
);

create index if not exists workspaces_updated_at_idx on public.workspaces (updated_at desc);

alter table public.workspaces enable row level security;

drop policy if exists "Users can read their own workspace" on public.workspaces;
create policy "Users can read their own workspace"
  on public.workspaces for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can create their own workspace" on public.workspaces;
create policy "Users can create their own workspace"
  on public.workspaces for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own workspace" on public.workspaces;
create policy "Users can update their own workspace"
  on public.workspaces for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

grant select, insert, update on public.workspaces to authenticated;
revoke all on public.workspaces from anon;

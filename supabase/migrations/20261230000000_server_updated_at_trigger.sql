-- Ensure public.workspaces.updated_at is always stamped by PostgreSQL rather
-- than trusting client clocks during optimistic-concurrency sync checks.
create or replace function public.set_workspace_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = clock_timestamp();
  return new;
end;
$$;

drop trigger if exists workspaces_set_updated_at on public.workspaces;
create trigger workspaces_set_updated_at
  before update on public.workspaces
  for each row
  execute function public.set_workspace_updated_at();

-- Readiness check for the public demo. No table access or elevated privileges.
create function public.ritma_health()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$ select true $$;

revoke all on function public.ritma_health() from public;
grant execute on function public.ritma_health() to anon;

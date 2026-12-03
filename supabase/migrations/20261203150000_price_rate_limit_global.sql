-- Counter of real Tankerkönig calls of all users together, in fixed one-minute windows
-- (ADR 0015, addendum 03.12.2026, #278). The per-user limit alone does not protect the
-- shared key against many accounts. Only the prices Edge Function uses it (service role).
create table public.price_rate_limit_global (
  window_start timestamptz primary key,
  count integer not null check (count > 0)
);

-- Same protection as price_rate_limit: RLS without any policy, no rights for app users.
alter table public.price_rate_limit_global enable row level security;
revoke all on public.price_rate_limit_global from anon, authenticated;

-- Counts one call atomically and returns the new count for this window.
-- Windows before the previous one are deleted on the way. The previous one stays, so a late
-- request or an instance with a slightly slow clock continues its count instead of a new one.
create function public.hit_price_rate_limit_global(p_window_start timestamptz)
returns integer
language sql
set search_path = ''
as $$
  delete from public.price_rate_limit_global
  where window_start < p_window_start - interval '1 minute';
  insert into public.price_rate_limit_global as r (window_start, count)
  values (p_window_start, 1)
  on conflict (window_start) do update set count = r.count + 1
  returning r.count;
$$;

revoke execute on function public.hit_price_rate_limit_global(timestamptz)
  from public, anon, authenticated;
grant execute on function public.hit_price_rate_limit_global(timestamptz) to service_role;

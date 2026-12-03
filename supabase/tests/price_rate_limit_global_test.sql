-- The global rate-limit counter is only for the Edge Function (service role); app users
-- must neither read nor reset it, and must not call the counting function themselves.
begin;
select plan(19);

-- Start from a known state; the rollback at the end restores rows of the local dev database.
delete from public.price_rate_limit_global;
insert into public.price_rate_limit_global (window_start, count)
values ('2026-12-03 12:00:00+00', 3);

select ok((select relrowsecurity from pg_class where oid = 'public.price_rate_limit_global'::regclass),
  'RLS is enabled on price_rate_limit_global');

-- The grants themselves: Supabase grants all rights on new tables and functions in public
-- to anon and authenticated unless the migration revokes them.
select table_privs_are('public', 'price_rate_limit_global', 'anon', array[]::text[],
  'anon has no rights on the global counter');
select table_privs_are('public', 'price_rate_limit_global', 'authenticated', array[]::text[],
  'authenticated has no rights on the global counter');
select ok(not has_function_privilege('anon', 'public.hit_price_rate_limit_global(timestamptz)', 'execute'),
  'anon has no execute right on the global counting function');
select ok(not has_function_privilege('authenticated', 'public.hit_price_rate_limit_global(timestamptz)', 'execute'),
  'authenticated has no execute right on the global counting function');
select ok(
  (select p.proacl is not null and not exists (
     select 1 from aclexplode(p.proacl) a where a.grantee = 0 and a.privilege_type = 'EXECUTE')
   from pg_proc p where p.oid = 'public.hit_price_rate_limit_global(timestamptz)'::regprocedure),
  'PUBLIC has no execute right on the global counting function');
select ok(has_function_privilege('service_role', 'public.hit_price_rate_limit_global(timestamptz)', 'execute'),
  'service role may execute the global counting function');

set local role anon;
select throws_ok('delete from public.price_rate_limit_global', '42501',
  'permission denied for table price_rate_limit_global', 'anon cannot reset the global counter');
select throws_ok($$select public.hit_price_rate_limit_global(now())$$, '42501',
  'permission denied for function hit_price_rate_limit_global',
  'anon cannot call the global counting function');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000000","role":"authenticated"}', true);
select throws_ok('delete from public.price_rate_limit_global', '42501',
  'permission denied for table price_rate_limit_global', 'authenticated cannot reset the global counter');
select throws_ok($$select public.hit_price_rate_limit_global(now())$$, '42501',
  'permission denied for function hit_price_rate_limit_global',
  'authenticated cannot call the global counting function');

set local role service_role;
select throws_ok(
  $$insert into public.price_rate_limit_global (window_start, count) values (now(), 0)$$,
  '23514', null, 'a count of 0 violates the check constraint');
-- Increment inside the upsert, not read-then-write: parallel calls cannot lose a count.
select is(public.hit_price_rate_limit_global('2026-12-03 12:00:00+00'), 4,
  'a call in the same window increments the existing count');
select is(public.hit_price_rate_limit_global('2026-12-03 12:00:00+00'), 5,
  'every further call increments it again');
select is(public.hit_price_rate_limit_global('2026-12-03 12:01:00+00'), 1,
  'a new window starts at 1');
select results_eq('select window_start, count from public.price_rate_limit_global order by 1',
  $$values ('2026-12-03 12:00:00+00'::timestamptz, 5), ('2026-12-03 12:01:00+00', 1)$$,
  'the previous window stays');
select is(public.hit_price_rate_limit_global('2026-12-03 12:02:00+00'), 1,
  'the next window starts at 1 as well');
select is(public.hit_price_rate_limit_global('2026-12-03 12:01:00+00'), 2,
  'a late call for the previous window continues its count instead of starting at 1');
select results_eq('select window_start, count from public.price_rate_limit_global order by 1',
  $$values ('2026-12-03 12:01:00+00'::timestamptz, 2), ('2026-12-03 12:02:00+00', 1)$$,
  'windows before the previous one are deleted');

select * from finish();
rollback;

-- Edge cases for receipt photos (#158): file names, upsert, CHECK vs RLS order, B's view, other buckets, anon.
-- Complements receipts_test.sql; same fixtures, so both files read alike.
begin;
select plan(36);

set local storage.allow_delete_query = 'true';

insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-000000000000', 'a@test.local'),
  ('bbbbbbbb-0000-0000-0000-000000000000', 'b@test.local');

insert into public.vehicles (id, user_id, name, fuel_type, initial_odometer_km, tank_capacity_ml) values
  ('aaaaaaaa-0000-0000-0000-00000000000a', 'aaaaaaaa-0000-0000-0000-000000000000', 'Golf', 'e10', 1000, 50000),
  ('bbbbbbbb-0000-0000-0000-00000000000b', 'bbbbbbbb-0000-0000-0000-000000000000', 'Passat', 'diesel', 2000, 60000);

insert into public.refuelings (id, vehicle_id, refueled_on, volume_ml, price_per_liter_tenth_cents, total_cents, odometer_km, station_name) values
  ('aaaaaaaa-0000-0000-0000-0000000000a1', 'aaaaaaaa-0000-0000-0000-00000000000a', '2026-10-01', 40000, 1749, 6996, 1050, 'Aral'),
  ('aaaaaaaa-0000-0000-0000-0000000000a3', 'aaaaaaaa-0000-0000-0000-00000000000a', '2026-10-15', 40000, 1749, 6996, 1080, 'Aral'),
  ('bbbbbbbb-0000-0000-0000-0000000000b1', 'bbbbbbbb-0000-0000-0000-00000000000b', '2026-10-01', 45000, 1659, 7466, 2050, 'Shell');

-- A second bucket: the receipts policies must not grant anything there.
insert into storage.buckets (id, name, public) values ('other', 'other', false);
insert into storage.objects (bucket_id, name, metadata) values
  ('receipts', 'bbbbbbbb-0000-0000-0000-000000000000/bbbbbbbb-0000-0000-0000-0000000000b1.jpg', '{"v":"orig"}'),
  ('other', 'aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-0000000000a1.jpg', '{"v":"orig"}');

-- Upload as the signed-in user; the name is relative to A's folder.
create function pg_temp.upload(file text) returns void language sql as $$
  insert into storage.objects (bucket_id, name) values ('receipts', 'aaaaaaaa-0000-0000-0000-000000000000/' || file);
$$;
-- Refueling ...a2 with the given path, as the current role.
create function pg_temp.add_refueling(path text) returns void language sql as $$
  insert into public.refuelings (id, vehicle_id, refueled_on, volume_ml, price_per_liter_tenth_cents, total_cents, odometer_km, station_name, receipt_path)
  values ('aaaaaaaa-0000-0000-0000-0000000000a2', 'aaaaaaaa-0000-0000-0000-00000000000a', '2026-11-01', 40000, 1749, 6996, 1100, 'Aral', path);
$$;

-- Anon: no policy, so update and delete find no rows (checked as postgres at the end).
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is_empty($$update storage.objects set metadata = '{"v":"anon"}' where bucket_id = 'receipts' returning 1$$,
  'anon updates no receipt');
select is_empty($$delete from storage.objects where bucket_id = 'receipts' returning 1$$, 'anon deletes no receipt');

-- Act as user A. These names are rejected, by whichever layer: the name regex or the check for an own
-- refueling with that id. They show the outcome, not which condition rejected them.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000000","role":"authenticated"}', true);

select throws_ok($$select pg_temp.upload('aaaaaaaa-0000-0000-0000-0000000000a1.jpeg')$$, '42501', 'new row violates row-level security policy for table "objects"', 'storage: .jpeg is rejected');
select throws_ok($$select pg_temp.upload('aaaaaaaa-0000-0000-0000-0000000000a1.JPG')$$, '42501', 'new row violates row-level security policy for table "objects"', 'storage: .JPG is rejected');
select throws_ok($$select pg_temp.upload('aaaaaaaa-0000-0000-0000-0000000000a1.jpg.png')$$, '42501', 'new row violates row-level security policy for table "objects"', 'storage: .jpg.png is rejected');
select throws_ok($$select pg_temp.upload('aaaaaaaa-0000-0000-0000-0000000000a1.jpgx')$$, '42501', 'new row violates row-level security policy for table "objects"', 'storage: .jpgx is rejected');
select throws_ok($$select pg_temp.upload('AAAAAAAA-0000-0000-0000-0000000000A1.jpg')$$, '42501', 'new row violates row-level security policy for table "objects"', 'storage: an upper-case id is rejected');

-- Storage upsert, the statement the Storage API runs for upsert: true.
select lives_ok($$select pg_temp.upload('aaaaaaaa-0000-0000-0000-0000000000a1.jpg')$$, 'A uploads the own receipt');
select lives_ok(
  $$insert into storage.objects (bucket_id, name, metadata)
    values ('receipts', 'aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-0000000000a1.jpg', '{"v":"upsert"}')
    on conflict (bucket_id, name collate "C") where archived_at is null do update set metadata = excluded.metadata$$,
  'A can upsert under the own name');
-- Own folder, own refueling id, only the subfolder is wrong: just the name regex rejects this rename.
select throws_ok(
  $$update storage.objects set name = 'aaaaaaaa-0000-0000-0000-000000000000/sub/aaaaaaaa-0000-0000-0000-0000000000a1.jpg'
    where name = 'aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-0000000000a1.jpg'$$,
  '42501', 'new row violates row-level security policy for table "objects"', 'A cannot rename an own receipt into a subfolder');
select throws_ok(
  $$insert into storage.objects (bucket_id, name, metadata)
    values ('receipts', 'bbbbbbbb-0000-0000-0000-000000000000/bbbbbbbb-0000-0000-0000-0000000000b1.jpg', '{"v":"hacked"}')
    on conflict (bucket_id, name collate "C") where archived_at is null do update set metadata = excluded.metadata$$,
  '42501', 'new row violates row-level security policy for table "objects"', 'A cannot upsert under B''s name (rejected by the insert policy)');

-- Other bucket: own folder, valid name and an own refueling (...a3), so only the bucket condition rejects.
select is_empty($$select 1 from storage.objects where bucket_id = 'other'$$, 'A sees nothing in another bucket, even in the own folder');
select throws_ok(
  $$insert into storage.objects (bucket_id, name) values ('other', 'aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-0000000000a3.jpg')$$,
  '42501', 'new row violates row-level security policy for table "objects"', 'A cannot upload into another bucket');
select is_empty($$update storage.objects set metadata = '{"v":"hacked"}' where bucket_id = 'other' returning 1$$, 'A updates nothing in another bucket');
select is_empty($$delete from storage.objects where bucket_id = 'other' returning 1$$, 'A deletes nothing in another bucket');

-- CHECK on the refueling path: same names as above. The path is in A's own folder, so RLS passes and only the CHECK rejects.
select throws_ok($$select pg_temp.add_refueling('aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-0000000000a2.jpeg')$$, '23514',
  'new row for relation "refuelings" violates check constraint "refuelings_receipt_path_check"', 'check: .jpeg is rejected');
select throws_ok($$select pg_temp.add_refueling('aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-0000000000a2.JPG')$$, '23514',
  'new row for relation "refuelings" violates check constraint "refuelings_receipt_path_check"', 'check: .JPG is rejected');
select throws_ok($$select pg_temp.add_refueling('aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-0000000000a2.jpg.png')$$, '23514',
  'new row for relation "refuelings" violates check constraint "refuelings_receipt_path_check"', 'check: .jpg.png is rejected');
select throws_ok($$select pg_temp.add_refueling('aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-0000000000a2.jpgx')$$, '23514',
  'new row for relation "refuelings" violates check constraint "refuelings_receipt_path_check"', 'check: .jpgx is rejected');
select throws_ok($$select pg_temp.add_refueling('aaaaaaaa-0000-0000-0000-000000000000/AAAAAAAA-0000-0000-0000-0000000000A2.jpg')$$, '23514',
  'new row for relation "refuelings" violates check constraint "refuelings_receipt_path_check"', 'check: an upper-case id is rejected');

-- CHECK and RLS violated at once (B's folder and a foreign id): the RLS WITH CHECK fires first.
-- This is the order of the Postgres executor, not a documented guarantee; a major upgrade may change it.
select throws_ok($$select pg_temp.add_refueling('bbbbbbbb-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-0000000000a9.jpg')$$,
  '42501', 'new row violates row-level security policy for table "refuelings"', 'insert: RLS is checked before the CHECK constraint');

-- Upsert on refuelings, as the app's API could send it.
select lives_ok($$select pg_temp.add_refueling(null)$$, 'A saves refueling ...a2');
select lives_ok(
  $$insert into public.refuelings (id, vehicle_id, refueled_on, volume_ml, price_per_liter_tenth_cents, total_cents, odometer_km, station_name, receipt_path)
    values ('aaaaaaaa-0000-0000-0000-0000000000a2', 'aaaaaaaa-0000-0000-0000-00000000000a', '2026-11-01', 40000, 1749, 6996, 1100, 'Aral',
            'aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-0000000000a2.jpg')
    on conflict (id) do update set receipt_path = excluded.receipt_path$$,
  'A can upsert an own refueling with the own path');
select is((select receipt_path from public.refuelings where id = 'aaaaaaaa-0000-0000-0000-0000000000a2'),
  'aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-0000000000a2.jpg', 'the upsert stored the own path');
select throws_ok(
  $$insert into public.refuelings (id, vehicle_id, refueled_on, volume_ml, price_per_liter_tenth_cents, total_cents, odometer_km, station_name, receipt_path)
    values ('aaaaaaaa-0000-0000-0000-0000000000a2', 'aaaaaaaa-0000-0000-0000-00000000000a', '2026-11-01', 40000, 1749, 6996, 1100, 'Aral',
            'bbbbbbbb-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-0000000000a2.jpg')
    on conflict (id) do update set receipt_path = excluded.receipt_path$$,
  '42501', 'new row violates row-level security policy for table "refuelings"', 'A cannot upsert with a path in B''s folder (rejected by the insert check)');
-- Harmless insert tuple, B's folder only in the DO UPDATE branch: the update check rejects it.
select throws_ok(
  $$insert into public.refuelings (id, vehicle_id, refueled_on, volume_ml, price_per_liter_tenth_cents, total_cents, odometer_km, station_name)
    values ('aaaaaaaa-0000-0000-0000-0000000000a2', 'aaaaaaaa-0000-0000-0000-00000000000a', '2026-11-01', 40000, 1749, 6996, 1100, 'Aral')
    on conflict (id) do update set receipt_path = 'bbbbbbbb-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-0000000000a2.jpg'$$,
  '42501', 'new row violates row-level security policy for table "refuelings"', 'A cannot set a path in B''s folder in the DO UPDATE branch of an upsert');
select throws_ok(
  $$insert into public.refuelings (id, vehicle_id, refueled_on, volume_ml, price_per_liter_tenth_cents, total_cents, odometer_km, station_name)
    values ('bbbbbbbb-0000-0000-0000-0000000000b1', 'aaaaaaaa-0000-0000-0000-00000000000a', '2026-11-02', 40000, 1749, 6996, 1200, 'Aral')
    on conflict (id) do update set receipt_path = 'aaaaaaaa-0000-0000-0000-000000000000/bbbbbbbb-0000-0000-0000-0000000000b1.jpg'$$,
  '42501', 'new row violates row-level security policy (USING expression) for table "refuelings"',
  'A cannot take over B''s refueling by upsert on its id');
-- Update with both violations: also RLS first.
select throws_ok(
  $$update public.refuelings set receipt_path = 'bbbbbbbb-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-0000000000a9.jpg'
    where id = 'aaaaaaaa-0000-0000-0000-0000000000a2'$$,
  '42501', 'new row violates row-level security policy for table "refuelings"', 'update: RLS is checked before the CHECK constraint');

-- Act as user B: A's receipt is invisible and A's folder is closed.
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000000","role":"authenticated"}', true);
select results_eq($$select name from storage.objects$$,
  $$values ('bbbbbbbb-0000-0000-0000-000000000000/bbbbbbbb-0000-0000-0000-0000000000b1.jpg')$$, 'B sees only the own receipt');
select throws_ok(
  $$insert into storage.objects (bucket_id, name) values ('receipts', 'aaaaaaaa-0000-0000-0000-000000000000/bbbbbbbb-0000-0000-0000-0000000000b1.jpg')$$,
  '42501', 'new row violates row-level security policy for table "objects"', 'B cannot upload into A''s folder');
select throws_ok(
  $$insert into storage.objects (bucket_id, name) values ('receipts', 'aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-0000000000a1.jpg')
    on conflict (bucket_id, name collate "C") where archived_at is null do update set metadata = '{"v":"hacked"}'$$,
  '42501', 'new row violates row-level security policy for table "objects"', 'B cannot upsert over A''s receipt (rejected by the insert policy)');
select is_empty($$update storage.objects set metadata = '{"v":"hacked"}' where name like 'aaaaaaaa%' returning 1$$, 'B updates none of A''s receipts');
select is_empty($$delete from storage.objects where name like 'aaaaaaaa%' returning 1$$, 'B deletes none of A''s receipts');
select throws_ok(
  $$update storage.objects set name = 'aaaaaaaa-0000-0000-0000-000000000000/bbbbbbbb-0000-0000-0000-0000000000b1.jpg'
    where name = 'bbbbbbbb-0000-0000-0000-000000000000/bbbbbbbb-0000-0000-0000-0000000000b1.jpg'$$,
  '42501', 'new row violates row-level security policy for table "objects"', 'B cannot move the own receipt into A''s folder');

reset role;
select results_eq(
  $$select name, metadata from storage.objects
    where name like 'aaaaaaaa-0000-%' or name like 'bbbbbbbb-0000-%' order by bucket_id, name$$,
  $$values ('aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-0000000000a1.jpg'::text, '{"v":"orig"}'::jsonb),
           ('aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-0000000000a1.jpg', '{"v":"upsert"}'),
           ('bbbbbbbb-0000-0000-0000-000000000000/bbbbbbbb-0000-0000-0000-0000000000b1.jpg', '{"v":"orig"}')$$,
  'only A''s own upsert changed anything; the other bucket and B''s receipt are untouched');
select is((select receipt_path from public.refuelings where id = 'bbbbbbbb-0000-0000-0000-0000000000b1'), null,
  'B''s refueling was not changed by A''s upsert');

select * from finish();
rollback;

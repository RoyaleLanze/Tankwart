-- Column privileges on refuelings and profiles (#411): signed-in users may insert and update only
-- the columns the app sends. RLS limits the rows, the grants limit the columns: id and vehicle_id
-- of a refueling are fixed once it exists, created_at always comes from the default, and of a
-- profile only active_vehicle_id is writable. A missing column privilege fails the whole statement
-- before RLS is looked at.
begin;
select plan(21);

-- Fixtures, created as postgres (bypasses RLS and grants). A has two vehicles, so moving a
-- refueling between own vehicles can be tried.
insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-000000000000', 'a@test.local');

insert into public.vehicles (id, user_id, name, fuel_type, initial_odometer_km, tank_capacity_ml) values
  ('aaaaaaaa-0000-0000-0000-00000000000a', 'aaaaaaaa-0000-0000-0000-000000000000', 'Golf', 'e10', 1000, 50000),
  ('aaaaaaaa-0000-0000-0000-00000000000c', 'aaaaaaaa-0000-0000-0000-000000000000', 'Polo', 'e5', 0, 40000);

insert into public.refuelings
  (id, vehicle_id, refueled_on, volume_ml, price_per_liter_tenth_cents, total_cents, odometer_km, station_name, created_at) values
  ('aaaaaaaa-0000-0000-0000-0000000000f1', 'aaaaaaaa-0000-0000-0000-00000000000a', '2026-11-01', 40000, 1749, 6996, 1500,
   'Aral', '2026-11-01 08:00:00+00');

create function pg_temp.granted_columns(tbl regclass, privilege text) returns setof text language sql as $$
  select attname::text from pg_attribute
  where attrelid = tbl and attnum > 0 and not attisdropped
    and has_column_privilege('authenticated', attrelid, attnum, privilege)
  order by attname;
$$;

-- The grants themselves: exactly the columns of refuelingsApi.ts, receiptsApi.ts and
-- profileApi.ts, nothing table-wide.
select ok(not has_table_privilege('authenticated', 'public.refuelings', 'INSERT'),
  'authenticated has no table-wide INSERT on refuelings');
-- One exception on insert: createRefueling does not send receipt_path, but it may be updated
-- right after anyway, so allowing it on insert opens nothing (see the migration).
select results_eq(
  $$select pg_temp.granted_columns('public.refuelings', 'INSERT')$$,
  $$values ('id'), ('is_full_tank'), ('note'), ('odometer_km'), ('previous_missed'),
    ('price_per_liter_tenth_cents'), ('receipt_path'), ('refueled_on'), ('station_address'),
    ('station_id'), ('station_name'), ('total_cents'), ('vehicle_id'), ('volume_ml')$$,
  'authenticated may insert the refueling columns the app sends, plus receipt_path');
select ok(not has_table_privilege('authenticated', 'public.refuelings', 'UPDATE'),
  'authenticated has no table-wide UPDATE on refuelings');
select results_eq(
  $$select pg_temp.granted_columns('public.refuelings', 'UPDATE')$$,
  $$values ('is_full_tank'), ('note'), ('odometer_km'), ('previous_missed'),
    ('price_per_liter_tenth_cents'), ('receipt_path'), ('refueled_on'), ('station_address'),
    ('station_id'), ('station_name'), ('total_cents'), ('volume_ml')$$,
  'authenticated may update exactly the refueling columns the app edits');
select ok(not has_any_column_privilege('authenticated', 'public.profiles', 'INSERT'),
  'authenticated cannot insert any profile column (the sign-up trigger creates the row)');
select results_eq(
  $$select pg_temp.granted_columns('public.profiles', 'UPDATE')$$,
  $$values ('active_vehicle_id')$$,
  'authenticated may update only active_vehicle_id of a profile');
select ok(
  not has_any_column_privilege('anon', 'public.refuelings', 'INSERT, UPDATE')
    and not has_any_column_privilege('anon', 'public.profiles', 'INSERT, UPDATE'),
  'anon cannot insert or update any refueling or profile column');

-- Act as user A.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000000","role":"authenticated"}', true);

-- Create as the app does (form and offline queue alike): the app's id, the vehicle and every
-- column of toRow, the stored row returned.
select lives_ok(
  $$insert into public.refuelings (id, vehicle_id, refueled_on, volume_ml, price_per_liter_tenth_cents,
      total_cents, odometer_km, station_id, station_name, station_address, is_full_tank, previous_missed, note)
    values ('aaaaaaaa-0000-0000-0000-0000000000f2', 'aaaaaaaa-0000-0000-0000-00000000000a', '2026-11-10', 30000,
      1700, 5100, 1900, null, 'Esso', null, true, false, null)
    returning *$$,
  'A can create a refueling with the columns the app sends');
select results_eq(
  $$select vehicle_id, created_at = now() from public.refuelings where id = 'aaaaaaaa-0000-0000-0000-0000000000f2'$$,
  $$values ('aaaaaaaa-0000-0000-0000-00000000000a'::uuid, true)$$,
  'created_at of a new refueling comes from the default');
select throws_ok(
  $$insert into public.refuelings (id, vehicle_id, refueled_on, volume_ml, price_per_liter_tenth_cents,
      total_cents, odometer_km, station_name, created_at)
    values ('aaaaaaaa-0000-0000-0000-0000000000f3', 'aaaaaaaa-0000-0000-0000-00000000000a', '2026-11-12', 30000,
      1700, 5100, 2000, 'Esso', '1900-01-01 00:00:00+00')$$,
  '42501', 'permission denied for table refuelings', 'A cannot choose created_at of a new refueling');

-- The fixed columns of an own refueling.
select throws_ok(
  $$update public.refuelings set id = 'aaaaaaaa-0000-0000-0000-0000000000ff'
    where id = 'aaaaaaaa-0000-0000-0000-0000000000f1'$$,
  '42501', 'permission denied for table refuelings',
  'A cannot change the id of an own refueling (it names the receipt and is read back)');
select throws_ok(
  $$update public.refuelings set vehicle_id = 'aaaaaaaa-0000-0000-0000-00000000000c'
    where id = 'aaaaaaaa-0000-0000-0000-0000000000f1'$$,
  '42501', 'permission denied for table refuelings', 'A cannot move a refueling to another own vehicle');
select throws_ok(
  $$update public.refuelings set created_at = '2030-01-01 00:00:00+00'
    where id = 'aaaaaaaa-0000-0000-0000-0000000000f1'$$,
  '42501', 'permission denied for table refuelings', 'A cannot change created_at of an own refueling');
-- The DO UPDATE branch of an upsert needs the same update privilege.
select throws_ok(
  $$insert into public.refuelings (id, vehicle_id, refueled_on, volume_ml, price_per_liter_tenth_cents,
      total_cents, odometer_km, station_name)
    values ('aaaaaaaa-0000-0000-0000-0000000000f1', 'aaaaaaaa-0000-0000-0000-00000000000c', '2026-11-01', 40000,
      1749, 6996, 1500, 'Aral')
    on conflict (id) do update set vehicle_id = excluded.vehicle_id$$,
  '42501', 'permission denied for table refuelings', 'A cannot move a refueling by upsert either');

-- The edit as updateRefueling sends it (every column of toRow, the stored row returned), then
-- the receipt path as setReceiptPath in receiptsApi.ts stores it.
select lives_ok(
  $$update public.refuelings
    set refueled_on = '2026-11-02', volume_ml = 41000, price_per_liter_tenth_cents = 1759, total_cents = 7212,
        odometer_km = 1510, station_id = 'cccccccc-0000-0000-0000-0000000000c1', station_name = 'Shell',
        station_address = 'Hauptstr. 1, 76133 Karlsruhe', is_full_tank = false, previous_missed = true,
        note = 'edited'
    where id = 'aaaaaaaa-0000-0000-0000-0000000000f1'
    returning *$$,
  'A can update all editable columns of an own refueling');
select lives_ok(
  $$update public.refuelings
    set receipt_path = 'aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-0000000000f1.jpg'
    where id = 'aaaaaaaa-0000-0000-0000-0000000000f1'
    returning id$$,
  'A can store the receipt path of an own refueling');
select results_eq(
  $$select id, vehicle_id, created_at, refueled_on, odometer_km, note, receipt_path
    from public.refuelings where id = 'aaaaaaaa-0000-0000-0000-0000000000f1'$$,
  $$values ('aaaaaaaa-0000-0000-0000-0000000000f1'::uuid, 'aaaaaaaa-0000-0000-0000-00000000000a'::uuid,
      '2026-11-01 08:00:00+00'::timestamptz, '2026-11-02'::date, 1510, 'edited',
      'aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-0000000000f1.jpg')$$,
  'the edit is stored, id, vehicle_id and created_at are unchanged');

-- Profiles: setActiveVehicleId in profileApi.ts works, everything else is closed.
select lives_ok(
  $$update public.profiles set active_vehicle_id = 'aaaaaaaa-0000-0000-0000-00000000000c'
    where id = 'aaaaaaaa-0000-0000-0000-000000000000'
    returning id$$,
  'A can set the active vehicle');
select is((select active_vehicle_id from public.profiles), 'aaaaaaaa-0000-0000-0000-00000000000c'::uuid,
  'the active vehicle is stored');
select throws_ok(
  $$update public.profiles set created_at = '2030-01-01 00:00:00+00'
    where id = 'aaaaaaaa-0000-0000-0000-000000000000'$$,
  '42501', 'permission denied for table profiles', 'A cannot change created_at of the own profile');
select throws_ok(
  $$insert into public.profiles (id) values ('aaaaaaaa-0000-0000-0000-000000000000')$$,
  '42501', 'permission denied for table profiles', 'A cannot insert a profile, not even the own one');

select * from finish();
rollback;

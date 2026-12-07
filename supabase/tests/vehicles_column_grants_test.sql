-- Column privileges on vehicles (#113): signed-in users may insert and update only the columns
-- the app sends. RLS limits the rows, the grants limit the columns: user_id and created_at come
-- from their defaults, and id, user_id and created_at stay fixed even on own vehicles. A missing
-- column privilege fails the whole statement before RLS is looked at.
begin;
select plan(17);

-- Fixtures, created as postgres (bypasses RLS and grants).
insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-000000000000', 'a@test.local'),
  ('bbbbbbbb-0000-0000-0000-000000000000', 'b@test.local');

insert into public.vehicles (id, user_id, name, fuel_type, initial_odometer_km, tank_capacity_ml, created_at) values
  ('aaaaaaaa-0000-0000-0000-00000000000a', 'aaaaaaaa-0000-0000-0000-000000000000', 'Golf', 'e10', 1000, 50000,
   '2026-01-01 08:00:00+00'),
  ('bbbbbbbb-0000-0000-0000-00000000000b', 'bbbbbbbb-0000-0000-0000-000000000000', 'Passat', 'diesel', 2000, 60000,
   '2026-01-02 08:00:00+00');

create function pg_temp.granted_columns(privilege text) returns setof name language sql as $$
  select attname from pg_attribute
  where attrelid = 'public.vehicles'::regclass and attnum > 0 and not attisdropped
    and has_column_privilege('authenticated', attrelid, attnum, privilege)
  order by attname;
$$;

-- The grants themselves: exactly the columns of createVehicle and updateVehicle in
-- vehiclesApi.ts, nothing table-wide.
select ok(not has_table_privilege('authenticated', 'public.vehicles', 'INSERT'),
  'authenticated has no table-wide INSERT on vehicles');
select results_eq(
  $$select pg_temp.granted_columns('INSERT')$$,
  $$values ('fuel_type'::name), ('id'), ('initial_odometer_km'), ('license_plate'), ('make_model'),
    ('manufacturer_consumption_ml_per_100km'), ('name'), ('tank_capacity_ml')$$,
  'authenticated may insert exactly the columns the app sends');
select ok(not has_table_privilege('authenticated', 'public.vehicles', 'UPDATE'),
  'authenticated has no table-wide UPDATE on vehicles');
select results_eq(
  $$select pg_temp.granted_columns('UPDATE')$$,
  $$values ('fuel_type'::name), ('initial_odometer_km'), ('license_plate'), ('make_model'),
    ('manufacturer_consumption_ml_per_100km'), ('name'), ('tank_capacity_ml')$$,
  'authenticated may update exactly the columns the app edits');
select ok(not has_any_column_privilege('anon', 'public.vehicles', 'INSERT, UPDATE'),
  'anon cannot insert or update any vehicle column');

-- Act as user A.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000000","role":"authenticated"}', true);

-- Create as the app does: the app's id plus every column of toRow, the stored row returned.
select lives_ok(
  $$insert into public.vehicles (id, name, fuel_type, initial_odometer_km, tank_capacity_ml,
      make_model, license_plate, manufacturer_consumption_ml_per_100km)
    values ('aaaaaaaa-0000-0000-0000-00000000000c', 'Polo', 'e5', 0, 40000, null, null, null)
    returning *$$,
  'A can create a vehicle with the columns the app sends');
select results_eq(
  $$select user_id, created_at = now() from public.vehicles where id = 'aaaaaaaa-0000-0000-0000-00000000000c'$$,
  $$values ('aaaaaaaa-0000-0000-0000-000000000000'::uuid, true)$$,
  'user_id and created_at of a new vehicle come from the defaults');
select throws_ok(
  $$insert into public.vehicles (id, name, fuel_type, initial_odometer_km, tank_capacity_ml, created_at)
    values ('aaaaaaaa-0000-0000-0000-00000000000d', 'Up', 'e5', 0, 35000, '1900-01-01 00:00:00+00')$$,
  '42501', 'permission denied for table vehicles', 'A cannot choose created_at of a new vehicle');
-- Even the own user_id is rejected: the default sets it, the grant decides before the RLS check.
select throws_ok(
  $$insert into public.vehicles (id, user_id, name, fuel_type, initial_odometer_km, tank_capacity_ml)
    values ('aaaaaaaa-0000-0000-0000-00000000000e', 'aaaaaaaa-0000-0000-0000-000000000000', 'Up', 'e5', 0, 35000)$$,
  '42501', 'permission denied for table vehicles', 'A cannot pass user_id when creating a vehicle');

select throws_ok(
  $$update public.vehicles set id = 'aaaaaaaa-0000-0000-0000-0000000000ff'
    where id = 'aaaaaaaa-0000-0000-0000-00000000000a'$$,
  '42501', 'permission denied for table vehicles', 'A cannot change the id of an own vehicle');
select throws_ok(
  $$update public.vehicles set user_id = 'aaaaaaaa-0000-0000-0000-000000000000'
    where id = 'aaaaaaaa-0000-0000-0000-00000000000a'$$,
  '42501', 'permission denied for table vehicles', 'A cannot write user_id of an own vehicle');
select throws_ok(
  $$update public.vehicles set created_at = '2030-01-01 00:00:00+00'
    where id = 'aaaaaaaa-0000-0000-0000-00000000000a'$$,
  '42501', 'permission denied for table vehicles', 'A cannot change created_at of an own vehicle');

-- The edit as the app sends it: every column of toRow, the stored row returned (.select()).
select lives_ok(
  $$update public.vehicles
    set name = 'Golf GTI', fuel_type = 'e5', initial_odometer_km = 1200, tank_capacity_ml = 55000,
        make_model = 'VW Golf', license_plate = 'KA-AB 123', manufacturer_consumption_ml_per_100km = 6500
    where id = 'aaaaaaaa-0000-0000-0000-00000000000a'
    returning *$$,
  'A can update all editable columns of an own vehicle');
select results_eq(
  $$select id, user_id, created_at, name, fuel_type, initial_odometer_km, tank_capacity_ml,
      make_model, license_plate, manufacturer_consumption_ml_per_100km
    from public.vehicles where id = 'aaaaaaaa-0000-0000-0000-00000000000a'$$,
  $$values ('aaaaaaaa-0000-0000-0000-00000000000a'::uuid, 'aaaaaaaa-0000-0000-0000-000000000000'::uuid,
      '2026-01-01 08:00:00+00'::timestamptz, 'Golf GTI', 'e5'::public.fuel_type, 1200, 55000,
      'VW Golf', 'KA-AB 123', 6500)$$,
  'the edit is stored, id, user_id and created_at are unchanged');

-- A attacks B: a fixed column fails outright, an editable one matches no row (RLS).
select throws_ok(
  $$update public.vehicles set created_at = '2030-01-01 00:00:00+00'
    where id = 'bbbbbbbb-0000-0000-0000-00000000000b'$$,
  '42501', 'permission denied for table vehicles', 'A cannot change created_at of B''s vehicle');
select lives_ok(
  $$update public.vehicles set name = 'Hacked' where id = 'bbbbbbbb-0000-0000-0000-00000000000b'$$,
  'A updating an editable column of B''s vehicle raises no error (RLS matches no row)');

reset role;
select results_eq(
  $$select id, user_id, created_at, name from public.vehicles where id = 'bbbbbbbb-0000-0000-0000-00000000000b'$$,
  $$values ('bbbbbbbb-0000-0000-0000-00000000000b'::uuid, 'bbbbbbbb-0000-0000-0000-000000000000'::uuid,
      '2026-01-02 08:00:00+00'::timestamptz, 'Passat')$$,
  'B''s vehicle is untouched');

select * from finish();
rollback;

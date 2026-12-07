-- Column privileges on vehicles (#113): signed-in users may update only the columns the app edits.
-- RLS limits the rows, the grants limit the columns: id, user_id and created_at stay fixed even on
-- own vehicles. A missing column privilege fails the whole statement before RLS is looked at.
begin;
select plan(10);

-- Fixtures, created as postgres (bypasses RLS and grants).
insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-000000000000', 'a@test.local'),
  ('bbbbbbbb-0000-0000-0000-000000000000', 'b@test.local');

insert into public.vehicles (id, user_id, name, fuel_type, initial_odometer_km, tank_capacity_ml, created_at) values
  ('aaaaaaaa-0000-0000-0000-00000000000a', 'aaaaaaaa-0000-0000-0000-000000000000', 'Golf', 'e10', 1000, 50000,
   '2026-01-01 08:00:00+00'),
  ('bbbbbbbb-0000-0000-0000-00000000000b', 'bbbbbbbb-0000-0000-0000-000000000000', 'Passat', 'diesel', 2000, 60000,
   '2026-01-02 08:00:00+00');

-- The grants themselves: exactly the columns of toRow in vehiclesApi.ts, nothing table-wide.
select ok(not has_table_privilege('authenticated', 'public.vehicles', 'UPDATE'),
  'authenticated has no table-wide UPDATE on vehicles');
select results_eq(
  $$select attname::text from pg_attribute
    where attrelid = 'public.vehicles'::regclass and attnum > 0 and not attisdropped
      and has_column_privilege('authenticated', attrelid, attnum, 'UPDATE')
    order by attname::text collate "C"$$,
  $$values ('fuel_type'), ('initial_odometer_km'), ('license_plate'), ('make_model'),
    ('manufacturer_consumption_ml_per_100km'), ('name'), ('tank_capacity_ml')$$,
  'authenticated may update exactly the columns the app edits');
select ok(not has_any_column_privilege('anon', 'public.vehicles', 'UPDATE'),
  'anon cannot update any vehicle column');

-- Act as user A.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000000","role":"authenticated"}', true);

select throws_ok(
  $$update public.vehicles set id = 'aaaaaaaa-0000-0000-0000-0000000000ff'
    where id = 'aaaaaaaa-0000-0000-0000-00000000000a'$$,
  '42501', 'permission denied for table vehicles', 'A cannot change the id of an own vehicle');
-- Even the unchanged own user_id is rejected: the grant decides, not the RLS check.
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
update public.vehicles set name = 'Hacked' where id = 'bbbbbbbb-0000-0000-0000-00000000000b';

reset role;
select results_eq(
  $$select id, user_id, created_at, name from public.vehicles where id = 'bbbbbbbb-0000-0000-0000-00000000000b'$$,
  $$values ('bbbbbbbb-0000-0000-0000-00000000000b'::uuid, 'bbbbbbbb-0000-0000-0000-000000000000'::uuid,
      '2026-01-02 08:00:00+00'::timestamptz, 'Passat')$$,
  'B''s vehicle is untouched');

select * from finish();
rollback;

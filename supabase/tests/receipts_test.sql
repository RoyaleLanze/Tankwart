-- Receipt photos (M3, #13): user A must neither read nor write objects in user B's folder.
-- The Storage API runs these statements on storage.objects with the user's role, so plain SQL tests the policies.
-- Size and mime limits are enforced by the Storage API itself, so only the bucket settings are checked here.
-- Writes also need an own refueling whose id is the file name (#279).
begin;
select plan(45);

-- Deleting via SQL is blocked by a storage trigger unless this is set; the Storage API sets it too.
set local storage.allow_delete_query = 'true';

insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-000000000000', 'a@test.local'),
  ('bbbbbbbb-0000-0000-0000-000000000000', 'b@test.local');

insert into public.vehicles (id, user_id, name, fuel_type, initial_odometer_km, tank_capacity_ml) values
  ('aaaaaaaa-0000-0000-0000-00000000000a', 'aaaaaaaa-0000-0000-0000-000000000000', 'Golf', 'e10', 1000, 50000),
  ('bbbbbbbb-0000-0000-0000-00000000000b', 'bbbbbbbb-0000-0000-0000-000000000000', 'Passat', 'diesel', 2000, 60000);

insert into public.refuelings (id, vehicle_id, refueled_on, volume_ml, price_per_liter_tenth_cents, total_cents, odometer_km, station_name) values
  ('aaaaaaaa-0000-0000-0000-0000000000a1', 'aaaaaaaa-0000-0000-0000-00000000000a', '2026-10-01', 40000, 1749, 6996, 1050, 'Aral'),
  ('bbbbbbbb-0000-0000-0000-0000000000b1', 'bbbbbbbb-0000-0000-0000-00000000000b', '2026-10-01', 45000, 1659, 7466, 2050, 'Shell');

insert into storage.objects (bucket_id, name, metadata) values
  ('receipts', 'bbbbbbbb-0000-0000-0000-000000000000/bbbbbbbb-0000-0000-0000-0000000000b1.jpg', '{"v":"orig"}');

create function pg_temp.receipt_of_b() returns jsonb language sql as $$
  select metadata from storage.objects
  where bucket_id = 'receipts' and name = 'bbbbbbbb-0000-0000-0000-000000000000/bbbbbbbb-0000-0000-0000-0000000000b1.jpg';
$$;

-- Bucket settings.
select results_eq(
  $$select public, file_size_limit, allowed_mime_types from storage.buckets where id = 'receipts'$$,
  $$values (false, 5242880::bigint, array['image/jpeg', 'image/png'])$$,
  'receipts bucket is private, limited to 5 MiB and to JPEG/PNG');
-- This test keeps all four layers in place and for signed-in users only. It selects by the bucket in the
-- policy expressions, not by the policy name, so a renamed or added policy for this bucket is caught too.
-- Not covered: a policy on storage.objects without any bucket filter, which would apply to all buckets.
select is(
  (select string_agg(cmd || ' ' || roles::text, ', ' order by cmd collate "C") from pg_policies
   where schemaname = 'storage' and tablename = 'objects'
     and concat(qual, ' ', with_check) like '%''receipts''%'),
  'DELETE {authenticated}, INSERT {authenticated}, SELECT {authenticated}, UPDATE {authenticated}',
  'receipts have one policy per command, all for authenticated only');

-- Anonymous users: no policy, so nothing is visible or writable.
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is_empty($$select 1 from storage.objects where bucket_id = 'receipts'$$, 'anon sees no receipts');
select throws_ok(
  $$insert into storage.objects (bucket_id, name) values ('receipts', 'bbbbbbbb-0000-0000-0000-000000000000/bbbbbbbb-0000-0000-0000-0000000000b1.jpg')$$,
  '42501', 'new row violates row-level security policy for table "objects"', 'anon cannot upload receipts');
update storage.objects set metadata = '{"v":"anon"}' where bucket_id = 'receipts';
delete from storage.objects where bucket_id = 'receipts';

-- Act as user A.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000000","role":"authenticated"}', true);

select lives_ok(
  $$insert into storage.objects (bucket_id, name, metadata)
    values ('receipts', 'aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-0000000000a1.jpg', '{"v":"orig"}')$$,
  'A can upload into the own folder');
select results_eq(
  $$select name from storage.objects where bucket_id = 'receipts'$$,
  $$values ('aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-0000000000a1.jpg')$$,
  'A sees only receipts in the own folder');
update storage.objects set metadata = '{"v":"new"}'
where name = 'aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-0000000000a1.jpg';
select is(
  (select metadata from storage.objects where name = 'aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-0000000000a1.jpg'),
  '{"v":"new"}'::jsonb, 'A can replace an own receipt');
-- The app uploads with upsert: true; this is the statement the Storage API runs for it.
select lives_ok(
  $$insert into storage.objects (bucket_id, name, metadata)
    values ('receipts', 'aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-0000000000a1.jpg', '{"v":"upsert"}')
    on conflict (bucket_id, name collate "C") where archived_at is null do update set metadata = excluded.metadata$$,
  'A can replace an own receipt by upsert');
select is(
  (select metadata from storage.objects where name = 'aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-0000000000a1.jpg'),
  '{"v":"upsert"}'::jsonb, 'the upsert replaced the own receipt');

-- Well-formed names in the own folder, but no own refueling with that id (#279): rejected.
select throws_ok(
  $$insert into storage.objects (bucket_id, name) values ('receipts', 'aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-0000000000a9.jpg')$$,
  '42501', 'new row violates row-level security policy for table "objects"', 'A cannot upload a receipt for a refueling that does not exist');
select throws_ok(
  $$insert into storage.objects (bucket_id, name) values ('receipts', 'aaaaaaaa-0000-0000-0000-000000000000/bbbbbbbb-0000-0000-0000-0000000000b1.jpg')$$,
  '42501', null, 'A cannot upload a receipt for B''s refueling into the own folder');
select throws_ok(
  $$update storage.objects set name = 'aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-0000000000a9.jpg'
    where name = 'aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-0000000000a1.jpg'$$,
  '42501', null, 'A cannot rename an own receipt to a refueling that does not exist');
select throws_ok(
  $$update storage.objects set name = 'aaaaaaaa-0000-0000-0000-000000000000/bbbbbbbb-0000-0000-0000-0000000000b1.jpg'
    where name = 'aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-0000000000a1.jpg'$$,
  '42501', null, 'A cannot rename an own receipt to B''s refueling');

-- A attacks B: rejected writes.
select throws_ok(
  $$insert into storage.objects (bucket_id, name) values ('receipts', 'bbbbbbbb-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-0000000000a1.jpg')$$,
  '42501', 'new row violates row-level security policy for table "objects"', 'A cannot upload into B''s folder');
select throws_ok(
  $$insert into storage.objects (bucket_id, name) values ('receipts', 'bbbbbbbb-0000-0000-0000-000000000000/bbbbbbbb-0000-0000-0000-0000000000b1.jpg')$$,
  '42501', null, 'A cannot overwrite B''s receipt by uploading under its name');
select throws_ok(
  $$insert into storage.objects (bucket_id, name) values ('receipts', 'x.jpg')$$,
  '42501', null, 'A cannot upload outside of a user folder');
select throws_ok(
  $$insert into storage.objects (bucket_id, name)
    values ('receipts', 'x/aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-0000000000a1.jpg')$$,
  '42501', null, 'A cannot upload with the own uid as a later path segment');
select throws_ok(
  $$insert into storage.objects (bucket_id, name) values ('receipts', 'not-a-uuid/aaaaaaaa-0000-0000-0000-0000000000a1.jpg')$$,
  '42501', null, 'A cannot upload into a folder that is not a uid');
select throws_ok(
  $$insert into storage.objects (bucket_id, name) values ('receipts', 'aaaaaaaa-0000-0000-0000-000000000000/sub/aaaaaaaa-0000-0000-0000-0000000000a1.jpg')$$,
  '42501', null, 'A cannot upload into a subfolder of the own folder');
select throws_ok(
  $$insert into storage.objects (bucket_id, name) values ('receipts', 'aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-0000000000a1.png')$$,
  '42501', null, 'A cannot upload a receipt without the .jpg name');
select throws_ok(
  $$insert into storage.objects (bucket_id, name) values ('receipts', 'aaaaaaaa-0000-0000-0000-000000000000/receipt.jpg')$$,
  '42501', null, 'A cannot upload a receipt whose name is not a refueling id');
select throws_ok(
  $$update storage.objects set name = 'aaaaaaaa-0000-0000-0000-000000000000/receipt.jpg' where name = 'aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-0000000000a1.jpg'$$,
  '42501', null, 'A cannot rename an own receipt to a name that is not a refueling id');
select throws_ok(
  $$update storage.objects set name = 'bbbbbbbb-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-0000000000a1.jpg'
    where name = 'aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-0000000000a1.jpg'$$,
  '42501', null, 'A cannot move an own receipt into B''s folder');

-- A attacks B: silently ignored writes, verified below. B's objects are invisible to A,
-- so A's update and delete find no rows even before their own policies apply.
select is_empty($$select 1 from storage.objects where name like 'bbbbbbbb%'$$, 'A cannot read B''s receipt');
update storage.objects set metadata = '{"v":"hacked"}' where bucket_id = 'receipts' and name like 'bbbbbbbb%';
delete from storage.objects where bucket_id = 'receipts' and name like 'bbbbbbbb%';
update storage.objects set name = 'aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-0000000000a2.jpg' where bucket_id = 'receipts' and name like 'bbbbbbbb%';

-- Orphaned photo (#287): the refueling is deleted first. Read and delete do not need the row, so A can clean up.
delete from public.refuelings where id = 'aaaaaaaa-0000-0000-0000-0000000000a1';
select is_empty($$select 1 from public.refuelings where id = 'aaaaaaaa-0000-0000-0000-0000000000a1'$$, 'A deleted the own refueling of the photo');
select results_eq(
  $$select name from storage.objects where bucket_id = 'receipts'$$,
  $$values ('aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-0000000000a1.jpg')$$,
  'A can still read an own receipt whose refueling is deleted');
delete from storage.objects where name = 'aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-0000000000a1.jpg';
select is_empty($$select 1 from storage.objects where bucket_id = 'receipts'$$, 'A can delete an own receipt whose refueling is deleted');

-- Path on the refueling: '<own uid>/<id of this row>.jpg' only.
create function pg_temp.add_refueling(id uuid, path text, km int) returns void language sql as $$
  insert into public.refuelings (id, vehicle_id, refueled_on, volume_ml, price_per_liter_tenth_cents, total_cents, odometer_km, station_name, receipt_path)
  values (id, 'aaaaaaaa-0000-0000-0000-00000000000a', '2026-11-01', 40000, 1749, 6996, km, 'Aral', path);
$$;
select lives_ok($$select pg_temp.add_refueling('aaaaaaaa-0000-0000-0000-0000000000a3', null, 1100)$$, 'A can save a refueling without photo');
select lives_ok($$update public.refuelings set receipt_path = 'aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-0000000000a3.jpg' where id = 'aaaaaaaa-0000-0000-0000-0000000000a3'$$,
  'A can add the photo path to an own refueling later');
select throws_ok($$update public.refuelings set receipt_path = 'aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-0000000000a1.jpg' where id = 'aaaaaaaa-0000-0000-0000-0000000000a3'$$,
  '23514', 'new row for relation "refuelings" violates check constraint "refuelings_receipt_path_check"', 'A cannot point an own refueling at the photo of another refueling');
select lives_ok($$select pg_temp.add_refueling('aaaaaaaa-0000-0000-0000-0000000000a4', 'aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-0000000000a4.jpg', 1200)$$,
  'A can save a refueling with its photo in the own folder');
select throws_ok($$select pg_temp.add_refueling('bbbbbbbb-0000-0000-0000-0000000000b1', 'bbbbbbbb-0000-0000-0000-000000000000/bbbbbbbb-0000-0000-0000-0000000000b1.jpg', 1300)$$,
  '42501', 'new row violates row-level security policy for table "refuelings"', 'A cannot link a refueling to a path in B''s folder');
select throws_ok(
  $$update public.refuelings set receipt_path = 'bbbbbbbb-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-0000000000a4.jpg' where odometer_km = 1200$$,
  '42501', 'new row violates row-level security policy for table "refuelings"', 'A cannot move the photo path into B''s folder');
update public.refuelings set receipt_path = null where odometer_km = 1200;
select is((select receipt_path from public.refuelings where odometer_km = 1200), null, 'A can remove the photo path');

reset role;
select is(pg_temp.receipt_of_b(), '{"v":"orig"}'::jsonb, 'nobody but B changed or deleted B''s receipt');
-- A's own receipt was deleted above, so any object in A's folder could only be B's renamed one.
select is_empty($$select 1 from storage.objects where bucket_id = 'receipts' and name like 'aaaaaaaa%'$$,
  'A cannot rename B''s receipt into the own folder');

-- Shape of the path (as postgres, so only the CHECK applies). The row id is always ...a2.
select throws_ok($$select pg_temp.add_refueling('aaaaaaaa-0000-0000-0000-0000000000a2', 'aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-0000000000a1.jpg', 1400)$$, '23514',
  'new row for relation "refuelings" violates check constraint "refuelings_receipt_path_check"',
  'a path with the id of another refueling is rejected');
select throws_ok($$select pg_temp.add_refueling('aaaaaaaa-0000-0000-0000-0000000000a2', 'aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-0000000000a2.png', 1400)$$, '23514',
  'new row for relation "refuelings" violates check constraint "refuelings_receipt_path_check"',
  'a path without .jpg is rejected');
select throws_ok($$select pg_temp.add_refueling('aaaaaaaa-0000-0000-0000-0000000000a2', 'aaaaaaaa-0000-0000-0000-0000000000a2.jpg', 1400)$$, '23514',
  'new row for relation "refuelings" violates check constraint "refuelings_receipt_path_check"',
  'a path without user folder is rejected');
select throws_ok($$select pg_temp.add_refueling('aaaaaaaa-0000-0000-0000-0000000000a2', 'aaaaaaaa-0000-0000-0000-000000000000/sub/aaaaaaaa-0000-0000-0000-0000000000a2.jpg', 1400)$$, '23514',
  'new row for relation "refuelings" violates check constraint "refuelings_receipt_path_check"',
  'a nested path is rejected');
select throws_ok($$select pg_temp.add_refueling('aaaaaaaa-0000-0000-0000-0000000000a2', 'aaaaaaaa-0000-0000-0000-000000000000/', 1400)$$, '23514',
  'new row for relation "refuelings" violates check constraint "refuelings_receipt_path_check"',
  'a path without file name is rejected');
select throws_ok($$select pg_temp.add_refueling('aaaaaaaa-0000-0000-0000-0000000000a2', 'receipts/aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-0000000000a2.jpg', 1400)$$, '23514',
  'new row for relation "refuelings" violates check constraint "refuelings_receipt_path_check"',
  'a path with the bucket name in front is rejected');
select throws_ok($$select pg_temp.add_refueling('aaaaaaaa-0000-0000-0000-0000000000a2', 'AAAAAAAA-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-0000000000a2.jpg', 1400)$$, '23514',
  'new row for relation "refuelings" violates check constraint "refuelings_receipt_path_check"',
  'an upper-case uid is rejected, because auth.uid() is compared as lower-case text');
select throws_ok($$select pg_temp.add_refueling('aaaaaaaa-0000-0000-0000-0000000000a2', 'not-a-uuid/aaaaaaaa-0000-0000-0000-0000000000a2.jpg', 1400)$$, '23514',
  'new row for relation "refuelings" violates check constraint "refuelings_receipt_path_check"', 'a folder that is not a uid is rejected');
select throws_ok($$select pg_temp.add_refueling('aaaaaaaa-0000-0000-0000-0000000000a2', '', 1400)$$, '23514', 'new row for relation "refuelings" violates check constraint "refuelings_receipt_path_check"', 'an empty path is rejected');

select * from finish();
rollback;

-- Receipt photos (M3, #13, ADR 0012): private bucket, one folder per user, path on the refueling.
-- Object names are '<uid>/<refuelingId>.jpg', so one refueling has at most one photo and the name says
-- which row it belongs to. The account deletion (#99) removes everything under '<uid>/'.

-- Limits are enforced by the Storage API on upload. 5 MiB fits a compressed camera photo.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'receipts',
  'receipts',
  false,
  5 * 1024 * 1024,
  array['image/jpeg', 'image/png']
)
-- Keeps `db push` working if the bucket was already created in the dashboard.
on conflict (id) do update set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Object name inside the bucket 'receipts'; null when the refueling has no photo.
-- The CHECK binds the file name to this row's id. It cannot see the vehicle owner, so it only checks that
-- the folder looks like a uid; the policy below checks that it is the signed-in user's uid.
-- id::text is lower-case hex and hyphens only, so it is safe inside the regex.
alter table public.refuelings
  add column receipt_path text
    constraint refuelings_receipt_path_check check (
      receipt_path ~ ('^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/' || id::text || '\.jpg$')
    );

-- Same policy as before, plus: a stored path must lie in the signed-in user's folder.
drop policy "Users manage refuelings of their own vehicles" on public.refuelings;

create policy "Users manage refuelings of their own vehicles"
  on public.refuelings for all to authenticated
  using (
    exists (
      select 1 from public.vehicles v
      where v.id = vehicle_id and v.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.vehicles v
      where v.id = vehicle_id and v.user_id = (select auth.uid())
    )
    and (receipt_path is null or split_part(receipt_path, '/', 1) = (select auth.uid())::text)
  );

-- Storage: signed-in users only touch objects in their own folder. No policy for anon, so anon gets nothing.
-- Writes must also have the name '<uid>/<uuid>.jpg' (the refueling id); no subfolders, no other names.
create policy "Users read their own receipts"
  on storage.objects for select to authenticated
  using (bucket_id = 'receipts' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Only the name shape is checked, not that the refueling exists, because the upload may come before the row.
-- The Storage API checks the MIME type from the request header only, not from the file content.
create policy "Users upload their own receipts"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'receipts'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and name ~ '^[^/]+/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.jpg$'
  );

-- Needed for upsert (replacing a photo under the same name).
create policy "Users replace their own receipts"
  on storage.objects for update to authenticated
  using (bucket_id = 'receipts' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (
    bucket_id = 'receipts'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and name ~ '^[^/]+/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.jpg$'
  );

create policy "Users delete their own receipts"
  on storage.objects for delete to authenticated
  using (bucket_id = 'receipts' and (storage.foldername(name))[1] = (select auth.uid())::text);

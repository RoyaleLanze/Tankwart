-- Receipt photos (M3, #13, ADR 0012): private bucket, one folder per user, path on the refueling.
-- Object names are '<uid>/<file>'. The account deletion (#99) removes everything under '<uid>/'.

-- Limits are enforced by the Storage API on upload. 5 MiB fits a compressed camera photo.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'receipts',
  'receipts',
  false,
  5 * 1024 * 1024,
  array['image/jpeg', 'image/png']
);

-- Object name inside the bucket 'receipts'; null when the refueling has no photo.
-- A CHECK cannot see the vehicle owner, so it only checks the shape; the policy below checks the uid.
alter table public.refuelings
  add column receipt_path text
    constraint refuelings_receipt_path_check check (
      receipt_path ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[^/]+$'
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
create policy "Users read their own receipts"
  on storage.objects for select to authenticated
  using (bucket_id = 'receipts' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Users upload their own receipts"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'receipts' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Needed for upsert (replacing a photo under the same name).
create policy "Users replace their own receipts"
  on storage.objects for update to authenticated
  using (bucket_id = 'receipts' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'receipts' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Users delete their own receipts"
  on storage.objects for delete to authenticated
  using (bucket_id = 'receipts' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Receipt uploads only for an existing own refueling (#279). Before, any well-formed name
-- '<uid>/<uuid>.jpg' was accepted, so an account could fill the Storage quota with made-up ids.
-- This slows such abuse down but does not cap it: many refuelings via the API, or deleting the row after
-- the upload (orphaned photo), still fill the quota. Residual risk accepted (#279, #287).
-- The app uploads only after the row is stored (withReceipt in receiptSave.ts), so the row always exists.
-- Only WITH CHECK changes; USING, SELECT and DELETE stay, so orphaned photos can still be read and deleted.
-- objects.name is qualified because vehicles has a column 'name' too, which would win inside the subquery.
alter policy "Users upload their own receipts"
  on storage.objects
  with check (
    bucket_id = 'receipts'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and name ~ '^[^/]+/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.jpg$'
    and exists (
      select 1 from public.refuelings r
      join public.vehicles v on v.id = r.vehicle_id
      where v.user_id = (select auth.uid())
        and storage.filename(objects.name) = r.id::text || '.jpg'
    )
  );

-- Same check for upsert (replacing a photo) and renames.
alter policy "Users replace their own receipts"
  on storage.objects
  with check (
    bucket_id = 'receipts'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and name ~ '^[^/]+/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.jpg$'
    and exists (
      select 1 from public.refuelings r
      join public.vehicles v on v.id = r.vehicle_id
      where v.user_id = (select auth.uid())
        and storage.filename(objects.name) = r.id::text || '.jpg'
    )
  );

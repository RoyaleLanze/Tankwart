-- Signed-in users may write only the refueling and profile columns the app sends (#411), as for
-- vehicles since #113. RLS decides which rows a user may change, column privileges decide which
-- columns. Before this, a user could change the id of an own refueling through the API, so it no
-- longer matched its receipt path '<uid>/<id>.jpg' and the read-back by id (ADR 0017/0023), move
-- it to another own vehicle and set created_at.
-- Refuelings, insert: what createRefueling in refuelingsApi.ts sends, toRow plus the id made by
-- the app and the vehicle. The offline queue (ADR 0023) sends the same insert and reads the row
-- back on 23505; there is no upsert. receipt_path is also allowed: it may be updated right after
-- anyway, so allowing it on insert opens nothing. created_at comes from its default.
-- Refuelings, update: what updateRefueling sends, toRow, plus receipt_path from receiptsApi.ts.
-- id and vehicle_id are fixed once the row exists.
-- Profiles: the sign-up trigger creates the row (security definer, not affected by grants), the
-- app only sets active_vehicle_id (profileApi.ts). There is no insert policy, so revoking insert
-- changes nothing for the app.
-- A new editable column must be added to these grants, otherwise saving fails with 42501;
-- the column list tests in refuelings_profiles_column_grants_test.sql catch a missing one.
-- Revoking a table privilege also revokes the column privileges of that kind; select and
-- delete stay as they are. anon has no rights on both tables since the init migration.
revoke insert on public.refuelings from authenticated;
grant insert (
  id,
  vehicle_id,
  refueled_on,
  volume_ml,
  price_per_liter_tenth_cents,
  total_cents,
  odometer_km,
  station_id,
  station_name,
  station_address,
  is_full_tank,
  previous_missed,
  note,
  receipt_path
) on public.refuelings to authenticated;

revoke update on public.refuelings from authenticated;
grant update (
  refueled_on,
  volume_ml,
  price_per_liter_tenth_cents,
  total_cents,
  odometer_km,
  station_id,
  station_name,
  station_address,
  is_full_tank,
  previous_missed,
  note,
  receipt_path
) on public.refuelings to authenticated;

revoke insert on public.profiles from authenticated;
revoke update on public.profiles from authenticated;
grant update (active_vehicle_id) on public.profiles to authenticated;

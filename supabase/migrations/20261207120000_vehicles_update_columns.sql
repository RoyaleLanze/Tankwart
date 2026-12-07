-- Signed-in users may update only the vehicle columns the app edits (#113).
-- RLS decides which rows a user may change, column privileges decide which columns. Before this,
-- a user could change id and created_at of an own vehicle through the API, and created_at picks
-- the active vehicle when none is stored (ADR 0012). The list matches toRow in vehiclesApi.ts.
-- Revoking the table privilege also revokes all column privileges of that kind; insert, select
-- and delete stay as they are. anon has no rights on vehicles since the init migration.
revoke update on public.vehicles from authenticated;
grant update (
  name,
  fuel_type,
  initial_odometer_km,
  tank_capacity_ml,
  make_model,
  license_plate,
  manufacturer_consumption_ml_per_100km
) on public.vehicles to authenticated;

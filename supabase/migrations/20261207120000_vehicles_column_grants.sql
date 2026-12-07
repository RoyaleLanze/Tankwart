-- Signed-in users may write only the vehicle columns the app sends (#113).
-- RLS decides which rows a user may change, column privileges decide which columns. Before this,
-- a user could set id and created_at of an own vehicle through the API, and created_at picks the
-- active vehicle when none is stored (ADR 0012).
-- Insert: what createVehicle in vehiclesApi.ts sends, toRow plus the id made by the app
-- (ADR 0017). user_id and created_at come from their defaults, which need no privilege.
-- Update: what updateVehicle sends, toRow.
-- A new editable column must be added to these grants, otherwise saving fails with 42501;
-- the column list tests in vehicles_column_grants_test.sql catch a missing one.
-- Revoking a table privilege also revokes the column privileges of that kind; select and
-- delete stay as they are. anon has no rights on vehicles since the init migration.
revoke insert on public.vehicles from authenticated;
grant insert (
  id,
  name,
  fuel_type,
  initial_odometer_km,
  tank_capacity_ml,
  make_model,
  license_plate,
  manufacturer_consumption_ml_per_100km
) on public.vehicles to authenticated;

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

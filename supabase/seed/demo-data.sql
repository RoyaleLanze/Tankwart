-- Example data: vehicles and about 12 months of refuelings (Corsa about 10), the last one
-- at most two days before the run (dates are relative to current_date).
--   slot a: Golf E10 (active) and Corsa E5
--   slot b: Passat Diesel
-- The rows follow the app rules from M4: increasing km, 0.50–4.00 €/L,
-- liters <= tank size x 1.1, no date in the future, at most one refueling per vehicle and day.
--
-- Locally this file runs after users.sql on `supabase db reset`.
-- Cloud: the accounts must exist first (normal sign-up), then
--   npx supabase db query --remote --file supabase/seed/demo-data.sql
--
-- Re-runnable: it first deletes ALL vehicles of the accounts listed below (refuelings
-- cascade, profiles.active_vehicle_id is reset), then inserts the data again with fresh dates.
-- Accounts that do not exist are skipped, other users are never touched. Receipt photos in
-- Storage are not removed; they are only paths, so they do not block the delete.
-- Passwords are not part of this file.
-- Warning for the cloud run: this deletes all vehicles of the mapped accounts, including data
-- the reviewers entered themselves. Run it only right after creating the accounts (or
-- deliberately to reset them), and first check that nutzer-a/b@tankwart.local do not exist
-- in the cloud.
--
-- Everything sits in one DO block because `db query` accepts only a single statement.

do $seed$
begin
  -- Which account gets which data: slot -> email. Whichever of these users exists is filled.
  create temp table demo_users on commit drop as
  select a.slot, u.id as user_id
  from (values
    ('a', 'nutzer-a@tankwart.local'),
    ('a', 'pruefer-a@tankwart.example'),
    ('b', 'nutzer-b@tankwart.local'),
    ('b', 'pruefer-b@tankwart.example')
  ) as a (slot, email)
  join auth.users u on u.email = a.email;

  delete from public.vehicles where user_id in (select user_id from demo_users);

  -- One row per vehicle plus the parameters of its generated refuelings (see below).
  create temp table demo_vehicles on commit drop as
  select * from (values
    ('a', 'Golf', 'e10'::public.fuel_type, 48200, 50000, 'VW Golf VII 1.5 TSI', 'KA-TW 101', 5800,
     true,
     26, 14, 560, 64, 1720,
     array['Aral|Durlacher Allee 50, 76131 Karlsruhe', 'JET|Rheinhafenstraße 10, 76189 Karlsruhe',
           'Shell|Ettlinger Straße 2, 76137 Karlsruhe']),
    ('a', 'Corsa', 'e5', 91500, 45000, 'Opel Corsa F', 'KA-TW 202', 5400, false,
     6, 60, 480, 58, 1790,
     array['Esso|Kriegsstraße 120, 76135 Karlsruhe', 'Aral|Durlacher Allee 50, 76131 Karlsruhe']),
    ('b', 'Passat', 'diesel', 132000, 66000, 'VW Passat Variant 2.0 TDI', 'S-TW 303', 5200, true,
     17, 21, 880, 60, 1640,
     array['Shell|Heilbronner Straße 300, 70469 Stuttgart',
           'TotalEnergies|Pragstraße 20, 70376 Stuttgart',
           'JET|Neckartalstraße 5, 70376 Stuttgart'])
  ) as p (slot, name, fuel_type, initial_odometer_km, tank_capacity_ml, make_model, license_plate,
          manufacturer_consumption_ml_per_100km, is_active,
          fills, every_days, base_km, ml_per_km, base_price, stations);

  insert into public.vehicles (
    user_id, name, fuel_type, initial_odometer_km, tank_capacity_ml,
    make_model, license_plate, manufacturer_consumption_ml_per_100km
  )
  select u.user_id, p.name, p.fuel_type, p.initial_odometer_km, p.tank_capacity_ml,
    p.make_model, p.license_plate, p.manufacturer_consumption_ml_per_100km
  from demo_vehicles p
  join demo_users u on u.slot = p.slot;

  update public.profiles pr set active_vehicle_id = v.id
  from demo_vehicles p
  join demo_users u on u.slot = p.slot
  join public.vehicles v on v.user_id = u.user_id and v.name = p.name
  where p.is_active and pr.id = u.user_id;

  -- Refuelings are generated per vehicle from a few parameters, deterministic (no random()).
  -- Every 10th refueling (i % 10 = 4) is a partial fill 5 L short of full; the next full fill
  -- tops up those 5 L, so the full-tank method still sees realistic consumption.
  -- 5 L keeps that next fill below the tank capacity of every vehicle.
  with plan as (
    select v.id as vehicle_id, v.initial_odometer_km, p.fills, p.every_days, p.base_km,
      p.ml_per_km, p.base_price, p.stations
    from demo_vehicles p
    join demo_users u on u.slot = p.slot
    join public.vehicles v on v.user_id = u.user_id and v.name = p.name
  ),
  fills as (
    select
      p.vehicle_id, p.stations, i,
      current_date - (p.fills - 1 - i) * p.every_days - i % 3 as refueled_on,
      p.initial_odometer_km + (i + 1) * p.base_km + i * 37 % 120 as odometer_km,
      p.ml_per_km + i * 7 % 9 - 4 as ml_per_km,
      p.base_price + round(50 * sin(i * 0.5))::int + i * 29 % 40 - 20 as price,
      i % 10 = 4 and i < p.fills - 1 as partial,
      p.initial_odometer_km
    from plan p
    cross join generate_series(0, p.fills - 1) as i
  ),
  volumes as (
    select f.*,
      (odometer_km - lag(odometer_km, 1, initial_odometer_km) over w) * ml_per_km
        - case when partial then 5000 else 0 end
        + case when lag(partial, 1, false) over w then 5000 else 0 end as volume_ml
    from fills f
    window w as (partition by f.vehicle_id order by i)
  )
  insert into public.refuelings (
    vehicle_id, refueled_on, volume_ml, price_per_liter_tenth_cents, total_cents,
    odometer_km, station_name, station_address, is_full_tank
  )
  select
    vehicle_id, refueled_on, volume_ml, price,
    round(volume_ml::numeric * price / 10000)::int,
    odometer_km,
    split_part(stations[1 + i % cardinality(stations)], '|', 1),
    split_part(stations[1 + i % cardinality(stations)], '|', 2),
    not partial
  from volumes;
end
$seed$;

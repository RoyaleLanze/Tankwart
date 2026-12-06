import { useMemo, useState } from "react";

import type { Vehicle } from "@/features/vehicles/types";

import { loadSavingsSettings, saveSavingsSettings } from "../api/savingsSettingsStorage";
import { savingsVolumeMl } from "../logic/cheapestStation";
import type { SavingsSettings } from "../logic/savingsSettings";
import { type Detour, type Refill, resolveDetour } from "../logic/stationCost";
import { useDetourConsumption } from "./useDetourConsumption";

/**
 * What the savings of the station list and the cost breakdown of the detail are calculated with
 * (ADR 0022): the chosen share of the tank and the switch "Umweg einrechnen" (stored on the
 * device, read once per screen), the detour that results from it and the consumption, and the
 * refill. The refill is undefined without a vehicle (no tank size). Keep the result stable
 * between renders: `refill` is a dependency of the list's `select`.
 */
export function useSavings(vehicle: Vehicle | undefined) {
  const [settings, setSettings] = useState(loadSavingsSettings);
  const consumption = useDetourConsumption(vehicle);
  const detour: Detour = useMemo(
    () => resolveDetour(settings.detourSetting, consumption),
    [settings.detourSetting, consumption],
  );
  const tankCapacityMl = vehicle?.tankCapacityMl;
  const { tankSharePercent } = settings;
  const refill = useMemo<Refill | undefined>(
    () =>
      tankCapacityMl === undefined
        ? undefined
        : {
            volumeMl: savingsVolumeMl(tankCapacityMl, tankSharePercent),
            consumptionMlPer100Km: detour.consumptionMlPer100Km,
          },
    [tankCapacityMl, tankSharePercent, detour],
  );

  const change = (changes: Partial<SavingsSettings>) => {
    const next = { ...settings, ...changes };
    setSettings(next);
    saveSavingsSettings(next);
  };
  return { settings, detour, refill, change };
}

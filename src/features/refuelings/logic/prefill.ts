// "Refuel here" (M11): what a station tells the refueling form. Pure; the station comes from
// the stations feature, only the fields needed here are described.
import type { FuelType } from "@/features/vehicles/types";
import { formatStationAddress } from "@/features/stations/logic/stationAddress";

import { pricePerLiterInputText, type RefuelingFormValues } from "./formValues";

export type PrefillStation = {
  id: string;
  name: string;
  street: string | null;
  houseNumber: string | null;
  place: string | null;
  pricesTenthCents: Record<FuelType, number | null>;
};

/**
 * `values` with station and price of `station`: the price of the vehicle's fuel, empty if the
 * station does not sell it. All other values stay, so a restored draft keeps what was typed.
 */
export function prefillFromStation(
  values: RefuelingFormValues,
  station: PrefillStation,
  fuelType: FuelType,
): RefuelingFormValues {
  const price = station.pricesTenthCents[fuelType];
  return {
    ...values,
    stationId: station.id,
    stationName: station.name,
    stationAddress: formatStationAddress(station) ?? "",
    pricePerLiter: price === null ? "" : pricePerLiterInputText(price),
  };
}

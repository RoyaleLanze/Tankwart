// "Refuel here" (M11): what a station tells the refueling form. Pure; the station comes from
// the stations feature, only the fields needed here are described.
import type { FuelType } from "@/features/vehicles/types";
import { formatStationAddress } from "@/features/stations/logic/stationAddress";

import { defaultFormValues } from "./formSchema";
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
 * station does not sell it. `separator` is the decimal separator of the UI language.
 */
export function prefillFromStation(
  values: RefuelingFormValues,
  station: PrefillStation,
  fuelType: FuelType,
  separator: string,
): RefuelingFormValues {
  const price = station.pricesTenthCents[fuelType];
  return {
    ...values,
    stationId: station.id,
    stationName: station.name,
    stationAddress: formatStationAddress(station) ?? "",
    pricePerLiter: price === null ? "" : pricePerLiterInputText(price, separator),
  };
}

/** A station suggestion; `isPriceFresh` says whether its prices may go into the form. */
export type SuggestedStation = { station: PrefillStation; isPriceFresh: boolean };

/**
 * "Nächste Tankstelle": like `prefillFromStation`, but the price already in the form stays if the
 * station does not sell the vehicle's fuel or its prices are outdated (the user may know better).
 */
export function suggestStation(
  values: RefuelingFormValues,
  { station, isPriceFresh }: SuggestedStation,
  fuelType: FuelType,
  separator: string,
): RefuelingFormValues {
  const filled = prefillFromStation(values, station, fuelType, separator);
  const takesPrice = isPriceFresh && station.pricesTenthCents[fuelType] !== null;
  return takesPrice ? filled : { ...filled, pricePerLiter: values.pricePerLiter };
}

type StartValuesInput = {
  today: string;
  /** The stored draft of a new refueling, if there is one. */
  draft: RefuelingFormValues | null;
  /** Set when the form is opened with "Refuel here". */
  station?: PrefillStation;
  fuelType: FuelType;
  /** Decimal separator of the UI language, for the price of a station. */
  separator: string;
};

/**
 * What the form of a new refueling starts with. A chosen station means a fresh form with
 * station and price, the draft is left alone (it stays stored until the user types into the new
 * form). Otherwise the draft, or empty values; `isRestored` says whether it is the draft.
 */
export function startValues({ today, draft, station, fuelType, separator }: StartValuesInput) {
  const blank = defaultFormValues(today);
  if (station)
    return { values: prefillFromStation(blank, station, fuelType, separator), isRestored: false };
  return { values: draft ?? blank, isRestored: draft !== null };
}

/** The station fields of a form that was prefilled from a station. */
export type StationLink = Pick<RefuelingFormValues, "stationId" | "stationName" | "stationAddress">;

/**
 * Keeps id and address only while the name is the one of the chosen station: another name is
 * free text (M5), so id and address go; typing the name back brings them back. Returns `values`
 * itself if nothing changes.
 */
export function syncStationLink(
  values: RefuelingFormValues,
  linked: StationLink,
): RefuelingFormValues {
  const isLinked = values.stationName.trim() === linked.stationName.trim();
  const stationId = isLinked ? linked.stationId : null;
  const stationAddress = isLinked ? linked.stationAddress : "";
  if (stationId === values.stationId && stationAddress === values.stationAddress) return values;
  return { ...values, stationId, stationAddress };
}

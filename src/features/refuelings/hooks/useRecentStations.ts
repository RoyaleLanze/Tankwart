import { AccessibilityInfo } from "react-native";
import type { RefObject } from "react";

import { translate } from "@/lib/i18n";

import type { StationLink } from "../logic/prefill";
import type { RecentStationsModel, Refueling } from "../types";
import type { useRefuelingForm } from "./useRefuelingForm";

type Form = Pick<ReturnType<typeof useRefuelingForm>, "control" | "setValue" | "clearErrors">;

/**
 * Quick picks below the station field: the vehicle's latest stations from the refuelings that
 * are already loaded. A tap replaces the field, also a station from "Nächste Tankstelle", but
 * leaves all other fields alone: the prices of old refuelings are out of date. `linkedRef` then
 * points to the picked station, like in useNearestStationField, so its id and address stay while
 * the name stays. The chip row picks the stations itself (it watches the name, so typing does not
 * re-render the form); this hook only says what a tap does.
 */
export function useRecentStations(
  { control, setValue, clearErrors }: Form,
  refuelings: readonly Refueling[],
  linkedRef: RefObject<StationLink | undefined>,
): RecentStationsModel {
  function onPick(station: StationLink) {
    linkedRef.current = station;
    // The name first: while it differs from the link, the form would see a renamed station and
    // clear id and address again.
    setValue("stationName", station.stationName);
    setValue("stationId", station.stationId);
    setValue("stationAddress", station.stationAddress);
    clearErrors("stationName");
    // The tapped chip disappears and takes the screen reader focus with it.
    AccessibilityInfo.announceForAccessibility(
      translate("refuelingForm.stationPicked", { name: station.stationName }),
    );
  }

  return { control, refuelings, onPick };
}

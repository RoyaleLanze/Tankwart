import { formatDistance, formatPricePerLiterSpoken, joinSpoken } from "@/lib/format";
import { translate } from "@/lib/i18n";

import { formatStationAddress } from "./logic/stationAddress";
import type { StationHighlight } from "./logic/stationHighlight";
import { cheapestSpoken, priceGapSpoken, savingsSpoken } from "./messages";
import type { FuelType, Station } from "./types";

type Parts = {
  station: Station;
  fuelType: FuelType;
  /** Set on the highlighted card. */
  cheapest?: Pick<StationHighlight, "savings" | "detour">;
  /** Tenths of a cent dearer than the cheapest open station; never set on the highlighted card. */
  priceGap?: number;
};

/**
 * The one label of a station card for screen readers, so TalkBack does not read its parts one by
 * one. "Cheapest station" comes first, so users hear at once what is special; the savings, or
 * the gap to the cheapest price, close the label.
 */
export function stationCardLabel({ station, fuelType, cheapest, priceGap }: Parts): string {
  const price = station.pricesTenthCents[fuelType];
  const base = translate("stationCard.label", {
    name: station.name,
    place: joinSpoken([formatStationAddress(station), formatDistance(station.distanceMeters)]),
    price:
      price === null ? translate("stationCard.noPriceSpoken") : formatPricePerLiterSpoken(price),
    state: translate(station.isOpen ? "stationCard.open" : "stationCard.closed"),
  });
  return joinSpoken([
    cheapest && cheapestSpoken(cheapest.detour),
    base,
    priceGap !== undefined && priceGapSpoken(priceGap),
    cheapest?.savings && savingsSpoken(cheapest.savings, cheapest.detour),
  ]);
}

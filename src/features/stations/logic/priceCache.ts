// The last successfully loaded price list as it is kept on the device (M15, ADR 0010).
// Pure: reading and writing is in api/priceCacheStorage.ts.
import { z } from "zod";

import { METERS_PER_KM, TENTH_CENTS_PER_EURO } from "@/lib/units";

import { parseStationList } from "../api/pricesResponse";
import type { Station, StationList } from "../types";

/** Raise when the stored shape changes, so old entries are dropped instead of misread. */
export const PRICE_CACHE_VERSION = 1;

/** What the stored distances refer to: the device at that time or a searched place. */
export type SearchOrigin = { kind: "device" } | { kind: "place"; label: string };

export type StoredPrices = { list: StationList; origin: SearchOrigin };

const envelopeSchema = z.object({
  version: z.literal(PRICE_CACHE_VERSION),
  origin: z.discriminatedUnion("kind", [
    z.object({ kind: z.literal("device") }),
    z.object({ kind: z.literal("place"), label: z.string() }),
  ]),
  list: z.unknown(),
});

// The list is kept in the format of the prices function, so reading it again goes through the
// same validation (parseStationList) as a live answer.
function toWireStation({ distanceMeters, pricesTenthCents, ...station }: Station) {
  const euros = (tenthCents: number | null) =>
    tenthCents === null ? null : tenthCents / TENTH_CENTS_PER_EURO;
  return {
    ...station,
    dist: distanceMeters / METERS_PER_KM,
    e5: euros(pricesTenthCents.e5),
    e10: euros(pricesTenthCents.e10),
    diesel: euros(pricesTenthCents.diesel),
  };
}

export function serializePriceCache({ list, origin }: StoredPrices): string {
  const wire = {
    stations: list.stations.map(toWireStation),
    fetchedAt: list.fetchedAt.toISOString(),
  };
  return JSON.stringify({ version: PRICE_CACHE_VERSION, origin, list: wire });
}

/** Never throws: nothing stored, broken JSON, another version or wrong shape give null. */
export function parsePriceCache(raw: string | null): StoredPrices | null {
  if (raw === null) return null;
  try {
    const { origin, list } = envelopeSchema.parse(JSON.parse(raw));
    return { origin, list: parseStationList(list) };
  } catch {
    return null;
  }
}

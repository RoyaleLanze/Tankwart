// The only place that reads and writes the stored price list (ADR 0010, M15). localStorage is
// global once src/lib/supabase.ts has installed it. One key per user: another account on the
// device never sees these prices.
import { z } from "zod";

import { removeItemsWithPrefix } from "@/lib/localStorageKeys";
import { METERS_PER_KM, TENTH_CENTS_PER_EURO } from "@/lib/units";

import { RADIUS_OPTIONS_KM, type RadiusKm } from "../logic/sortStations";
import type { Station, StoredPrices } from "../types";
import { parseStationList } from "./pricesResponse";

export const PRICE_CACHE_KEY_PREFIX = "price-cache:";
/** Raise when the stored shape changes, so old entries are dropped instead of misread. */
export const PRICE_CACHE_VERSION = 1;

const keyFor = (userId: string) => `${PRICE_CACHE_KEY_PREFIX}${userId}`;

const envelopeSchema = z.object({
  version: z.literal(PRICE_CACHE_VERSION),
  origin: z.object({
    placeLabel: z.string().nullable(),
    radiusKm: z.custom<RadiusKm>((value) => RADIUS_OPTIONS_KM.some((km) => km === value)),
  }),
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

/** Never throws: nothing stored, broken JSON, another version, wrong shape or an empty list give null. */
function parse(raw: string | null): StoredPrices | null {
  if (raw === null) return null;
  try {
    const { origin, list } = envelopeSchema.parse(JSON.parse(raw));
    const parsed = parseStationList(list);
    return parsed.stations.length > 0 ? { origin, list: parsed } : null;
  } catch {
    return null;
  }
}

export function loadPriceCache(userId: string): StoredPrices | null {
  try {
    return parse(localStorage.getItem(keyFor(userId)));
  } catch (error) {
    console.warn("Stored prices could not be loaded", error);
    return null;
  }
}

/** A failed write is only logged: the stored list is a convenience, never worth a crash. */
export function savePriceCache(userId: string, { list, origin }: StoredPrices): void {
  try {
    const wire = {
      stations: list.stations.map(toWireStation),
      fetchedAt: list.fetchedAt.toISOString(),
    };
    localStorage.setItem(
      keyFor(userId),
      JSON.stringify({ version: PRICE_CACHE_VERSION, origin, list: wire }),
    );
  } catch (error) {
    console.warn("Prices could not be stored", error);
  }
}

/** Deletes the stored prices of all users on this device (used when signing out). */
export function clearAllPriceCaches(): void {
  try {
    removeItemsWithPrefix(PRICE_CACHE_KEY_PREFIX);
  } catch (error) {
    console.warn("Stored prices could not be cleared", error);
  }
}

// Parses the answers (list, detail) of the prices function into the app's types. Pure, so it is
// tested without a server. Field names are Tankerkönig's (list.php, detail.php), passed through.
import { z } from "zod";

import { METERS_PER_KM, TENTH_CENTS_PER_EURO } from "@/lib/units";

import type { OpeningTime, Station, StationDetail, StationList } from "../types";

/** Euros per liter → tenths of a cent. Tankerkönig reports a missing price as false or null. */
function toTenthCents(value: unknown): number | null {
  if (typeof value !== "number") return null;
  const tenthCents = Math.round(value * TENTH_CENTS_PER_EURO);
  // 0 (or less, or a price below half a tenth cent) is no real price; it must never count
  // as the cheapest (#66).
  return tenthCents > 0 ? tenthCents : null;
}

const price = z.unknown().transform(toTenthCents);
// Tankerkönig sends missing texts as "" or null; the app only knows null. Only id, name,
// distance and open state are required for a station, the address parts are optional.
const optionalText = z
  .string()
  .nullish()
  .transform((text) => text?.trim() || null);

// What list and detail answers share for a station.
const stationFields = {
  id: z.string(),
  name: z.string(),
  brand: optionalText,
  street: optionalText,
  houseNumber: optionalText,
  place: optionalText,
  isOpen: z.boolean(),
  e5: price,
  e10: price,
  diesel: price,
};

const stationSchema = z
  .object({ ...stationFields, dist: z.number().nonnegative() })
  .transform(({ dist, e5, e10, diesel, ...station }): Station => ({
    ...station,
    distanceMeters: Math.round(dist * METERS_PER_KM),
    pricesTenthCents: { e5, e10, diesel },
  }));

const stationListSchema = z.object({
  stations: z.array(z.unknown()),
  fetchedAt: z.iso.datetime().transform((iso) => new Date(iso)),
});

/**
 * Throws a ZodError if the answer as a whole is malformed. A single malformed station is
 * skipped instead, so one bad entry does not hide the other stations.
 */
export function parseStationList(body: unknown): StationList {
  const { stations, fetchedAt } = stationListSchema.parse(body);
  const parsed = stations.map((station) => stationSchema.safeParse(station));
  return {
    stations: parsed.flatMap((result) => (result.success ? [result.data] : [])),
    fetchedAt,
  };
}

// "HH:MM" or "HH:MM:SS", hours 00-23, minutes and seconds 00-59; "24:00" is the end of the day.
const TIME_PATTERN = /^(?:(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?|24:00(?::00)?)$/;
const openingTimeSchema = z.object({
  text: z.string().trim(),
  start: z.string().regex(TIME_PATTERN),
  end: z.string().regex(TIME_PATTERN),
});

const stationDetailSchema = z.object({
  station: z
    .object({
      ...stationFields,
      // Missing or null: only the route button is hidden, not the whole detail. A present but
      // invalid value (out of range, not a number) still fails.
      lat: z.number().min(-90).max(90).nullish(),
      lng: z.number().min(-180).max(180).nullish(),
      // Missing or null: no times known, not around the clock.
      openingTimes: z
        .array(z.unknown())
        .nullish()
        .transform((times) => times ?? []),
      // Special times as strings; anything else is skipped, an unreadable string later on.
      overrides: z
        .array(z.unknown())
        .nullish()
        .transform((entries) =>
          (entries ?? []).filter((entry): entry is string => typeof entry === "string"),
        ),
      wholeDay: z
        .boolean()
        .nullish()
        .transform((whole) => whole ?? false),
    })
    .transform(({ e5, e10, diesel, openingTimes, lat, lng, ...station }) => ({
      ...station,
      coordinates: lat == null || lng == null ? null : { lat, lng },
      pricesTenthCents: { e5, e10, diesel },
      // Like a station of the list: a malformed period is skipped, the rest stays visible.
      openingTimes: openingTimes.flatMap((time): OpeningTime[] => {
        const parsed = openingTimeSchema.safeParse(time);
        return parsed.success ? [parsed.data] : [];
      }),
    })),
  fetchedAt: z.iso.datetime().transform((iso) => new Date(iso)),
});

/** Throws a ZodError if the answer is malformed. Reads the `detail` answer of the prices function. */
export function parseStationDetail(body: unknown): StationDetail {
  const { station, fetchedAt } = stationDetailSchema.parse(body);
  return { ...station, fetchedAt };
}

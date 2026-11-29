// Parser for the GeoNames postal code file (ADR 0018). Used by scripts/build-places.mjs, which
// loads this file via Node's type stripping: keep it free of imports and of TS-only syntax
// beyond type annotations.

/** One row of places-de.json: [postalCode, place name, Bundesland, lat, lng]. */
export type PlaceRow = readonly [string, string, string, number, number];

export const COORDINATE_DECIMALS = 3; // about 100 m, enough for a search radius of 2 km or more
const COLUMN = { postalCode: 1, place: 2, state: 3, lat: 9, lng: 10 };
const MIN_COLUMNS = COLUMN.lng + 1;

function parseCoordinate(raw: string): number | null {
  if (raw.trim() === "") return null; // Number("") would be 0
  const value = Number(raw);
  return Number.isFinite(value) ? Number(value.toFixed(COORDINATE_DECIMALS)) : null;
}

/** Parses GeoNames text into unique rows. Short lines and rows without coordinates are skipped. */
export function parsePlaces(text: string): PlaceRow[] {
  const rows = new Map<string, PlaceRow>();
  for (const line of text.split(/\r?\n/)) {
    const cols = line.split("\t");
    if (cols.length < MIN_COLUMNS) continue;
    const lat = parseCoordinate(cols[COLUMN.lat]);
    const lng = parseCoordinate(cols[COLUMN.lng]);
    if (lat === null || lng === null) continue;
    const key = `${cols[COLUMN.postalCode]}\t${cols[COLUMN.place]}`;
    if (!rows.has(key)) {
      rows.set(key, [cols[COLUMN.postalCode], cols[COLUMN.place], cols[COLUMN.state], lat, lng]);
    }
  }
  return [...rows.values()];
}

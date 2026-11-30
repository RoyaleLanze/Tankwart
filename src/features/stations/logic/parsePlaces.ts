// Parser for the GeoNames postal code file (ADR 0018). Used by scripts/build-places.mjs, which
// loads this file via Node's type stripping: keep it free of imports and of TS-only syntax
// beyond type annotations.

/**
 * One row of places-de.json: [postalCode, place name, Bundesland, Kreis, lat, lng]. The Kreis is
 * only filled where the place name is not unique within its Bundesland (e.g. "Hausen"), else "".
 */
export type PlaceRow = readonly [string, string, string, string, number, number];

export const COORDINATE_DECIMALS = 3; // about 100 m, enough for a search radius of 2 km or more
const COLUMN = { postalCode: 1, place: 2, state: 3, stateCode: 4, kreis: 7, lat: 9, lng: 10 };
const MIN_COLUMNS = COLUMN.lng + 1;

// GeoNames names some Bundesländer in English; the code in column 4 is stable.
const STATE_NAMES: Record<string, string> = {
  BW: "Baden-Württemberg",
  BY: "Bayern",
  BE: "Berlin",
  BB: "Brandenburg",
  HB: "Bremen",
  HH: "Hamburg",
  HE: "Hessen",
  MV: "Mecklenburg-Vorpommern",
  NI: "Niedersachsen",
  NW: "Nordrhein-Westfalen",
  RP: "Rheinland-Pfalz",
  SL: "Saarland",
  SN: "Sachsen",
  ST: "Sachsen-Anhalt",
  SH: "Schleswig-Holstein",
  TH: "Thüringen",
};

function parseCoordinate(raw: string): number | null {
  if (raw.trim() === "") return null; // Number("") would be 0
  const value = Number(raw);
  return Number.isFinite(value) ? Number(value.toFixed(COORDINATE_DECIMALS)) : null;
}

/** Blanks the Kreis of every row whose (place, Bundesland) lies in only one Kreis. */
function keepKreisWhereAmbiguous(rows: PlaceRow[]): PlaceRow[] {
  const kreise = new Map<string, Set<string>>();
  for (const [, place, state, kreis] of rows) {
    const key = `${place}\t${state}`;
    kreise.set(key, (kreise.get(key) ?? new Set<string>()).add(kreis));
  }
  return rows.map(([code, place, state, kreis, lat, lng]): PlaceRow => {
    const ambiguous = (kreise.get(`${place}\t${state}`)?.size ?? 0) > 1;
    return [code, place, state, ambiguous ? kreis : "", lat, lng];
  });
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
    if (rows.has(key)) continue;
    const state = STATE_NAMES[cols[COLUMN.stateCode]] ?? cols[COLUMN.state];
    const { postalCode, place, kreis } = COLUMN;
    rows.set(key, [cols[postalCode], cols[place], state, cols[kreis], lat, lng]);
  }
  return keepKreisWhereAmbiguous([...rows.values()]);
}

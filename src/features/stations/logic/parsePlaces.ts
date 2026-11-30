// Parser for the GeoNames postal code file (ADR 0018). Used by scripts/build-places.mjs, which
// loads this file via Node's type stripping: keep it free of imports and of TS-only syntax
// beyond type annotations.

/**
 * One row of places-de.json: [postalCode, place name, Bundesland, Kreis, lat, lng]. The Kreis is
 * only filled where the place name is not unique within its Bundesland (e.g. "Hausen"), else "".
 */
export type PlaceRow = readonly [string, string, string, string, number, number];

export const COORDINATE_DECIMALS = 3; // about 100 m, enough for a search radius of 2 km or more
const COLUMN = {
  postalCode: 1,
  place: 2,
  state: 3,
  stateCode: 4,
  kreis: 7,
  lat: 9,
  lng: 10,
  accuracy: 11,
};
const MAX_LATITUDE = 90;
const MAX_LONGITUDE = 180;
const DECIMAL_NUMBER = /^-?\d+(\.\d+)?$/;

// Company and authority postcodes ("Koeln messe GmbH", "Amtsgericht Köln") are in the file as
// places. Rows without an accuracy value whose name has one of these words are dropped. A name
// word matches if it equals a word, or ends with it (compound: "Amtsgericht") unless the word is
// a short abbreviation, which would also match inside "Montag".
const COMPANY_WORDS = (
  "gmbh ag kg mbh ohg eg ev gesellschaft genossenschaft gericht agentur versicherung versicherungen " +
  "kasse bank zeitung verlag schule universität kaserne amt behörde ministerium postfach dienst " +
  "verwaltung regierung verband klinik klinikum feuerwehr polizei bistum erzbistum vikariat service " +
  "center annahmestelle handelskammer brauerei betriebe post werk präsidium staatsanwaltschaft magistrat " +
  "bürgermeister stadthaus energie verein ordinariat rundfunk direktion ikk aok bkk"
).split(" ");
const MIN_COMPOUND_WORD_LENGTH = 3;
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

function parseCoordinate(raw: string, limit: number): number | null {
  const text = raw.trim();
  if (!DECIMAL_NUMBER.test(text)) return null; // rejects "", "0x10", "1e3" (Number("") would be 0)
  const value = Number(text);
  return Math.abs(value) <= limit ? Number(value.toFixed(COORDINATE_DECIMALS)) : null;
}

/** True for a name like "Agentur für Arbeit Bonn" or "Koeln messe GmbH". */
export function isCompanyName(name: string): boolean {
  return name
    .toLowerCase()
    .replace(/\./g, "") // "e.V." -> "ev"
    .split(/[^\p{L}]+/u)
    .some((word) =>
      COMPANY_WORDS.some(
        (known) =>
          word === known || (known.length >= MIN_COMPOUND_WORD_LENGTH && word.endsWith(known)),
      ),
    );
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

/** Parses GeoNames text into unique rows. Short lines, rows without valid coordinates and company rows are skipped. */
export function parsePlaces(text: string): PlaceRow[] {
  const rows = new Map<string, PlaceRow>();
  for (const line of text.split(/\r?\n/)) {
    const cols = line.split("\t");
    if (cols.length < MIN_COLUMNS) continue;
    const lat = parseCoordinate(cols[COLUMN.lat], MAX_LATITUDE);
    const lng = parseCoordinate(cols[COLUMN.lng], MAX_LONGITUDE);
    if (lat === null || lng === null) continue;
    const postalCode = cols[COLUMN.postalCode].trim();
    const place = cols[COLUMN.place].trim();
    const hasAccuracy = (cols[COLUMN.accuracy] ?? "").trim() !== "";
    if (!hasAccuracy && isCompanyName(place)) continue;
    const key = `${postalCode}\t${place}`;
    if (rows.has(key)) continue;
    const state = STATE_NAMES[cols[COLUMN.stateCode]] ?? cols[COLUMN.state];
    rows.set(key, [postalCode, place, state, cols[COLUMN.kreis], lat, lng]);
  }
  return keepKreisWhereAmbiguous([...rows.values()]);
}

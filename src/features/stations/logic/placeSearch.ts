// Place search over the bundled GeoNames list (ADR 0018). Pure: the list is a parameter.

import { COORDINATE_DECIMALS, type PlaceRow } from "./parsePlaces";

export type { PlaceRow };

export type PlaceResult = {
  label: string;
  lat: number;
  lng: number;
};

export const MAX_PLACE_RESULTS = 5;
export const POSTAL_CODE_LENGTH = 5;
const POSTAL_CODE_PATTERN = new RegExp(`^\\d{${POSTAL_CODE_LENGTH}}$`);

/** Lower case, "ä" -> "ae", "ß" -> "ss", other accents dropped, punctuation becomes one space. */
export function normalizePlaceText(text: string): string {
  return text
    .normalize("NFC")
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function roundCoordinate(value: number): number {
  return Number(value.toFixed(COORDINATE_DECIMALS));
}

type MatchRank = 0 | 1 | 2;

/** 0 = whole name, 1 = name starts with the query, 2 = a later word starts with it, null = no match. */
function rankName(name: string, query: string): MatchRank | null {
  if (name === query) return 0;
  if (name.startsWith(query)) return 1;
  return ` ${name}`.includes(` ${query}`) ? 2 : null;
}

type Candidate = { rank: MatchRank; name: string; state: string; lats: number[]; lngs: number[] };

const mean = (values: number[]) =>
  roundCoordinate(values.reduce((a, b) => a + b, 0) / values.length);

/** Merges rows of the same place and state (several postcodes) into one candidate. */
function groupByPlace(rows: readonly PlaceRow[], query: string): Candidate[] {
  const groups = new Map<string, Candidate>();
  for (const [, name, state, lat, lng] of rows) {
    const rank = rankName(normalizePlaceText(name), query);
    if (rank === null) continue;
    const key = `${name}\t${state}`;
    const group = groups.get(key) ?? { rank, name, state, lats: [], lngs: [] };
    group.lats.push(lat);
    group.lngs.push(lng);
    groups.set(key, group);
  }
  return [...groups.values()];
}

function byRankThenName(a: Candidate, b: Candidate): number {
  return (
    a.rank - b.rank || a.name.localeCompare(b.name, "de") || a.state.localeCompare(b.state, "de")
  );
}

function searchByName(rows: readonly PlaceRow[], query: string): PlaceResult[] {
  const candidates = groupByPlace(rows, query).sort(byRankThenName);
  // Counted over all matches, so a label does not change depending on where the cut falls.
  const nameCounts = new Map<string, number>();
  candidates.forEach(({ name }) => nameCounts.set(name, (nameCounts.get(name) ?? 0) + 1));
  return candidates.slice(0, MAX_PLACE_RESULTS).map(({ name, state, lats, lngs }) => ({
    // The Bundesland is only shown where the name alone would be ambiguous.
    label: (nameCounts.get(name) ?? 0) > 1 ? `${name}, ${state}` : name,
    lat: mean(lats),
    lng: mean(lngs),
  }));
}

function searchByPostalCode(rows: readonly PlaceRow[], postalCode: string): PlaceResult[] {
  return rows
    .filter(([code]) => code === postalCode)
    .slice(0, MAX_PLACE_RESULTS)
    .map(([code, name, , lat, lng]) => ({ label: `${code} ${name}`, lat, lng }));
}

/**
 * Finds places for the input "place or postcode". Five digits match a postcode exactly, anything
 * else is matched against place names (exact first, then word prefixes). Empty if nothing matches.
 */
export function searchPlaces(rows: readonly PlaceRow[], input: string): PlaceResult[] {
  const query = normalizePlaceText(input);
  if (query === "") return [];
  return POSTAL_CODE_PATTERN.test(query)
    ? searchByPostalCode(rows, query)
    : searchByName(rows, query);
}

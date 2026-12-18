// Place search over the bundled GeoNames list (ADR 0018). Pure: the prepared list is a parameter.

import { compareGerman } from "@/lib/compare";

import { clusterByDistance } from "./placeClusters";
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
const UMLAUT_EXPANSIONS: Record<string, string> = { ä: "ae", ö: "oe", ü: "ue" };
const COMBINING_MARKS = /[\u0300-\u036f]/g; // accents left over after Unicode decomposition
const SAINT_ABBREVIATION = /(^| )st(?= [a-z])/g; // "st" as a word before a word, not before a postcode
const PARENTHETICAL = /\([^)]*\)?/g; // "(Saale)", or an unclosed "(Saale" up to the end

/**
 * Lower case, umlauts replaced via `umlauts`, "ß" -> "ss", accents dropped, punctuation -> one space,
 * and "St." -> "sankt" ("St" without a following word stays a prefix: Stuttgart, Stade).
 */
function fold(text: string, umlauts: Record<string, string>): string {
  return text
    .normalize("NFC")
    .toLowerCase()
    .replace(/[äöü]/g, (char) => umlauts[char] ?? char)
    .replace(/ß/g, "ss")
    .normalize("NFD")
    .replace(COMBINING_MARKS, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(SAINT_ABBREVIATION, "$1sankt");
}

/** The canonical form: "ä" -> "ae". Typed queries are folded this way. */
export const normalizePlaceText = (text: string): string => fold(text, UMLAUT_EXPANSIONS);

/** The second form of a place name: "ä" -> "a", so "munchen" finds "München" (#161). */
const normalizeWithoutUmlauts = (text: string): string => fold(text, {});

function roundCoordinate(value: number): number {
  return Number(value.toFixed(COORDINATE_DECIMALS));
}

type MatchRank = 0 | 1 | 2;
const WORST_PREFIX_RANK: MatchRank = 1; // rank 2 is a later word, which says little about the typed start

/** 0 = whole name, 1 = name starts with the query, 2 = a later word starts with it, null = no match. */
function rankName(name: string, query: string): MatchRank | null {
  if (name === query) return 0;
  if (name.startsWith(query)) return 1;
  return ` ${name}`.includes(` ${query}`) ? 2 : null;
}

/** A row with its name folded once in both umlaut spellings, so a search does not fold 23.000 names. */
export type PreparedPlace = { row: PlaceRow; names: string[] };

export function preparePlaces(rows: readonly PlaceRow[]): PreparedPlace[] {
  return rows.map((row) => ({
    row,
    names: [...new Set([normalizePlaceText(row[1]), normalizeWithoutUmlauts(row[1])])],
  }));
}

/** Best rank of a place name against the query, in both spellings of its umlauts. */
function rankPlace(names: string[], query: string): MatchRank | null {
  const ranks = names.map((name) => rankName(name, query)).filter((rank) => rank !== null);
  return ranks.length === 0 ? null : (Math.min(...ranks) as MatchRank);
}

type Ranked = { rank: MatchRank; name: string; state: string; kreis: string };

type Candidate = Ranked & {
  postalCode: string;
  /** True if another candidate has the same name, Bundesland and Kreis (distant postcodes, #191). */
  split: boolean;
  lat: number;
  lng: number;
};

type PlacePoint = { code: string; lat: number; lng: number };

const mean = (values: number[]) =>
  roundCoordinate(values.reduce((a, b) => a + b, 0) / values.length);

/**
 * Merges rows of the same place, Bundesland and Kreis (several postcodes) into one candidate.
 * Postcodes far apart are different places of the same name and stay separate candidates.
 */
function groupByPlace(places: readonly PreparedPlace[], query: string): Candidate[] {
  const groups = new Map<string, { head: Ranked; points: PlacePoint[] }>();
  for (const {
    row: [code, name, state, kreis, lat, lng],
    names,
  } of places) {
    const rank = rankPlace(names, query);
    if (rank === null) continue;
    const key = `${name}\t${state}\t${kreis}`;
    const group = groups.get(key) ?? { head: { rank, name, state, kreis }, points: [] };
    group.points.push({ code, lat, lng });
    groups.set(key, group);
  }
  return [...groups.values()].flatMap(({ head, points }) => {
    const clusters = clusterByDistance(points);
    return clusters.map((cluster) => ({
      ...head,
      postalCode: cluster.map(({ code }) => code).sort()[0],
      split: clusters.length > 1,
      lat: mean(cluster.map((p) => p.lat)),
      lng: mean(cluster.map((p) => p.lng)),
    }));
  });
}

function byRankThenName(a: Ranked, b: Ranked): number {
  return (
    a.rank - b.rank ||
    compareGerman(a.name, b.name) ||
    compareGerman(a.state, b.state) ||
    compareGerman(a.kreis, b.kreis)
  );
}

const bySmallestPostalCode = (a: Candidate, b: Candidate) =>
  compareGerman(a.postalCode, b.postalCode);

/**
 * The name alone if it is unique, else with the Bundesland, and with the Kreis where the
 * Bundesland does not tell two places apart (#161).
 */
function labelFor(place: Candidate, sameName: Candidate[]): string {
  if (place.split) return `${place.postalCode} ${place.name}`; // same format as a postcode hit
  if (sameName.length === 1) return place.name;
  const sameState = sameName.filter(({ state }) => state === place.state).length;
  return sameState > 1 && place.kreis !== ""
    ? `${place.name} (${place.kreis})`
    : `${place.name}, ${place.state}`;
}

/** The results plus the rank of the best match, which tells whether a retry is worthwhile. */
type Outcome = { results: PlaceResult[]; bestRank: MatchRank | null };

function searchByName(places: readonly PreparedPlace[], query: string): Outcome {
  const candidates = groupByPlace(places, query).sort(
    (a, b) => byRankThenName(a, b) || bySmallestPostalCode(a, b),
  );
  // Counted over all matches, so a label does not change depending on where the cut falls.
  const byName = new Map<string, Candidate[]>();
  candidates.forEach((c) => byName.set(c.name, [...(byName.get(c.name) ?? []), c]));
  const results = candidates.slice(0, MAX_PLACE_RESULTS).map((place) => ({
    label: labelFor(place, byName.get(place.name) ?? []),
    lat: place.lat,
    lng: place.lng,
  }));
  return { results, bestRank: candidates[0]?.rank ?? null };
}

/** Rows with this postcode; `name` narrows them to places matching the rest of the input. */
function searchByPostalCode(
  places: readonly PreparedPlace[],
  postalCode: string,
  name: string,
): Outcome {
  const matches = places.flatMap(({ row: [code, place, state, kreis, lat, lng], names }) => {
    const rank = name === "" ? 0 : rankPlace(names, name);
    return code === postalCode && rank !== null
      ? [{ rank, name: place, state, kreis, result: { label: `${code} ${place}`, lat, lng } }]
      : [];
  });
  matches.sort(byRankThenName);
  const results = matches.slice(0, MAX_PLACE_RESULTS).map(({ result }) => result);
  return { results, bestRank: matches[0]?.rank ?? null };
}

/** Splits the input into its postcode (if any) and the folded place name. */
function splitInput(input: string): { postalCode: string | undefined; name: string } {
  const words = normalizePlaceText(input).split(" ").filter(Boolean);
  const postalCode = words.find((word) => POSTAL_CODE_PATTERN.test(word));
  return { postalCode, name: words.filter((word) => word !== postalCode).join(" ") };
}

function searchWords(places: readonly PreparedPlace[], input: string): Outcome {
  const { postalCode, name } = splitInput(input);
  if (postalCode !== undefined) return searchByPostalCode(places, postalCode, name);
  return name === "" ? { results: [], bestRank: null } : searchByName(places, name);
}

/**
 * Finds places for the input "place or postcode". A five-digit part is a postcode, alone or next
 * to a place name ("44137 Dortmund"); anything else is matched against place names (exact
 * first, then word prefixes). Empty if nothing matches. If the whole input finds no name that
 * starts with it (in either umlaut spelling), a parenthetical is dropped and the search repeats: "Halle (Saale)" -> "Halle"
 * (#191). A name that contains one, like "Frankfurt (Oder)", is found by the first search.
 * Checking only for "empty" is not enough: GeoNames has "Finanzaemter in Halle ( Saale)".
 */
export function searchPlaces(places: readonly PreparedPlace[], input: string): PlaceResult[] {
  const first = searchWords(places, input);
  const withoutParenthetical = input.replace(PARENTHETICAL, " ");
  const isGoodMatch = first.bestRank !== null && first.bestRank <= WORST_PREFIX_RANK;
  if (withoutParenthetical === input || isGoodMatch) return first.results;
  return searchWords(places, withoutParenthetical).results;
}

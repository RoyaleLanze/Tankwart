// Builds src/features/stations/data/places-de.json from the GeoNames postal code file (ADR 0018).
// Usage: node scripts/build-places.mjs <path/to/DE.txt>
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const SOURCE = "GeoNames postal codes DE (CC BY 4.0), https://download.geonames.org/export/zip/";
const OUTPUT = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../src/features/stations/data/places-de.json",
);
const COORDINATE_DECIMALS = 3; // about 100 m, enough for a search radius of 2 km or more
const COLUMN = { postalCode: 1, place: 2, state: 3, lat: 9, lng: 10 };
const MIN_COLUMNS = COLUMN.lng + 1;

const round = (value) => Number(Number(value).toFixed(COORDINATE_DECIMALS));

/** Parses GeoNames text into unique [postalCode, place, state, lat, lng] rows. */
export function parsePlaces(text) {
  const rows = new Map();
  for (const line of text.split(/\r?\n/)) {
    const cols = line.split("\t");
    if (cols.length < MIN_COLUMNS) continue;
    const lat = round(cols[COLUMN.lat]);
    const lng = round(cols[COLUMN.lng]);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
    const key = `${cols[COLUMN.postalCode]}\t${cols[COLUMN.place]}`;
    if (!rows.has(key)) {
      rows.set(key, [cols[COLUMN.postalCode], cols[COLUMN.place], cols[COLUMN.state], lat, lng]);
    }
  }
  return [...rows.values()];
}

function main() {
  const input = process.argv[2];
  if (!input) {
    console.error("Usage: node scripts/build-places.mjs <path/to/DE.txt>");
    process.exit(1);
  }
  const places = parsePlaces(readFileSync(input, "utf8"));
  const generatedAt = new Date().toISOString().slice(0, 10);
  mkdirSync(dirname(OUTPUT), { recursive: true });
  writeFileSync(OUTPUT, JSON.stringify({ source: SOURCE, generatedAt, places }) + "\n");
  console.log(`Wrote ${places.length} places to ${OUTPUT}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();

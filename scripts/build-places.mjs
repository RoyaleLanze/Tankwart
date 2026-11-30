// Builds src/features/stations/data/places-de.json from the GeoNames postal code file (ADR 0018).
// Usage: node scripts/build-places.mjs <path/to/DE.txt>   (or: npm run gen:places -- <path>)
// Needs Node >= 22.18: the parser is imported as .ts via type stripping.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parsePlaces } from "../src/features/stations/logic/parsePlaces.ts";

const SOURCE = "GeoNames postal codes DE (CC BY 4.0), https://download.geonames.org/export/zip/";
const OUTPUT = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../src/features/stations/data/places-de.json",
);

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

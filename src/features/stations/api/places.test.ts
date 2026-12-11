import { isCompanyName } from "../logic/parsePlaces";
import { MAX_PLACE_RESULTS } from "../logic/placeSearch";
import { findPlaces } from "./places";

type PlaceFile = { places: readonly (readonly [string, string, string, string, number, number])[] };
const { places } = require("../data/places-de.json") as PlaceFile;

// Rough bounding box of Germany, including its islands.
const GERMANY = { minLat: 47, maxLat: 56, minLng: 5, maxLng: 16 };
const MIN_PLACE_COUNT = 15000;

describe("places-de.json format", () => {
  it("has plenty of rows", () => {
    expect(places.length).toBeGreaterThan(MIN_PLACE_COUNT);
  });

  it("has well-formed rows", () => {
    const bad = places.filter(
      (row) =>
        row.length !== 6 ||
        !/^\d{5}$/.test(row[0]) ||
        row[1].trim() === "" ||
        !(row[4] >= GERMANY.minLat && row[4] <= GERMANY.maxLat) ||
        !(row[5] >= GERMANY.minLng && row[5] <= GERMANY.maxLng),
    );
    expect(bad.slice(0, 3)).toEqual([]);
  });
});

// These tests run against the real generated list, so they also guard its format.
describe("findPlaces (bundled list)", () => {
  it("finds a postcode", () => {
    const [dortmund, ...rest] = findPlaces("44137");
    expect(rest).toEqual([]);
    expect(dortmund.label).toBe("44137 Dortmund");
    expect(dortmund.lat).toBeCloseTo(51.5, 0); // the coordinates change with GeoNames updates
    expect(dortmund.lng).toBeCloseTo(7.5, 0);
  });

  it("does not show a company or authority among the first results of big cities", () => {
    for (const city of ["Köln", "Frankfurt"]) {
      const labels = findPlaces(city).map(({ label }) => label);
      expect(labels.filter(isCompanyName)).toEqual([]);
    }
  });

  it("keeps real villages that have no accuracy value in GeoNames", () => {
    expect(findPlaces("Brunnhartshausen")).toHaveLength(1);
    expect(findPlaces("Stuttgart Degerloch")).toHaveLength(1);
  });

  it("does not mix a postcode with another city", () => {
    expect(findPlaces("44137 München")).toEqual([]);
    expect(findPlaces("80331 munchen").map(({ label }) => label)).toEqual(["80331 München"]);
  });

  it("finds a place by name, with or without umlaut spelling", () => {
    expect(findPlaces("München")).toEqual(findPlaces("muenchen"));
    expect(findPlaces("munchen")).toEqual(findPlaces("muenchen"));
    expect(findPlaces("muenchen")[0].label).toBe("München");
  });

  it.each(["Dortmund 44135", "44135 Dortmund"])("finds the combined input %j", (input) => {
    expect(findPlaces(input).map(({ label }) => label)).toEqual(["44135 Dortmund"]);
  });

  it("tells same-named places apart and caps the list", () => {
    const labels = findPlaces("Hausen").map(({ label }) => label);
    expect(labels).toHaveLength(MAX_PLACE_RESULTS);
    expect(new Set(labels).size).toBe(MAX_PLACE_RESULTS);
    // Top 5 depend on the GeoNames snapshot, so only check the shape: every label starts with Hausen,
    // labels are distinct, and at least one carries a district suffix (several Hausen exist in Bavaria).
    expect(labels.every((label) => label.startsWith("Hausen"))).toBe(true);
    expect(labels.some((label) => /^Hausen \(Landkreis .+\)$/.test(label))).toBe(true);
  });

  it("narrows a postcode with many places down by adding the place name", () => {
    expect(findPlaces("54636")).toHaveLength(MAX_PLACE_RESULTS);
    expect(findPlaces("54636 Sülm").map(({ label }) => label)).toEqual(["54636 Sülm"]);
  });

  it("finds Halle (Saale) although GeoNames calls it Halle", () => {
    const labels = findPlaces("Halle (Saale)").map(({ label }) => label);
    expect(labels).toContain("Halle, Sachsen-Anhalt");
    expect(findPlaces("06108 Halle (Saale)").map(({ label }) => label)).toEqual(["06108 Halle"]);
  });

  it.each([
    ["Muhlberg (Elbe)", "Mühlberg (Elbe)"],
    ["Schonberg (Holstein)", "Schönberg (Holstein)"],
    ["Grunheide (Mark) Hangelsberg", "Grünheide (Mark) Hangelsberg"],
  ])("finds %j without umlauts and with a parenthetical in the name", (input, name) => {
    expect(findPlaces(input).map(({ label }) => label)).toContain(name);
  });

  it("finds Sankt Georgen im Schwarzwald via St. and St", () => {
    for (const input of ["St. Georgen", "St Georgen"]) {
      const labels = findPlaces(input).map(({ label }) => label);
      expect(labels.some((label) => label.includes("Georgen im Schwarzwald"))).toBe(true);
    }
  });

  it("returns nothing for an unknown place", () => {
    expect(findPlaces("Atlantis")).toEqual([]);
  });

  it("returns nothing for empty input", () => {
    expect(findPlaces("  ")).toEqual([]);
  });
});

// The module caches the prepared list in a module variable, so each test loads a fresh copy of it.
describe("findPlaces (lazy loading)", () => {
  const ROW = ["44135", "Dortmund", "Nordrhein-Westfalen", "", 51.514, 7.465];

  function loadFreshWith(factory: () => unknown): typeof findPlaces {
    let fresh: typeof findPlaces | undefined;
    jest.isolateModules(() => {
      jest.doMock("../data/places-de.json", factory);
      fresh = jest.requireActual<typeof import("./places")>("./places").findPlaces;
    });
    if (fresh === undefined) throw new Error("module was not loaded");
    return fresh;
  }

  // find() requires the list after isolateModules has returned, so the mock result is cached in the
  // shared registry: reset it so no test sees the list of another.
  afterEach(() => {
    jest.resetModules();
    jest.dontMock("../data/places-de.json");
  });

  it("loads the list only on the first search, not on import", () => {
    const factory = jest.fn(() => ({ places: [ROW] }));
    const find = loadFreshWith(factory);
    expect(factory).not.toHaveBeenCalled();

    expect(find("Dortmund")).toHaveLength(1);
    expect(find("44135")).toHaveLength(1);
    expect(find("Atlantis")).toEqual([]);
    expect(factory).toHaveBeenCalledTimes(1);
  });

  it("caches nothing if loading throws and tries again on the next search", () => {
    const factory = jest
      .fn()
      .mockImplementationOnce(() => {
        throw new Error("cannot load");
      })
      .mockImplementation(() => ({ places: [ROW] }));
    const find = loadFreshWith(factory);

    expect(() => find("Dortmund")).toThrow("cannot load");
    expect(find("Dortmund").map(({ label }) => label)).toEqual(["Dortmund"]);
    expect(factory).toHaveBeenCalledTimes(2);
  });
});

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parsePlaces } from "./parsePlaces";

const FIXTURE = readFileSync(join(__dirname, "../../../../scripts/fixtures/DE.sample.txt"), "utf8");

// Builds a GeoNames line with the 12 tab-separated columns; admin columns may be empty.
const line = (plz: string, place: string, lat: string, lng: string, accuracy = "4") =>
  ["DE", plz, place, "Bayern", "BY", "", "", "", "", lat, lng, accuracy].join("\t");

describe("parsePlaces (fixture)", () => {
  const rows = parsePlaces(FIXTURE);

  it("removes the duplicate (postcode, place) pair", () => {
    expect(rows.filter(([plz, name]) => plz === "44137" && name === "Dortmund")).toHaveLength(1);
    expect(rows).toHaveLength(16);
  });

  it("keeps the postcode as a string with its leading zero", () => {
    expect(rows.find(([, name]) => name === "Neustadt in Sachsen")?.[0]).toBe("01844");
  });

  it("reads place, Bundesland and rounded coordinates", () => {
    expect(rows[0]).toEqual(["44135", "Dortmund", "Nordrhein-Westfalen", "", 51.514, 7.465]);
  });

  it("keeps the same place name in different states apart", () => {
    const states = rows.filter(([, name]) => name === "Neustadt").map(([, , state]) => state);
    expect(states).toEqual(["Schleswig-Holstein", "Bayern", "Hessen"]);
  });

  it("keeps column indices when admin fields are empty", () => {
    expect(rows.find(([, name]) => name === "Zweibrücken")).toEqual([
      "66482",
      "Zweibrücken",
      "Rheinland-Pfalz",
      "",
      49.247,
      7.369,
    ]);
  });
});

describe("parsePlaces (Kreis)", () => {
  const rows = parsePlaces(FIXTURE);
  const hausen = rows.filter(([, name]) => name === "Hausen");

  it("keeps the Kreis where a name occurs in several Kreise of one Bundesland", () => {
    const bavaria = hausen.filter(([, , state]) => state === "Bayern");
    expect(bavaria.map(([code, , , kreis]) => [code, kreis])).toEqual([
      ["63840", "Landkreis Miltenberg"],
      ["63841", "Landkreis Miltenberg"],
      ["93345", "Landkreis Kelheim"],
    ]);
  });

  it("leaves the Kreis empty where the name is unique in its Bundesland", () => {
    const others = hausen.filter(([, , state]) => state !== "Bayern");
    expect(others.map(([, , , kreis]) => kreis)).toEqual(["", ""]);
  });

  it("uses the German Bundesland name from the state code", () => {
    expect(hausen.map(([, , state]) => state)).toContain("Thüringen");
  });

  it("falls back to the file's name for an unknown state code", () => {
    const text = ["DE", "10000", "Beta", "Atlantis", "XX", "", "", "", "", "1", "2", "4"].join(
      "\t",
    );
    expect(parsePlaces(text)[0][2]).toBe("Atlantis");
  });
});

describe("parsePlaces (edge cases)", () => {
  it("skips empty and short lines", () => {
    const text = ["", "DE\t12345\tAlpha", line("10000", "Beta", "1.5", "2.5"), ""].join("\n");
    expect(parsePlaces(text)).toEqual([["10000", "Beta", "Bayern", "", 1.5, 2.5]]);
  });

  it("treats CRLF like LF", () => {
    const lines = [line("10000", "Beta", "1.5", "2.5"), line("10001", "Gamma", "3", "4")];
    expect(parsePlaces(lines.join("\r\n"))).toEqual(parsePlaces(lines.join("\n")));
  });

  it("rounds coordinates to 3 decimals", () => {
    expect(parsePlaces(line("10000", "Beta", "51.52049", "7.4716"))[0].slice(4)).toEqual([
      51.52, 7.472,
    ]);
  });

  it.each([
    ["empty lat", "", "2.5"],
    ["blank lng", "1.5", "  "],
    ["non-numeric lat", "abc", "2.5"],
  ])("skips rows with %s instead of placing them at 0,0", (_, lat, lng) => {
    expect(parsePlaces(line("10000", "Beta", lat, lng))).toEqual([]);
  });

  it.each([
    ["latitude above 90", "91", "2.5"],
    ["latitude below -90", "-90.5", "2.5"],
    ["longitude above 180", "1.5", "181"],
    ["hexadecimal", "0x10", "2.5"],
    ["exponent", "1e1", "2.5"],
    ["comma decimal", "1,5", "2.5"],
  ])("skips rows with out-of-range or non-decimal coordinates: %s", (_, lat, lng) => {
    expect(parsePlaces(line("10000", "Beta", lat, lng))).toEqual([]);
  });

  it("keeps coordinates on the limits", () => {
    expect(parsePlaces(line("10000", "Beta", "-90", "180"))).toHaveLength(1);
  });

  it("trims the place name and the postcode", () => {
    expect(parsePlaces(line(" 10000 ", "  Beta Dorf ", "1", "2"))[0].slice(0, 2)).toEqual([
      "10000",
      "Beta Dorf",
    ]);
  });

  it("keeps a real coordinate of 0", () => {
    expect(parsePlaces(line("10000", "Beta", "0", "0"))).toEqual([
      ["10000", "Beta", "Bayern", "", 0, 0],
    ]);
  });
});

describe("parsePlaces (company filter)", () => {
  it.each([
    "Koeln messe GmbH",
    "Amtsgericht Köln",
    "Agentur für Arbeit Bonn",
    "AachenMünchener Versicherungen",
    "Sparkasse KölnBonn",
    "Westfalen-Zeitung",
    "Diözesan-Caritasverband e.V.",
    "KÖLN MESSE GMBH",
  ])("drops %j without accuracy", (name) => {
    expect(parsePlaces(line("50667", name, "50.9", "6.9", ""))).toEqual([]);
  });

  it("keeps the same name when it has an accuracy value", () => {
    expect(parsePlaces(line("50667", "Amtsgericht Köln", "50.9", "6.9", "4"))).toHaveLength(1);
  });

  it.each(["Brunnhartshausen", "Löbnitz", "Stuttgart Degerloch", "Montag", "Tag", "Kammer"])(
    "keeps the real place %j without accuracy",
    (name) => {
      expect(parsePlaces(line("12345", name, "50.9", "6.9", ""))).toHaveLength(1);
    },
  );

  it("treats a line that ends before the accuracy column as without accuracy", () => {
    const short = line("50667", "Koeln messe GmbH", "50.9", "6.9").split("\t").slice(0, 11);
    expect(parsePlaces(short.join("\t"))).toEqual([]);
  });
});

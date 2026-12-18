import { MAX_DB_INTEGER } from "@/lib/units";
import { de } from "@/locales/de";
import { en } from "@/locales/en";

import type { ListedRefueling } from "../types";
import { buildRefuelingsCsv, CSV_FORMATS, csvFileName, type CsvFormat, type CsvTexts } from "./csv";

const BOM = "\uFEFF";
const texts: CsvTexts = {
  headers: {
    date: "Datum",
    odometer: "km",
    liters: "Liter",
    pricePerLiter: "Preis",
    total: "Summe",
    fullTank: "Voll",
    station: "Tankstelle",
    address: "Adresse",
  },
  yes: "ja",
  no: "nein",
};
const HEADER_DE = "Datum;km;Liter;Preis;Summe;Voll;Tankstelle;Adresse";

function refueling(overrides: Partial<ListedRefueling> = {}): ListedRefueling {
  return {
    id: "r1",
    vehicleId: "v1",
    createdAt: "2026-11-20T10:00:00.000Z",
    receiptPath: null,
    refueledOn: "2026-11-20",
    volumeMl: 41230,
    pricePerLiterTenthCents: 1749,
    totalCents: 7211,
    odometerKm: 55120,
    stationId: null,
    stationName: "Aral",
    stationAddress: "Hauptstraße 1, Stuttgart",
    isFullTank: true,
    previousMissed: false,
    note: null,
    ...overrides,
  };
}

/** The export texts of a locale file as the texts the hook passes in (`columns` are the headers). */
function localeTexts({
  columns,
  yes,
  no,
}: {
  columns: CsvTexts["headers"];
  yes: string;
  no: string;
}): CsvTexts {
  return { headers: columns, yes, no };
}

function lines(csv: string): string[] {
  return csv.replace(BOM, "").split("\r\n");
}

describe("buildRefuelingsCsv", () => {
  it("writes only the header for an empty list", () => {
    expect(buildRefuelingsCsv([], CSV_FORMATS.de, texts)).toBe(`${BOM}${HEADER_DE}\r\n`);
  });

  it("uses semicolon, decimal comma and a BOM in German", () => {
    const csv = buildRefuelingsCsv([refueling()], CSV_FORMATS.de, texts);
    expect(csv.startsWith(BOM)).toBe(true);
    expect(lines(csv)[1]).toBe(
      "2026-11-20;55120;41,230;1,749;72,11;ja;Aral;Hauptstraße 1, Stuttgart",
    );
  });

  it("uses comma, decimal point and no BOM in English", () => {
    const csv = buildRefuelingsCsv([refueling()], CSV_FORMATS.en, texts);
    expect(csv.startsWith(BOM)).toBe(false);
    expect(lines(csv)[1]).toBe(
      '2026-11-20,55120,41.230,1.749,72.11,ja,Aral,"Hauptstraße 1, Stuttgart"',
    );
  });

  it("keeps leading zeros of the fractions", () => {
    const csv = buildRefuelingsCsv(
      [refueling({ volumeMl: 5005, pricePerLiterTenthCents: 1709, totalCents: 905 })],
      CSV_FORMATS.de,
      texts,
    );
    expect(lines(csv)[1]).toContain(";5,005;1,709;9,05;");
  });

  it("writes a partial fill as no and a missing address as an empty cell", () => {
    const csv = buildRefuelingsCsv(
      [refueling({ isFullTank: false, stationAddress: null })],
      CSV_FORMATS.de,
      texts,
    );
    expect(lines(csv)[1]).toMatch(/;nein;Aral;$/);
  });

  it("puts quotes, separators and line breaks of the station name in quoted cells", () => {
    const csv = buildRefuelingsCsv(
      [refueling({ stationName: 'Shell "Süd"; Zentrum\nTor 2', stationAddress: null })],
      CSV_FORMATS.de,
      texts,
    );
    expect(csv).toContain(';"Shell ""Süd""; Zentrum\nTor 2";\r\n');
  });

  it("quotes a comma only where the comma is the separator", () => {
    const station = refueling({ stationName: "Aral, Nord", stationAddress: null });
    expect(buildRefuelingsCsv([station], CSV_FORMATS.de, texts)).toContain(";Aral, Nord;");
    expect(buildRefuelingsCsv([station], CSV_FORMATS.en, texts)).toContain(',"Aral, Nord",');
  });

  it("leaves out refuelings that are not stored yet", () => {
    const csv = buildRefuelingsCsv(
      [refueling({ syncState: "pending" }), refueling({ syncState: "failed" })],
      CSV_FORMATS.de,
      texts,
    );
    expect(lines(csv)).toEqual([HEADER_DE, ""]);
  });

  it("leaves out waiting and failed ones but keeps the stored ones in between", () => {
    const csv = buildRefuelingsCsv(
      [
        refueling({ odometerKm: 55000 }),
        refueling({ odometerKm: 55100, syncState: "pending" }),
        refueling({ odometerKm: 55200, syncState: "failed" }),
        refueling({ odometerKm: 55300 }),
      ],
      CSV_FORMATS.de,
      texts,
    );
    expect(lines(csv).map((line) => line.split(";")[1])).toEqual([
      "km",
      "55000",
      "55300",
      undefined,
    ]);
  });

  it("writes an empty station name and address as empty cells", () => {
    const csv = buildRefuelingsCsv(
      [refueling({ stationName: "", stationAddress: "" })],
      CSV_FORMATS.de,
      texts,
    );
    expect(lines(csv)[1]).toMatch(/;ja;;$/);
  });

  it("writes the header row from the real German texts", () => {
    const csv = buildRefuelingsCsv([], CSV_FORMATS.de, localeTexts(de.export));
    expect(lines(csv)[0]).toBe(
      "Datum;Kilometerstand (km);Liter (L);Preis pro Liter (EUR);Gesamtpreis (EUR);Volltank;Tankstelle;Adresse",
    );
  });

  it("writes the header row from the real English texts", () => {
    const csv = buildRefuelingsCsv([], CSV_FORMATS.en, localeTexts(en.export));
    expect(lines(csv)[0]).toBe(
      "Date,Odometer (km),Litres (L),Price per litre (EUR),Total price (EUR),Full tank,Station,Address",
    );
  });

  it("takes separator and decimal sign from the format", () => {
    const custom: CsvFormat = { separator: "|", decimal: "'", hasBom: false };
    expect(lines(buildRefuelingsCsv([refueling()], custom, texts))[1]).toBe(
      "2026-11-20|55120|41'230|1'749|72'11|ja|Aral|Hauptstraße 1, Stuttgart",
    );
  });
});

describe("buildRefuelingsCsv order", () => {
  const input = [
    refueling({ refueledOn: "2026-11-20", odometerKm: 55300 }),
    refueling({ refueledOn: "2026-11-20", odometerKm: 55100 }),
    refueling({ refueledOn: "2026-10-01", odometerKm: 54000 }),
  ];
  const odometers = (csv: string) =>
    lines(csv)
      .slice(1, -1)
      .map((line) => line.split(";")[1]);

  it("sorts oldest first and the same day by odometer", () => {
    expect(odometers(buildRefuelingsCsv(input, CSV_FORMATS.de, texts))).toEqual([
      "54000",
      "55100",
      "55300",
    ]);
  });

  it("does not depend on the order of the input", () => {
    const reversed = [...input].reverse();
    expect(buildRefuelingsCsv(reversed, CSV_FORMATS.de, texts)).toBe(
      buildRefuelingsCsv(input, CSV_FORMATS.de, texts),
    );
  });

  it("does not change the input", () => {
    const copy = input.map((entry) => entry.odometerKm);
    buildRefuelingsCsv(input, CSV_FORMATS.de, texts);
    expect(input.map((entry) => entry.odometerKm)).toEqual(copy);
  });
});

describe("buildRefuelingsCsv formulas", () => {
  const stationAndAddress = (csv: string) => lines(csv)[1].split(";").slice(-2).join(";");

  it.each([
    ["=", "'=Aral"],
    ["+", "'+Aral"],
    ["-", "'-Aral"],
    ["@", "'@Aral"],
    ["\t", "'\tAral"],
    ["\r", '"\'\rAral"'],
  ])("defuses a cell that starts with %j in station and address", (start, cell) => {
    const csv = buildRefuelingsCsv(
      [refueling({ stationName: `${start}Aral`, stationAddress: `${start}Aral` })],
      CSV_FORMATS.de,
      texts,
    );
    expect(csv.endsWith(`;${cell};${cell}\r\n`)).toBe(true);
  });

  it("leaves these characters alone in the middle of a text", () => {
    const csv = buildRefuelingsCsv(
      [refueling({ stationName: "Aral-Nord", stationAddress: "A=B @ C+D" })],
      CSV_FORMATS.de,
      texts,
    );
    expect(stationAndAddress(csv)).toBe("Aral-Nord;A=B @ C+D");
  });
});

describe("buildRefuelingsCsv quoting", () => {
  const stationCell = (name: string, format = CSV_FORMATS.de) =>
    buildRefuelingsCsv([refueling({ stationName: name, stationAddress: null })], format, texts);

  it.each([
    ["a quote", 'a"b', '"a""b"'],
    ["a line feed", "a\nb", '"a\nb"'],
    ["a carriage return", "a\rb", '"a\rb"'],
    ["a CRLF", "a\r\nb", '"a\r\nb"'],
  ])("quotes a cell with only %s", (_name, text, cell) => {
    expect(stationCell(text).endsWith(`;${cell};\r\n`)).toBe(true);
  });

  it("quotes an address with a comma only in English", () => {
    const entry = [refueling({ stationAddress: "Hauptstraße 1, Stuttgart" })];
    expect(buildRefuelingsCsv(entry, CSV_FORMATS.de, texts)).toContain(";Hauptstraße 1, Stuttgart");
    expect(buildRefuelingsCsv(entry, CSV_FORMATS.en, texts)).toContain(
      ',"Hauptstraße 1, Stuttgart"',
    );
  });

  it("quotes a header that contains the separator", () => {
    const withSeparator = { ...texts, headers: { ...texts.headers, date: "Datum; Zeit" } };
    expect(buildRefuelingsCsv([], CSV_FORMATS.de, withSeparator)).toContain('"Datum; Zeit";km');
    expect(buildRefuelingsCsv([], CSV_FORMATS.en, withSeparator)).toContain("Datum; Zeit,km");
  });
});

describe("buildRefuelingsCsv boundaries", () => {
  it("writes zero values with all digits", () => {
    const csv = buildRefuelingsCsv(
      [refueling({ volumeMl: 0, pricePerLiterTenthCents: 0, totalCents: 0, odometerKm: 0 })],
      CSV_FORMATS.de,
      texts,
    );
    expect(lines(csv)[1]).toMatch(/^2026-11-20;0;0,000;0,000;0,00;/);
  });

  it("writes exactly one liter as 1,000", () => {
    const csv = buildRefuelingsCsv([refueling({ volumeMl: 1000 })], CSV_FORMATS.de, texts);
    expect(lines(csv)[1]).toContain(";1,000;");
  });

  it("writes the largest database integer without an exponent", () => {
    const csv = buildRefuelingsCsv(
      [
        refueling({
          volumeMl: MAX_DB_INTEGER,
          totalCents: MAX_DB_INTEGER,
          odometerKm: MAX_DB_INTEGER,
        }),
      ],
      CSV_FORMATS.de,
      texts,
    );
    expect(lines(csv)[1]).toMatch(/^2026-11-20;2147483647;2147483,647;1,749;21474836,47;/);
  });

  it("ends every line with CRLF and has no other line break", () => {
    const rows = [refueling(), refueling({ odometerKm: 55200 }), refueling({ odometerKm: 55300 })];
    const csv = buildRefuelingsCsv(rows, CSV_FORMATS.en, texts);
    expect(csv.endsWith("\r\n")).toBe(true);
    expect(csv.split("\r\n")).toHaveLength(5);
    expect(csv.replaceAll("\r\n", "")).not.toMatch(/[\r\n]/);
  });
});

describe("csvFileName", () => {
  it("builds the name from the vehicle and the date", () => {
    expect(csvFileName("Golf GTI", "2026-12-13")).toBe("tankwart-golf-gti-2026-12-13.csv");
  });

  it("removes umlaut dots and unsafe characters", () => {
    expect(csvFileName("Mein Käfer / Ü-Wagen?", "2026-12-13")).toBe(
      "tankwart-mein-kafer-u-wagen-2026-12-13.csv",
    );
    expect(csvFileName("../../etc", "2026-12-13")).toBe("tankwart-etc-2026-12-13.csv");
  });

  it("falls back if nothing is left", () => {
    expect(csvFileName("???", "2026-12-13")).toBe("tankwart-vehicle-2026-12-13.csv");
  });

  it("shortens a long name without a trailing dash", () => {
    const name = csvFileName(`${"a".repeat(39)} bbbb`, "2026-12-13");
    expect(name).toBe(`tankwart-${"a".repeat(39)}-2026-12-13.csv`);
  });
  it("keeps a part of 40 characters and cuts one of 41", () => {
    expect(csvFileName("a".repeat(40), "2026-12-13")).toBe(
      `tankwart-${"a".repeat(40)}-2026-12-13.csv`,
    );
    expect(csvFileName("a".repeat(41), "2026-12-13")).toBe(
      `tankwart-${"a".repeat(40)}-2026-12-13.csv`,
    );
  });

  it("leaves no dash when the cut falls into a run of dashes", () => {
    const name = csvFileName(`${"a".repeat(39)}   !!! b`, "2026-12-13");
    expect(name).toBe(`tankwart-${"a".repeat(39)}-2026-12-13.csv`);
  });

  it("falls back for a name of emoji only", () => {
    expect(csvFileName("\u{1F697}\u{1F6E2}", "2026-12-13")).toBe("tankwart-vehicle-2026-12-13.csv");
  });

  it("writes ß as ss", () => {
    expect(csvFileName("Straße", "2026-12-13")).toBe("tankwart-strasse-2026-12-13.csv");
  });
});

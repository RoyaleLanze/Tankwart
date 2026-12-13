import type { ListedRefueling } from "../types";
import { buildRefuelingsCsv, CSV_FORMATS, csvFileName, type CsvFormat, type CsvTexts } from "./csv";

const BOM = "﻿";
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

  it("defuses cells that a spreadsheet would run as a formula", () => {
    const csv = buildRefuelingsCsv(
      [refueling({ stationName: "=HYPERLINK(1)", stationAddress: "@x" })],
      CSV_FORMATS.de,
      texts,
    );
    expect(lines(csv)[1]).toMatch(/;'=HYPERLINK\(1\);'@x$/);
  });

  it("lists the oldest refueling first", () => {
    const newest = refueling({ id: "new", refueledOn: "2026-11-20" });
    const oldest = refueling({ id: "old", refueledOn: "2026-10-01" });
    const csv = buildRefuelingsCsv([newest, oldest], CSV_FORMATS.de, texts);
    expect(lines(csv)[1]).toMatch(/^2026-10-01;/);
    expect(lines(csv)[2]).toMatch(/^2026-11-20;/);
  });

  it("leaves out refuelings that are not stored yet", () => {
    const csv = buildRefuelingsCsv(
      [refueling({ syncState: "pending" }), refueling({ syncState: "failed" })],
      CSV_FORMATS.de,
      texts,
    );
    expect(lines(csv)).toEqual([HEADER_DE, ""]);
  });

  it("takes separator and decimal sign from the format", () => {
    const custom: CsvFormat = { separator: "|", decimal: "'", hasBom: false };
    expect(lines(buildRefuelingsCsv([refueling()], custom, texts))[1]).toBe(
      "2026-11-20|55120|41'230|1'749|72'11|ja|Aral|Hauptstraße 1, Stuttgart",
    );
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
});

import {
  currentSpecialOpeningTimes,
  isClosedText,
  MAX_OVERRIDE_LENGTH,
  MAX_SPECIAL_ENTRIES,
} from "./specialOpeningTimes";

const utc = (...args: [number, number, number, number?, number?, number?]) =>
  new Date(Date.UTC(...args));
const NOW = utc(2017, 5, 1); // 1 June 2017, before the example entry ends

describe("currentSpecialOpeningTimes", () => {
  it("reads the documented example (summer time, UTC+2)", () => {
    const entry = "13.04.2017, 15:00:00 - 13.11.2017, 15:00:00: geschlossen";

    expect(currentSpecialOpeningTimes([entry], NOW)).toEqual([
      // 13 April is CEST (+2); 13 November is CET (+1).
      { start: utc(2017, 3, 13, 13), end: utc(2017, 10, 13, 14), text: "geschlossen" },
    ]);
  });

  it("uses winter time (UTC+1) in January", () => {
    const [entry] = currentSpecialOpeningTimes(
      ["01.01.2027, 10:00:00 - 01.01.2027, 18:00:00: Feiertag"],
      utc(2026, 11, 20),
    );

    expect(entry.start).toEqual(utc(2027, 0, 1, 9));
    expect(entry.end).toEqual(utc(2027, 0, 1, 17));
  });

  it("switches to summer time on the last Sunday of March (29.03.2026)", () => {
    const [entry] = currentSpecialOpeningTimes(
      ["29.03.2026, 01:59:00 - 29.03.2026, 03:00:00: x"],
      utc(2026, 0, 1),
    );

    expect(entry.start).toEqual(utc(2026, 2, 29, 0, 59)); // still CET
    expect(entry.end).toEqual(utc(2026, 2, 29, 1, 0)); // 03:00 is CEST
  });

  it("switches back to winter time on the last Sunday of October (25.10.2026)", () => {
    const [entry] = currentSpecialOpeningTimes(
      ["25.10.2026, 01:59:00 - 25.10.2026, 03:00:00: x"],
      utc(2026, 0, 1),
    );

    expect(entry.start).toEqual(utc(2026, 9, 24, 23, 59)); // still CEST
    expect(entry.end).toEqual(utc(2026, 9, 25, 2, 0)); // 03:00 is CET
  });

  it("accepts missing seconds, extra spaces and a colon in the text", () => {
    const entries = currentSpecialOpeningTimes(
      ["  01.01.2027,  10:00  -  01.01.2027, 18:30 :  Heiligabend: ab 12:00 Uhr zu  "],
      utc(2026, 0, 1),
    );

    expect(entries).toHaveLength(1);
    expect(entries[0].text).toBe("Heiligabend: ab 12:00 Uhr zu");
    expect(entries[0].end).toEqual(utc(2027, 0, 1, 17, 30));
  });

  it("keeps running and upcoming entries, drops past ones, and sorts by start", () => {
    const now = utc(2026, 11, 13, 12);
    const entries = currentSpecialOpeningTimes(
      [
        "24.12.2026, 12:00:00 - 24.12.2026, 23:59:00: später",
        "01.12.2026, 00:00:00 - 31.12.2026, 23:59:00: läuft",
        "01.11.2026, 00:00:00 - 02.11.2026, 00:00:00: vorbei",
      ],
      now,
    );

    expect(entries.map(({ text }) => text)).toEqual(["läuft", "später"]);
  });

  it("drops an entry whose end is exactly now, keeps one ending a second later", () => {
    const entry = "13.12.2026, 10:00:00 - 13.12.2026, 13:00:00: x"; // ends 12:00:00Z
    expect(currentSpecialOpeningTimes([entry], utc(2026, 11, 13, 12))).toEqual([]);
    expect(currentSpecialOpeningTimes([entry], utc(2026, 11, 13, 11, 59, 59))).toHaveLength(1);
  });

  it("skips unreadable entries and keeps the others", () => {
    const entries = currentSpecialOpeningTimes(
      [
        "",
        "geschlossen",
        "31.02.2027, 10:00:00 - 01.03.2027, 10:00:00: Datum gibt es nicht",
        "01.01.2027, 25:00:00 - 02.01.2027, 10:00:00: Uhrzeit gibt es nicht",
        "02.01.2027, 10:00:00 - 01.01.2027, 10:00:00: Ende vor Start",
        "01.01.2027, 10:00:00 - 02.01.2027, 10:00:00: ",
        "01.01.2027, 10:00:00 - 02.01.2027, 10:00:00:",
        "2027-01-01 - 2027-01-02: falsches Format",
        "01.01.2027, 10:00:00 - 02.01.2027, 10:00:00: gut",
      ],
      utc(2026, 0, 1),
    );

    expect(entries.map(({ text }) => text)).toEqual(["gut"]);
  });

  it("skips an overlong entry and caps the number of entries", () => {
    const prefix = "01.01.2027, 10:00:00 - 02.01.2027, 10:00:00: ";
    const tooLong = prefix + "x".repeat(MAX_OVERRIDE_LENGTH);
    const many = Array.from({ length: MAX_SPECIAL_ENTRIES + 5 }, (_, i) => `${prefix}Nr ${i}`);

    expect(currentSpecialOpeningTimes([tooLong], utc(2026, 0, 1))).toEqual([]);
    expect(currentSpecialOpeningTimes(many, utc(2026, 0, 1))).toHaveLength(MAX_SPECIAL_ENTRIES);
  });

  it("returns an empty list for no entries", () => {
    expect(currentSpecialOpeningTimes([], NOW)).toEqual([]);
  });
});

describe("isClosedText", () => {
  it("knows 'geschlossen' regardless of case and spaces", () => {
    expect(isClosedText(" Geschlossen ")).toBe(true);
    expect(isClosedText("geschlossen ab 12 Uhr")).toBe(false);
  });
});

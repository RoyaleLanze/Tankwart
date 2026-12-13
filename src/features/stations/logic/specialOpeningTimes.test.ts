import {
  currentSpecialOpeningTimes,
  isClosedText,
  MAX_OVERRIDE_LENGTH,
  MAX_SPECIAL_ENTRIES,
  specialRangeKind,
} from "./specialOpeningTimes";

// Dates are device-local (Jest runs in Europe/Berlin, see jest.globalSetup.js), month is 0-based.
const NOW = new Date(2017, 5, 1); // 1 June 2017, inside the example entry
const PREFIX = "01.01.2027, 10:00:00 - 02.01.2027, 10:00:00: ";
const BEFORE_PREFIX = new Date(2026, 0, 1);

describe("currentSpecialOpeningTimes", () => {
  it("reads the documented example", () => {
    const entry = "13.04.2017, 15:00:00 - 13.11.2017, 15:00:00: geschlossen";

    expect(currentSpecialOpeningTimes([entry], NOW)).toEqual([
      {
        start: new Date(2017, 3, 13, 15),
        end: new Date(2017, 10, 13, 15),
        text: "geschlossen",
        isActive: true,
      },
    ]);
  });

  it("accepts missing seconds, extra spaces and a colon in the text", () => {
    const entries = currentSpecialOpeningTimes(
      ["  01.01.2027,  10:00  -  01.01.2027, 18:30 :  Heiligabend: ab 12:00 Uhr zu  "],
      BEFORE_PREFIX,
    );

    expect(entries).toHaveLength(1);
    expect(entries[0].text).toBe("Heiligabend: ab 12:00 Uhr zu");
    expect(entries[0].end).toEqual(new Date(2027, 0, 1, 18, 30));
  });

  it("keeps running and upcoming entries, drops past ones, and sorts by start", () => {
    const now = new Date(2026, 11, 13, 12);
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

  it("marks only entries that have started as active", () => {
    const now = new Date(2026, 11, 13, 12);
    const entries = currentSpecialOpeningTimes(
      [
        "13.12.2026, 12:00:00 - 14.12.2026, 12:00:00: beginnt genau jetzt",
        "13.12.2026, 12:00:01 - 14.12.2026, 12:00:00: beginnt gleich",
      ],
      now,
    );

    expect(entries.map(({ isActive }) => isActive)).toEqual([true, false]);
  });

  it("drops an entry whose end is exactly now, keeps one ending a second later", () => {
    const entry = "13.12.2026, 10:00:00 - 13.12.2026, 13:00:00: x";
    expect(currentSpecialOpeningTimes([entry], new Date(2026, 11, 13, 13))).toEqual([]);
    expect(currentSpecialOpeningTimes([entry], new Date(2026, 11, 13, 12, 59, 59))).toHaveLength(1);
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
        `${PREFIX}gut`,
      ],
      BEFORE_PREFIX,
    );

    expect(entries.map(({ text }) => text)).toEqual(["gut"]);
  });

  it("skips an overlong entry", () => {
    const tooLong = PREFIX + "x".repeat(MAX_OVERRIDE_LENGTH);

    expect(currentSpecialOpeningTimes([tooLong], BEFORE_PREFIX)).toEqual([]);
  });

  it("caps the number of entries only after filtering and sorting", () => {
    const now = new Date(2026, 5, 1);
    const past = Array.from(
      { length: MAX_SPECIAL_ENTRIES },
      (_, i) => `01.01.2020, 10:00:00 - 02.01.2020, 10:00:00: vorbei ${i}`,
    );
    const later = Array.from(
      { length: MAX_SPECIAL_ENTRIES },
      (_, i) =>
        `0${(i % 9) + 1}.02.2027, 10:00:00 - 0${(i % 9) + 1}.02.2027, 12:00:00: später ${i}`,
    );
    const earliest = "01.01.2027, 10:00:00 - 01.01.2027, 12:00:00: frühester";

    const entries = currentSpecialOpeningTimes([...past, ...later, earliest], now);

    expect(entries).toHaveLength(MAX_SPECIAL_ENTRIES);
    expect(entries[0].text).toBe("frühester");
    expect(entries.some(({ text }) => text.startsWith("vorbei"))).toBe(false);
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

describe("specialRangeKind", () => {
  it("is sameDay for two times on one day", () => {
    expect(specialRangeKind(new Date(2026, 11, 24, 6), new Date(2026, 11, 24, 14))).toBe("sameDay");
  });

  it("is allDay for 00:00 to 23:59, whatever the seconds of the end", () => {
    const start = new Date(2026, 11, 24);
    expect(specialRangeKind(start, new Date(2026, 11, 24, 23, 59, 0))).toBe("allDay");
    expect(specialRangeKind(start, new Date(2026, 11, 24, 23, 59, 59))).toBe("allDay");
  });

  it("is sameDay when the start is not exactly midnight or the end is before 23:59", () => {
    expect(specialRangeKind(new Date(2026, 11, 24, 0, 0, 1), new Date(2026, 11, 24, 23, 59))).toBe(
      "sameDay",
    );
    expect(specialRangeKind(new Date(2026, 11, 24), new Date(2026, 11, 24, 23, 58, 59))).toBe(
      "sameDay",
    );
  });

  it("is allDays for whole days over several days", () => {
    expect(specialRangeKind(new Date(2026, 11, 24), new Date(2026, 11, 26, 23, 59, 59))).toBe(
      "allDays",
    );
  });

  it("is range when it starts at midnight but ends mid-day on a later day", () => {
    expect(specialRangeKind(new Date(2026, 11, 24), new Date(2026, 11, 25, 12))).toBe("range");
  });

  it("is range across midnight, e.g. 22:00 to 06:00", () => {
    expect(specialRangeKind(new Date(2026, 11, 24, 22), new Date(2026, 11, 25, 6))).toBe("range");
  });

  it("is range when the end is exactly 00:00 on the next day (only 23:59 ends a day)", () => {
    expect(specialRangeKind(new Date(2026, 11, 24), new Date(2026, 11, 25))).toBe("range");
  });

  it("is range across the turn of the year", () => {
    expect(specialRangeKind(new Date(2026, 11, 31, 22), new Date(2027, 0, 1, 6))).toBe("range");
  });

  it("reads a whole day on the day the clocks change, also without seconds", () => {
    const [entry] = currentSpecialOpeningTimes(
      ["28.03.2027, 00:00 - 28.03.2027, 23:59: geschlossen"],
      new Date(2027, 2, 1),
    );

    expect(specialRangeKind(entry.start, entry.end)).toBe("allDay");
  });

  it("skips an entry at the non-existent 02:30 of 28 Mar 2027", () => {
    expect(
      currentSpecialOpeningTimes(
        ["28.03.2027, 02:30 - 28.03.2027, 04:00: geschlossen"],
        new Date(2027, 2, 1),
      ),
    ).toEqual([]);
  });
});

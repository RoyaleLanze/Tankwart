import type { OpeningTime } from "../types";
import {
  formatOpeningRange,
  prepareOpeningHours,
  translateDays,
  type Weekday,
} from "./openingHours";

const period = (text: string, start: string, end: string): OpeningTime => ({ text, start, end });

/** The rows of a result that must have rows. */
function rowsOf(times: OpeningTime[]) {
  const hours = prepareOpeningHours(times, false);
  if (hours.kind !== "rows") throw new Error(`Expected rows, got ${hours.kind}`);
  return hours.rows;
}

describe("prepareOpeningHours", () => {
  it("has no times for an empty list", () => {
    expect(prepareOpeningHours([], false)).toEqual({ kind: "unknown" });
  });

  it("says around the clock for wholeDay, also without times", () => {
    expect(prepareOpeningHours([], true)).toEqual({ kind: "wholeDay" });
  });

  it("lets wholeDay win over listed times", () => {
    const times = [period("Mo-Fr", "06:00:00", "22:00:00")];
    expect(prepareOpeningHours(times, true)).toEqual({ kind: "wholeDay" });
  });

  it("drops the seconds and keeps the order of the days", () => {
    const times = [
      period("Mo-Fr", "06:00:00", "22:00:00"),
      period("Sa, So", "08:00:00", "20:00:00"),
    ];
    expect(rowsOf(times)).toEqual([
      { days: "Mo-Fr", ranges: [{ start: "06:00", end: "22:00" }] },
      { days: "Sa, So", ranges: [{ start: "08:00", end: "20:00" }] },
    ]);
  });

  it("accepts times without seconds", () => {
    expect(rowsOf([period("Mo", "06:00", "22:30")])).toEqual([
      { days: "Mo", ranges: [{ start: "06:00", end: "22:30" }] },
    ]);
  });

  it("puts several periods of the same days into one row, sorted by start", () => {
    const times = [
      period("Mo-Fr", "14:00:00", "20:00:00"),
      period("Sa", "08:00:00", "12:00:00"),
      period("Mo-Fr", "06:00:00", "12:00:00"),
    ];
    expect(rowsOf(times)).toEqual([
      {
        days: "Mo-Fr",
        ranges: [
          { start: "06:00", end: "12:00" },
          { start: "14:00", end: "20:00" },
        ],
      },
      { days: "Sa", ranges: [{ start: "08:00", end: "12:00" }] },
    ]);
  });

  it("keeps the given order of periods with the same start", () => {
    const times = [period("Mo", "06:00:00", "20:00:00"), period("Mo", "06:00:00", "12:00:00")];
    const [row] = rowsOf(times);
    expect(row.ranges).toEqual([
      { start: "06:00", end: "20:00" },
      { start: "06:00", end: "12:00" },
    ]);
  });

  it("gives a row with an empty days text instead of dropping the period", () => {
    expect(rowsOf([period("", "06:00:00", "22:00:00")])).toEqual([
      { days: "", ranges: [{ start: "06:00", end: "22:00" }] },
    ]);
  });

  it.each([
    ["00:00:00", "24:00"],
    ["24:00:00", "24:00"],
    ["23:59:00", "23:59"],
  ])("shows an end of %s as %s", (end, shown) => {
    const [row] = rowsOf([period("Mo-So", "06:00:00", end)]);
    expect(row.ranges).toEqual([{ start: "06:00", end: shown }]);
  });

  it("reads 00:00 to 00:00 as the whole day", () => {
    const [row] = rowsOf([period("Mo-So", "00:00:00", "00:00:00")]);
    expect(row.ranges).toEqual([{ start: "00:00", end: "24:00" }]);
  });

  it("keeps a night period as given: the end is on the next day", () => {
    const [row] = rowsOf([period("Fr", "22:00:00", "06:00:00")]);
    expect(row.ranges).toEqual([{ start: "22:00", end: "06:00" }]);
  });

  it("ends a period from 22:00 to 00:00 at 24:00", () => {
    const [row] = rowsOf([period("Fr", "22:00:00", "00:00:00")]);
    expect(row.ranges).toEqual([{ start: "22:00", end: "24:00" }]);
  });

  it("keeps equal start and end (not midnight) unchanged instead of guessing a whole day", () => {
    const [row] = rowsOf([period("Mo", "08:00:00", "08:00:00")]);
    expect(row.ranges).toEqual([{ start: "08:00", end: "08:00" }]);
  });
});

describe("formatOpeningRange", () => {
  it("joins start and end with an en dash", () => {
    expect(formatOpeningRange({ start: "06:00", end: "22:00" })).toBe("06:00–22:00");
  });
});

describe("translateDays", () => {
  const english: Record<Weekday, string> = {
    Mo: "Mon",
    Di: "Tue",
    Mi: "Wed",
    Do: "Thu",
    Fr: "Fri",
    Sa: "Sat",
    So: "Sun",
  };

  it.each([
    ["Mo-Fr", "Mon-Fri"],
    ["Sa, So", "Sat, Sun"],
    ["Mo–Mi, Fr", "Mon–Wed, Fri"],
    ["Do", "Thu"],
  ])("turns %j into %j", (days, expected) => {
    expect(translateDays(days, english)).toBe(expected);
  });

  it("leaves other texts and words that only contain an abbreviation alone", () => {
    expect(translateDays("Feiertag", english)).toBe("Feiertag");
    expect(translateDays("Sonntag, Mo", english)).toBe("Sonntag, Mon");
    expect(translateDays("", english)).toBe("");
  });

  it("does not change German names", () => {
    const german = { Mo: "Mo", Di: "Di", Mi: "Mi", Do: "Do", Fr: "Fr", Sa: "Sa", So: "So" };
    expect(translateDays("Mo-Fr, So", german)).toBe("Mo-Fr, So");
  });
});

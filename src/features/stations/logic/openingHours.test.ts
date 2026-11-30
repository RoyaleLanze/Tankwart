import type { OpeningTime } from "../types";
import { prepareOpeningHours } from "./openingHours";

const period = (text: string, start: string, end: string): OpeningTime => ({ text, start, end });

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
    expect(prepareOpeningHours(times, false)).toEqual({
      kind: "rows",
      rows: [
        { days: "Mo-Fr", ranges: ["06:00–22:00"] },
        { days: "Sa, So", ranges: ["08:00–20:00"] },
      ],
    });
  });

  it("accepts times without seconds", () => {
    expect(prepareOpeningHours([period("Mo", "06:00", "22:30")], false)).toEqual({
      kind: "rows",
      rows: [{ days: "Mo", ranges: ["06:00–22:30"] }],
    });
  });

  it("puts several periods of the same days into one row, sorted by start", () => {
    const times = [
      period("Mo-Fr", "14:00:00", "20:00:00"),
      period("Sa", "08:00:00", "12:00:00"),
      period("Mo-Fr", "06:00:00", "12:00:00"),
    ];
    expect(prepareOpeningHours(times, false)).toEqual({
      kind: "rows",
      rows: [
        { days: "Mo-Fr", ranges: ["06:00–12:00", "14:00–20:00"] },
        { days: "Sa", ranges: ["08:00–12:00"] },
      ],
    });
  });

  it.each([
    ["00:00:00", "24:00"],
    ["24:00:00", "24:00"],
    ["23:59:00", "23:59"],
  ])("shows an end of %s as %s", (end, shown) => {
    const rows = prepareOpeningHours([period("Mo-So", "06:00:00", end)], false);
    expect(rows).toEqual({ kind: "rows", rows: [{ days: "Mo-So", ranges: [`06:00–${shown}`] }] });
  });

  it("reads 00:00 to 00:00 as the whole day", () => {
    const rows = prepareOpeningHours([period("Mo-So", "00:00:00", "00:00:00")], false);
    expect(rows).toEqual({ kind: "rows", rows: [{ days: "Mo-So", ranges: ["00:00–24:00"] }] });
  });
});

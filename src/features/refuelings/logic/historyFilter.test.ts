import { refueling } from "@/features/stats/__fixtures__/statsFixture";

import { historySections, withFailedEntries } from "./history";
import {
  ALL_STATIONS,
  filterSections,
  historyStations,
  isFiltering,
  NO_HISTORY_FILTERS,
  periodStart,
} from "./historyFilter";

type Fixture = ReturnType<typeof refueling> & {
  stationName: string;
  syncState?: "pending" | "failed";
};

function listed(id: string, refueledOn: string, stationName: string, extra = {}): Fixture {
  return { ...refueling({ id, refueledOn, odometerKm: 10_000 }), stationName, ...extra };
}

const TODAY = "2026-12-13";

describe("periodStart", () => {
  it.each([
    ["3m", "2026-12-13", "2026-09-13"],
    ["12m", "2026-12-13", "2025-12-13"],
    ["3m", "2026-01-15", "2025-10-15"],
    // The day is cut to the length of the target month.
    ["3m", "2026-12-31", "2026-09-30"],
    ["12m", "2028-02-29", "2027-02-28"],
  ] as const)("%s from %s starts on %s", (period, today, expected) => {
    expect(periodStart(period, today)).toBe(expected);
  });

  it("has no start for all", () => {
    expect(periodStart("all", TODAY)).toBeNull();
  });
});

describe("historyStations", () => {
  it("lists each station once, sorted, case and spacing ignored, newest spelling shown", () => {
    const sections = historySections(
      [
        listed("a", "2026-10-01", "shell"),
        listed("b", "2026-11-01", "Aral"),
        listed("c", "2026-12-01", " Shell  "),
      ],
      0,
    );
    expect(historyStations(sections)).toEqual([
      { key: "aral", name: "Aral" },
      { key: "shell", name: "Shell" },
    ]);
  });

  it("leaves out blank names and handles an empty history", () => {
    expect(historyStations(historySections([listed("a", "2026-12-01", "  ")], 0))).toEqual([]);
    expect(historyStations([])).toEqual([]);
  });
});

describe("filterSections", () => {
  const all = historySections(
    [
      listed("old", "2026-08-12", "Aral"),
      listed("edge", "2026-09-13", "Shell"),
      listed("day-before", "2026-09-12", "Shell"),
      listed("new", "2026-12-13", "shell"),
    ],
    0,
  );

  const ids = (sections: ReturnType<typeof filterSections<Fixture>>) =>
    sections.flatMap((section) => section.data.map((entry) => entry.refueling.id));

  it("returns the same sections without a filter", () => {
    expect(filterSections(all, NO_HISTORY_FILTERS, TODAY)).toBe(all);
    expect(isFiltering(NO_HISTORY_FILTERS)).toBe(false);
  });

  it("includes the first day of the period and excludes the day before", () => {
    const result = filterSections(all, { stationKey: ALL_STATIONS, period: "3m" }, TODAY);
    expect(ids(result)).toEqual(["new", "edge"]);
  });

  it("filters by station name ignoring case", () => {
    const result = filterSections(all, { stationKey: "shell", period: "all" }, TODAY);
    expect(ids(result)).toEqual(["new", "edge", "day-before"]);
  });

  it("combines both filters and recounts the month figures", () => {
    const result = filterSections(all, { stationKey: "shell", period: "3m" }, TODAY);
    expect(result.map((section) => section.month)).toEqual(["2026-12", "2026-09"]);
    expect(result[1].stats.refuelingCount).toBe(1);
    expect(result[1].stats.totalCents).toBe(7000);
  });

  it("keeps the consumption an entry got from the whole history", () => {
    const history = historySections(
      [
        { ...listed("a", "2026-11-01", "Aral"), odometerKm: 10_000 },
        { ...listed("b", "2026-12-01", "Shell"), odometerKm: 10_500 },
      ],
      9_000,
    );
    const [section] = filterSections(history, { stationKey: "shell", period: "all" }, TODAY);
    expect(section.data[0].distanceKm).toBe(500);
  });

  it("returns no sections when nothing matches", () => {
    expect(filterSections(all, { stationKey: "esso", period: "all" }, TODAY)).toEqual([]);
    expect(filterSections([], { stationKey: ALL_STATIONS, period: "12m" }, TODAY)).toEqual([]);
  });

  it("keeps waiting and failed entries as rows, counting only the waiting one", () => {
    const sections = withFailedEntries(
      historySections([listed("sent", "2026-12-01", "Shell")], 0),
      [listed("failed", "2026-12-05", "Shell", { syncState: "failed" })],
    );
    const [section] = filterSections(sections, { stationKey: "shell", period: "3m" }, TODAY);
    expect(section.data.map((entry) => entry.refueling.id)).toEqual(["failed", "sent"]);
    expect(section.stats.refuelingCount).toBe(1);
  });

  it("drops a month that only a failed entry would keep, if it does not match", () => {
    const sections = withFailedEntries(historySections([], 0), [
      listed("failed", "2026-12-05", "Aral", { syncState: "failed" }),
    ]);
    expect(filterSections(sections, { stationKey: "shell", period: "all" }, TODAY)).toEqual([]);
  });
});

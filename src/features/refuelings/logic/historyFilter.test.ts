import { refueling } from "@/features/stats/__fixtures__/statsFixture";

import { historySections, withFailedEntries } from "./history";
import {
  ALL_STATIONS,
  effectiveFilters,
  filterSections,
  type HistoryFilters,
  historyStations,
  isFiltering,
  NO_HISTORY_FILTERS,
  periodStart,
} from "./historyFilter";

type Fixture = ReturnType<typeof refueling> & {
  stationName: string;
  syncState?: "pending" | "failed";
};

function listed(
  id: string,
  refueledOn: string,
  stationName: string,
  extra: Partial<Fixture> = {},
): Fixture {
  return { ...refueling({ id, refueledOn, odometerKm: 10_000 }), stationName, ...extra };
}

const TODAY = "2026-12-13";
const only = (stationKey: string): HistoryFilters => ({ stationKey, period: "all" });

type Filtered = ReturnType<typeof filterSections<Fixture>>;
const ids = (sections: Filtered) =>
  sections.flatMap((section) => section.data.map((entry) => entry.refueling.id));

describe("periodStart", () => {
  it.each([
    ["3m", "2026-12-13", "2026-09-13"],
    ["12m", "2026-12-13", "2025-12-13"],
    ["3m", "2026-01-15", "2025-10-15"],
    // The day is cut to the length of the target month.
    ["3m", "2026-12-31", "2026-09-30"],
    ["12m", "2028-02-29", "2027-02-28"],
    ["3m", "2028-05-31", "2028-02-29"],
    ["3m", "2026-05-31", "2026-02-28"],
    // Across the year boundary, the day fits.
    ["3m", "2026-03-31", "2025-12-31"],
    ["12m", "2028-02-28", "2027-02-28"],
    ["12m", "2026-01-01", "2025-01-01"],
  ] as const)("%s from %s starts on %s", (period, today, expected) => {
    expect(periodStart(period, today)).toBe(expected);
  });

  it("has no start for all", () => {
    expect(periodStart("all", TODAY)).toBeNull();
  });
});

describe("isFiltering", () => {
  it("is false for the defaults", () => {
    expect(isFiltering(NO_HISTORY_FILTERS)).toBe(false);
  });

  it.each<HistoryFilters>([
    { stationKey: "shell", period: "all" },
    { stationKey: ALL_STATIONS, period: "3m" },
    { stationKey: ALL_STATIONS, period: "12m" },
    { stationKey: "shell", period: "3m" },
  ])("is true for %o", (filters) => {
    expect(isFiltering(filters)).toBe(true);
  });
});

describe("effectiveFilters", () => {
  const stations = [{ key: "shell", name: "Shell" }];

  it("keeps a known station and the period, and returns the same object", () => {
    const filters: HistoryFilters = { stationKey: "shell", period: "3m" };
    expect(effectiveFilters(filters, stations)).toBe(filters);
  });

  it("turns an unknown station into all stations and keeps the period", () => {
    expect(effectiveFilters({ stationKey: "aral", period: "12m" }, stations)).toEqual({
      stationKey: ALL_STATIONS,
      period: "12m",
    });
  });

  it("leaves all stations alone, even without any station", () => {
    expect(effectiveFilters(NO_HISTORY_FILTERS, [])).toBe(NO_HISTORY_FILTERS);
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

  it("collapses inner whitespace of the shown name", () => {
    const sections = historySections([listed("a", "2026-12-01", " Shell   Station ")], 0);
    expect(historyStations(sections)).toEqual([{ key: "shell station", name: "Shell Station" }]);
  });

  it("sorts by name, ignoring case and umlaut order", () => {
    const sections = historySections(
      [
        listed("a", "2026-12-01", "Öl"),
        listed("b", "2026-12-02", "zeta"),
        listed("c", "2026-12-03", "Beta"),
      ],
      0,
    );
    expect(historyStations(sections).map((station) => station.name)).toEqual([
      "Beta",
      "Öl",
      "zeta",
    ]);
  });

  it("leaves out blank names and handles an empty history", () => {
    expect(historyStations(historySections([listed("a", "2026-12-01", "  ")], 0))).toEqual([]);
    expect(historyStations([])).toEqual([]);
  });

  it("keeps a station that only a failed entry has", () => {
    const sections = withFailedEntries(historySections([listed("a", "2026-12-01", "Shell")], 0), [
      listed("f", "2026-12-05", "Aral", { syncState: "failed" }),
    ]);
    expect(historyStations(sections).map((station) => station.key)).toEqual(["aral", "shell"]);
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

  it("returns the same sections without a filter", () => {
    expect(filterSections(all, NO_HISTORY_FILTERS, TODAY)).toBe(all);
  });

  it("includes the first day of the period and excludes the day before", () => {
    const result = filterSections(all, { stationKey: ALL_STATIONS, period: "3m" }, TODAY);
    expect(ids(result)).toEqual(["new", "edge"]);
  });

  it("filters by station name ignoring case", () => {
    expect(ids(filterSections(all, only("shell"), TODAY))).toEqual(["new", "edge", "day-before"]);
  });

  it("matches a name with odd case and spacing by the normalised key", () => {
    const sections = historySections([listed("a", "2026-12-01", "  SHELL   Station ")], 0);
    expect(ids(filterSections(sections, only("shell station"), TODAY))).toEqual(["a"]);
  });

  it("combines both filters and recounts the month figures", () => {
    const result = filterSections(all, { stationKey: "shell", period: "3m" }, TODAY);
    expect(result.map((section) => section.month)).toEqual(["2026-12", "2026-09"]);
    expect(result[1].stats.refuelingCount).toBe(1);
    expect(result[1].stats.totalCents).toBe(7000);
  });

  it("does not change the sections it gets", () => {
    const before = structuredClone(all);
    filterSections(all, { stationKey: "shell", period: "3m" }, TODAY);
    expect(all).toEqual(before);
  });

  it("expects the normalised station key, not the display name", () => {
    const sections = historySections([listed("a", "2026-12-01", "Shell Station")], 0);
    expect(ids(filterSections(sections, only("Shell Station"), TODAY))).toEqual([]);
    expect(ids(filterSections(sections, only("shell station"), TODAY))).toEqual(["a"]);
  });

  it("returns no sections when nothing matches", () => {
    expect(filterSections(all, only("esso"), TODAY)).toEqual([]);
    expect(filterSections([], { stationKey: ALL_STATIONS, period: "12m" }, TODAY)).toEqual([]);
  });

  describe("entries without a station name", () => {
    const sections = historySections([listed("blank", "2026-12-01", "  ")], 0);

    it("are hidden once a station is chosen", () => {
      expect(filterSections(sections, only("shell"), TODAY)).toEqual([]);
    });

    it("stay with a period filter only", () => {
      const result = filterSections(sections, { stationKey: ALL_STATIONS, period: "3m" }, TODAY);
      expect(ids(result)).toEqual(["blank"]);
    });
  });

  describe("month figures after a station filter", () => {
    // Aral 30 L at 1,80 on 10 000 km, then Shell 40 L at 1,70 on 10 500 km, one month.
    const history = historySections(
      [
        listed("aral", "2026-11-02", "Aral", {
          odometerKm: 10_000,
          volumeMl: 30_000,
          pricePerLiterTenthCents: 1800,
          totalCents: 5400,
        }),
        listed("shell", "2026-11-10", "Shell", {
          odometerKm: 10_500,
          volumeMl: 40_000,
          pricePerLiterTenthCents: 1700,
          totalCents: 6800,
        }),
      ],
      9_000,
    );

    it("describe only the remaining entry, in every field", () => {
      const [section] = filterSections(history, only("shell"), TODAY);
      expect(section.stats).toEqual({
        refuelingCount: 1,
        totalCents: 6800,
        volumeMl: 40_000,
        distanceKm: 500,
        avgPricePerLiterTenthCents: 1700,
        consumptionMlPer100Km: 8000,
      });
    });

    it("keep the consumption the entry got from the other station's refueling", () => {
      const before = history[0].data.find((entry) => entry.refueling.id === "shell");
      const [section] = filterSections(history, only("shell"), TODAY);
      expect(before?.consumption).toMatchObject({ kind: "interval", mlPer100Km: 8000 });
      expect(section.data[0].consumption).toEqual(before?.consumption);
      expect(section.data[0].distanceKm).toBe(500);
    });
  });

  describe("queued and failed entries", () => {
    const sections = withFailedEntries(
      historySections(
        [
          listed("sent", "2026-12-01", "Shell"),
          listed("waiting", "2026-12-02", "Shell", { syncState: "pending" }),
          listed("other-waiting", "2026-12-03", "Aral", { syncState: "pending" }),
        ],
        0,
      ),
      [listed("failed", "2026-12-05", "Shell", { syncState: "failed" })],
    );

    it("keeps a matching waiting entry, counts it, and drops a non-matching one", () => {
      const result = filterSections(sections, only("shell"), TODAY);
      expect(ids(result)).toEqual(["failed", "waiting", "sent"]);
      // The failed one is a row only: sent and waiting count.
      expect(result[0].stats.refuelingCount).toBe(2);
    });

    it("shows a month that only has a failed entry with no figures", () => {
      const onlyFailed = withFailedEntries(historySections([], 0), [
        listed("failed", "2026-12-05", "Aral", { syncState: "failed" }),
      ]);
      const [section] = filterSections(onlyFailed, only("aral"), TODAY);
      expect(ids([section])).toEqual(["failed"]);
      expect(section.stats.refuelingCount).toBe(0);
      expect(section.stats.avgPricePerLiterTenthCents).toBeNull();
    });

    it("drops a failed-only month if it does not match", () => {
      const onlyFailed = withFailedEntries(historySections([], 0), [
        listed("failed", "2026-12-05", "Aral", { syncState: "failed" }),
      ]);
      expect(filterSections(onlyFailed, only("shell"), TODAY)).toEqual([]);
    });
  });
});

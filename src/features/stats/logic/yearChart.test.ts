import { refueling } from "../__fixtures__/statsFixture";
import {
  axisLabelHeight,
  barBorder,
  chartBars,
  DEFAULT_AXIS_LABEL_HEIGHT,
  headerFigures,
  stepMonth,
  toggleMonth,
  yearOf,
} from "./yearChart";
import { summarizeMetric, yearStats, type YearMetric, type YearStats } from "./yearStats";

const TODAY = "2026-12-01";
const ALL_METRICS: YearMetric[] = [
  "distanceKm",
  "totalCents",
  "avgPricePerLiterTenthCents",
  "consumptionMlPer100Km",
];

function barsOf(metric: YearMetric) {
  const stats = yearStats(
    [
      refueling({ refueledOn: "2026-02-10", odometerKm: 10_500, totalCents: 5000 }),
      refueling({ refueledOn: "2026-04-10", odometerKm: 11_800, totalCents: 9000 }),
      refueling({ refueledOn: "2026-05-10", odometerKm: 12_000, totalCents: 7000 }),
    ],
    10_000,
    2026,
  );
  return chartBars(stats, metric, summarizeMetric(stats, metric, TODAY));
}

describe("chartBars", () => {
  it("returns twelve bars from January", () => {
    const bars = barsOf("totalCents");
    expect(bars).toHaveLength(12);
    expect(bars[0].month).toBe("2026-01");
    expect(bars[11].month).toBe("2026-12");
  });

  it("gives a month without refuelings no value and no mark", () => {
    expect(barsOf("totalCents")[0]).toEqual({ month: "2026-01", value: null, mark: null });
  });

  it("marks the highest and the lowest month of the metric", () => {
    const marks = barsOf("totalCents").flatMap((bar) => (bar.mark ? [[bar.month, bar.mark]] : []));
    expect(marks).toEqual([
      ["2026-02", "lowest"],
      ["2026-04", "highest"],
    ]);
  });

  it("uses the chosen metric for the values and marks", () => {
    const bars = barsOf("distanceKm");
    expect(bars.map((bar) => bar.value).slice(1, 5)).toEqual([500, null, 1300, 200]);
    expect(bars[4].mark).toBe("lowest");
    expect(bars[3].mark).toBe("highest");
  });
});

describe("headerFigures", () => {
  const stats = yearStats(
    [
      refueling({
        refueledOn: "2026-02-10",
        odometerKm: 10_500,
        totalCents: 5000,
        pricePerLiterTenthCents: 1700,
      }),
      refueling({
        refueledOn: "2026-04-10",
        odometerKm: 11_800,
        totalCents: 9000,
        pricePerLiterTenthCents: 1800,
      }),
    ],
    10_000,
    2026,
  );
  const figuresOf = (
    yearData: YearStats,
    metric: YearMetric,
    month: string | null,
    today = TODAY,
  ) =>
    headerFigures(
      summarizeMetric(yearData, metric, today),
      metric,
      yearData.months.find((entry) => entry.month === month) ?? null,
    );
  const figures = (metric: YearMetric, month: string | null) => figuresOf(stats, metric, month);

  it("shows the sum of the year and the average per month for spending", () => {
    expect(figures("totalCents", null)).toEqual({
      value: 14_000,
      average: Math.round(14_000 / 12),
      averageScope: "month",
    });
  });

  it("shows the kilometers of the year and the average per month", () => {
    expect(figures("distanceKm", null)).toEqual({
      value: 1800,
      average: 150,
      averageScope: "month",
    });
  });

  it("averages over the months that have begun in the current year", () => {
    // February and April: 14,000 over the four months until April 20th.
    expect(figuresOf(stats, "totalCents", null, "2026-04-20")).toEqual({
      value: 14_000,
      average: 3500,
      averageScope: "month",
    });
  });

  it("shows the value of the selected month next to the average", () => {
    expect(figures("totalCents", "2026-04")).toMatchObject({
      value: 9000,
      average: 1167,
      averageScope: "month",
    });
  });

  it("shows no value for a selected month without refuelings", () => {
    const empty = figures("totalCents", "2026-01");
    expect(empty.value).toBeNull();
    expect(empty.average).toBe(1167);
  });

  it("shows the rate of the year without a repeating average", () => {
    const year = figures("avgPricePerLiterTenthCents", null);
    expect(year.value).toBe(stats.total.avgPricePerLiterTenthCents);
    expect(year).toMatchObject({ average: null, averageScope: "year" });
  });

  it("shows the consumption of the year as a rate", () => {
    const year = figures("consumptionMlPer100Km", null);
    expect(year.value).toBe(stats.total.consumptionMlPer100Km);
    expect(year).toMatchObject({ average: null, averageScope: "year" });
  });

  it("keeps the rate of the year beside a selected month", () => {
    const selected = figures("avgPricePerLiterTenthCents", "2026-04");
    expect(selected).toMatchObject({ value: 1800, averageScope: "year" });
    expect(selected.average).toBe(stats.total.avgPricePerLiterTenthCents);
    expect(selected.value).not.toBe(selected.average);
  });

  it("shows no value for a rate of a selected month without refuelings", () => {
    const empty = figures("avgPricePerLiterTenthCents", "2026-01");
    expect(empty.value).toBeNull();
    expect(empty.average).toBe(stats.total.avgPricePerLiterTenthCents);
    expect(empty.averageScope).toBe("year");
  });

  it("scopes the average by the kind of metric: month for sums, year for rates", () => {
    const scopes = ALL_METRICS.map((metric) => figures(metric, "2026-04").averageScope);
    expect(scopes).toEqual(["month", "month", "year", "year"]);
  });

  it.each(ALL_METRICS)("shows a dash for %s in a year without refuelings", (metric) => {
    const empty = yearStats([], 10_000, 2027);
    expect(figuresOf(empty, metric, null)).toMatchObject({ value: null, average: null });
  });

  it.each(ALL_METRICS)("shows a dash for %s in an empty year that has begun", (metric) => {
    // 2026 is the current year on TODAY, so months have elapsed.
    const empty = yearStats([], 10_000, 2026);
    expect(figuresOf(empty, metric, null)).toMatchObject({ value: null, average: null });
  });

  it("shows a dash for the year and no average when the year has not begun", () => {
    const future = yearStats([], 10_000, 2027);
    expect(figuresOf(future, "totalCents", null)).toEqual({
      value: null,
      average: null,
      averageScope: "month",
    });
  });

  it("hides an average of 0 like a missing average", () => {
    // 3 km in the whole year: 0 km per month after rounding.
    const tiny = yearStats(
      [refueling({ refueledOn: "2025-03-01", odometerKm: 10_003 })],
      10_000,
      2025,
    );
    expect(figuresOf(tiny, "distanceKm", null)).toEqual({
      value: 3,
      average: null,
      averageScope: "month",
    });
  });
});

describe("yearOf", () => {
  it("reads the year of an ISO date", () => {
    expect(yearOf("2026-11-30")).toBe(2026);
  });

  it.each(["", "2026", "2026-11", "26-11-30", "2026-13-01", "2026/11/30"])(
    "throws on %j",
    (value) => {
      expect(() => yearOf(value)).toThrow("Expected YYYY-MM-DD");
    },
  );
});

describe("axisLabelHeight", () => {
  it("keeps the library default at the default font size", () => {
    expect(axisLabelHeight(16, 1)).toBe(DEFAULT_AXIS_LABEL_HEIGHT);
  });

  it("grows with the font scale and rounds up", () => {
    expect(axisLabelHeight(16, 1.3)).toBe(21);
    expect(axisLabelHeight(16, 2)).toBe(32);
  });

  it("never goes below the default, even for a font smaller than the default", () => {
    // 16 * 0.85 = 13.6, rounds up to 14, the default 18 is larger
    expect(axisLabelHeight(16, 0.85)).toBe(18);
    // a line height of 0 gives 0, the default 18 is larger
    expect(axisLabelHeight(0, 2)).toBe(18);
  });

  it("rounds up only past the default", () => {
    // 16 * 1.125 = 18 exactly, so no rounding up
    expect(axisLabelHeight(16, 1.125)).toBe(18);
    // 16 * 1.126 = 18.016, rounds up to 19
    expect(axisLabelHeight(16, 1.126)).toBe(19);
  });
});

describe("stepMonth", () => {
  const bars = barsOf("totalCents");

  it("moves to the next and previous month", () => {
    expect(stepMonth(bars, "2026-03", 1)).toBe("2026-04");
    expect(stepMonth(bars, "2026-03", -1)).toBe("2026-02");
  });

  it("stays at the first and last month", () => {
    expect(stepMonth(bars, "2026-12", 1)).toBe("2026-12");
    expect(stepMonth(bars, "2026-01", -1)).toBe("2026-01");
  });

  it("starts at the first month on increment and at the last on decrement", () => {
    expect(stepMonth(bars, null, 1)).toBe("2026-01");
    expect(stepMonth(bars, null, -1)).toBe("2026-12");
  });

  it("keeps the selection when there are no bars", () => {
    expect(stepMonth([], null, 1)).toBeNull();
    expect(stepMonth([], "2026-03", -1)).toBe("2026-03");
  });
});

describe("toggleMonth", () => {
  it("selects a tapped month", () => {
    expect(toggleMonth(null, "2026-03")).toBe("2026-03");
    expect(toggleMonth("2026-02", "2026-03")).toBe("2026-03");
  });

  it("clears the selection when the selected month is tapped again", () => {
    expect(toggleMonth("2026-03", "2026-03")).toBeNull();
  });
});

describe("barBorder", () => {
  it("outlines the highest month with 1 dp as a peak", () => {
    expect(barBorder("highest", false)).toEqual({ width: 1, emphasis: "peak" });
  });

  it("outlines the selected month with 2 dp", () => {
    expect(barBorder(null, true)).toEqual({ width: 2, emphasis: "selected" });
    expect(barBorder("lowest", true)).toEqual({ width: 2, emphasis: "selected" });
  });

  it("lets the selection win on the highest month", () => {
    expect(barBorder("highest", true)).toEqual({ width: 2, emphasis: "selected" });
  });

  it("gives other bars no border", () => {
    expect(barBorder(null, false).width).toBe(0);
    expect(barBorder("lowest", false).width).toBe(0);
  });
});

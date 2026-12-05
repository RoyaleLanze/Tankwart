import { refueling } from "../__fixtures__/statsFixture";
import {
  axisLabelHeight,
  chartBars,
  DEFAULT_AXIS_LABEL_HEIGHT,
  headerFigures,
  yearOf,
} from "./yearChart";
import { summarizeMetric, yearStats, type YearMetric } from "./yearStats";

const TODAY = "2026-12-01";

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
  const figures = (metric: YearMetric, month: string | null) =>
    headerFigures(
      summarizeMetric(stats, metric, TODAY),
      metric,
      stats.months.find((entry) => entry.month === month) ?? null,
    );

  it("shows the sum of the year and the average per month for spending", () => {
    expect(figures("totalCents", null)).toEqual({
      value: 14_000,
      average: Math.round(14_000 / 12),
      averageScope: "month",
    });
  });

  it("shows the value of the selected month next to the average", () => {
    expect(figures("totalCents", "2026-04")).toMatchObject({ value: 9000, average: 1167 });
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

  it("keeps the rate of the year beside a selected month", () => {
    const selected = figures("avgPricePerLiterTenthCents", "2026-04");
    expect(selected.value).toBe(1800);
    expect(selected.average).toBe(stats.total.avgPricePerLiterTenthCents);
    expect(selected.value).not.toBe(selected.average);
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

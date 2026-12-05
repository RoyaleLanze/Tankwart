import type { RefuelingConsumption } from "@/features/refuelings/logic/consumption";
import type { ConsumptionInsight } from "@/features/refuelings/logic/consumptionTrend";
import { i18n } from "@/lib/i18n";

import { rowDetails } from "./rowDetails";

const t = i18n.t.bind(i18n);

const INTERVAL: RefuelingConsumption = {
  kind: "interval",
  mlPer100Km: 6400,
  volumeMl: 42500,
  distanceKm: 664,
};

const BETTER: ConsumptionInsight = { trend: "better", isBest: false, averageMlPer100Km: 7000 };

describe("rowDetails", () => {
  it("has nothing to say without a consumption and without a bargain", () => {
    expect(rowDetails(undefined, undefined, false, t)).toEqual({
      isPartial: false,
      isBargain: false,
      consumption: null,
      spoken: [],
    });
  });

  it("has nothing to say on the first full refueling", () => {
    expect(rowDetails({ kind: "start" }, undefined, false, t).consumption).toBeNull();
  });

  it.each([
    ["better", "arrow-down", "success"],
    ["worse", "arrow-up", "warning"],
    ["equal", "equal", "neutral"],
  ] as const)("shows trend %s as arrow %s", (trend, icon, tone) => {
    const { consumption } = rowDetails(
      INTERVAL,
      { trend, isBest: false, averageMlPer100Km: 7000 },
      false,
      t,
    );

    expect(consumption).toMatchObject({ icon, tone, isBest: false });
    expect(consumption?.text).toMatch(/6,4.*100.*km/);
  });

  it("shows a neutral speedometer without an insight", () => {
    const { consumption, spoken } = rowDetails(INTERVAL, undefined, false, t);

    expect(consumption).toMatchObject({ icon: "speedometer", tone: "neutral", isBest: false });
    expect(spoken).toEqual(["6,4 Liter pro 100 Kilometer"]);
  });

  it("marks the best consumption and speaks trend, best value and bargain in order", () => {
    const details = rowDetails(INTERVAL, { ...BETTER, isBest: true }, true, t);

    expect(details.consumption?.isBest).toBe(true);
    expect(details.spoken).toEqual([
      "6,4 Liter pro 100 Kilometer",
      "besser als im Schnitt",
      "Bester Verbrauch",
      "Schnäppchen",
    ]);
  });

  it("flags a partial refueling instead of a consumption", () => {
    const details = rowDetails({ kind: "partial" }, BETTER, false, t);

    expect(details).toMatchObject({ isPartial: true, consumption: null });
    expect(details.spoken).toEqual(["Teilbetankung"]);
  });

  it("shows a refueling that is not counted as neutral text", () => {
    const details = rowDetails({ kind: "notCounted" }, BETTER, false, t);

    expect(details.consumption).toMatchObject({ text: "nicht gewertet", tone: "neutral" });
    expect(details.spoken).toEqual(["nicht gewertet"]);
  });

  it("flags a bargain on a row without consumption", () => {
    const details = rowDetails({ kind: "start" }, undefined, true, t);

    expect(details).toMatchObject({ isBargain: true, consumption: null, spoken: ["Schnäppchen"] });
  });
});

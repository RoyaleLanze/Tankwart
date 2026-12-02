import { refueling } from "../__fixtures__/statsFixture";
import { compareMonths } from "./monthComparison";
import { savingsView } from "./savingsView";

const INITIAL_KM = 9_500;
const history = [
  refueling({ refueledOn: "2026-10-05", pricePerLiterTenthCents: 1_800, totalCents: 7_200 }),
  refueling({ refueledOn: "2026-11-05", pricePerLiterTenthCents: 1_700, totalCents: 6_800 }),
];
const viewOf = (months: { base: string; current: string }) =>
  savingsView(compareMonths(history, INITIAL_KM, months).savingsCents);

describe("savingsView", () => {
  it("shows savings with a down arrow and the amount when cheaper", () => {
    expect(savingsView(1)).toEqual({
      titleKey: "comparison.savings",
      textKey: "comparison.savingsGained",
      icon: "arrow-down",
      amountCents: 1,
    });
  });

  it("shows extra cost with an up arrow and the absolute amount when more expensive", () => {
    expect(savingsView(-250)).toEqual({
      titleKey: "comparison.extraCost",
      textKey: "comparison.savingsLost",
      icon: "arrow-up",
      amountCents: 250,
    });
  });

  it("hides amount and arrow at exactly zero", () => {
    expect(savingsView(0)).toEqual({
      titleKey: "comparison.savings",
      textKey: "comparison.savingsSame",
      icon: null,
      amountCents: null,
    });
  });

  it("shows the absolute amount for the smallest loss", () => {
    expect(savingsView(-1).amountCents).toBe(1);
  });

  it("treats a negative zero like zero", () => {
    expect(savingsView(-0).amountCents).toBeNull();
  });

  it("hides amount and arrow and names the missing data when unknown", () => {
    expect(savingsView(null)).toEqual({
      titleKey: "comparison.savings",
      textKey: "comparison.savingsUnknown",
      icon: null,
      amountCents: null,
    });
  });

  describe("with the result of compareMonths", () => {
    it("shows no difference when a month is compared with itself", () => {
      expect(viewOf({ base: "2026-11", current: "2026-11" }).textKey).toBe(
        "comparison.savingsSame",
      );
    });

    it("shows the hint when a month has no refueling", () => {
      expect(viewOf({ base: "2026-09", current: "2026-11" }).textKey).toBe(
        "comparison.savingsUnknown",
      );
    });

    it("shows extra cost with the absolute amount when the months are swapped", () => {
      // (1,70 − 1,80) × 40 L = −400 cents
      expect(viewOf({ base: "2026-11", current: "2026-10" })).toMatchObject({
        titleKey: "comparison.extraCost",
        amountCents: 400,
      });
    });
  });
});

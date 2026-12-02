import { savingsView } from "./savingsView";

describe("savingsView", () => {
  it("shows savings with a down arrow and the amount when cheaper", () => {
    expect(savingsView(1)).toEqual({
      titleKey: "comparison.savings",
      textKey: "comparison.savingsGained",
      icon: "arrow-down",
      showAmount: true,
    });
  });

  it("shows extra cost with an up arrow and the amount when more expensive", () => {
    expect(savingsView(-1)).toEqual({
      titleKey: "comparison.extraCost",
      textKey: "comparison.savingsLost",
      icon: "arrow-up",
      showAmount: true,
    });
  });

  it("hides amount and arrow at exactly zero", () => {
    expect(savingsView(0)).toEqual({
      titleKey: "comparison.savings",
      textKey: "comparison.savingsSame",
      icon: null,
      showAmount: false,
    });
  });

  it("treats a negative zero like zero", () => {
    expect(savingsView(-0).showAmount).toBe(false);
  });

  it("hides amount and arrow and names the missing data when unknown", () => {
    expect(savingsView(null)).toEqual({
      titleKey: "comparison.savings",
      textKey: "comparison.savingsUnknown",
      icon: null,
      showAmount: false,
    });
  });
});

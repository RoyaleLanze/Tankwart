import { i18n } from "@/lib/i18n";

import { manufacturerComparisonView } from "./manufacturerComparisonView";

const t = i18n.t.bind(i18n);
// Units as the central format joins them: no-break space, word joiner before "100".
const PER_100_KM = "L/⁠100 km";

describe("manufacturerComparisonView", () => {
  it("points up and says how much more", () => {
    expect(manufacturerComparisonView({ kind: "above", differenceMl: 600 }, t)).toEqual({
      icon: "arrow-up",
      amount: `0,6 ${PER_100_KM}`,
      label: "über Hersteller",
      spokenText: "0,6 Liter pro 100 Kilometer über Herstellerangabe",
    });
  });

  it("points down and says how much less", () => {
    expect(manufacturerComparisonView({ kind: "below", differenceMl: 400 }, t)).toEqual({
      icon: "arrow-down",
      amount: `0,4 ${PER_100_KM}`,
      label: "unter Hersteller",
      spokenText: "0,4 Liter pro 100 Kilometer unter Herstellerangabe",
    });
  });

  it("names no amount when the average matches", () => {
    expect(manufacturerComparisonView({ kind: "equal", differenceMl: 50 }, t)).toEqual({
      icon: "equal",
      amount: null,
      label: "wie Hersteller",
      spokenText: "Entspricht der Herstellerangabe",
    });
  });

  it("rounds the amount to one decimal", () => {
    expect(manufacturerComparisonView({ kind: "above", differenceMl: 101 }, t).amount).toBe(
      `0,1 ${PER_100_KM}`,
    );
    expect(manufacturerComparisonView({ kind: "above", differenceMl: 1000 }, t).amount).toBe(
      `1,0 ${PER_100_KM}`,
    );
  });

  describe("in English", () => {
    beforeAll(() => i18n.changeLanguage("en"));
    afterAll(() => i18n.changeLanguage("de"));

    it("uses British wording and decimal point", () => {
      expect(manufacturerComparisonView({ kind: "above", differenceMl: 600 }, t)).toEqual({
        icon: "arrow-up",
        amount: `0.6 ${PER_100_KM}`,
        label: "above manufacturer",
        spokenText: "0.6 litres per 100 kilometres above manufacturer figure",
      });
    });
  });
});

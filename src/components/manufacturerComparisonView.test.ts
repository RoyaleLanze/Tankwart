import { i18n } from "@/lib/i18n";

import { manufacturerComparisonView } from "./manufacturerComparisonView";

const t = i18n.t.bind(i18n);
// Unit as the central format joins it: no-break spaces, word joiner before "100".
const PER_100_KM = "\u00a0L/\u2060100\u00a0km";

describe("manufacturerComparisonView", () => {
  it("points up and says how much more", () => {
    expect(manufacturerComparisonView({ kind: "above", differenceMl: 600 }, t)).toEqual({
      icon: "arrow-up",
      text: `Ø-Verbrauch 0,6${PER_100_KM} über Herstellerangabe`,
      spokenText: "Durchschnittsverbrauch 0,6 Liter pro 100 Kilometer über Herstellerangabe",
    });
  });

  it("points down and says how much less", () => {
    expect(manufacturerComparisonView({ kind: "below", differenceMl: 400 }, t)).toEqual({
      icon: "arrow-down",
      text: `Ø-Verbrauch 0,4${PER_100_KM} unter Herstellerangabe`,
      spokenText: "Durchschnittsverbrauch 0,4 Liter pro 100 Kilometer unter Herstellerangabe",
    });
  });

  it("names no amount when the average matches", () => {
    expect(manufacturerComparisonView({ kind: "equal", differenceMl: 50 }, t)).toEqual({
      icon: "equal",
      text: "Ø-Verbrauch entspricht der Herstellerangabe",
      spokenText: "Durchschnittsverbrauch entspricht der Herstellerangabe",
    });
  });

  it("rounds the amount to one decimal", () => {
    expect(manufacturerComparisonView({ kind: "above", differenceMl: 101 }, t).text).toContain(
      `0,1${PER_100_KM}`,
    );
    expect(manufacturerComparisonView({ kind: "above", differenceMl: 1000 }, t).text).toContain(
      `1,0${PER_100_KM}`,
    );
  });

  it("groups thousands of a very large difference (1.000.000 ml per 100 km)", () => {
    const view = manufacturerComparisonView({ kind: "above", differenceMl: 1_000_000 }, t);
    expect(view.text).toContain(`1.000,0${PER_100_KM}`);
    expect(view.spokenText).toContain("1.000,0 Liter pro 100 Kilometer");
  });

  describe("in English", () => {
    beforeAll(() => i18n.changeLanguage("en"));
    afterAll(() => i18n.changeLanguage("de"));

    it("uses British wording and decimal point", () => {
      expect(manufacturerComparisonView({ kind: "above", differenceMl: 600 }, t)).toEqual({
        icon: "arrow-up",
        text: `Avg. consumption 0.6${PER_100_KM} above manufacturer figure`,
        spokenText: "Average consumption 0.6 litres per 100 kilometres above manufacturer figure",
      });
    });
  });
});

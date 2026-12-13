import { i18n } from "@/lib/i18n";

import { manufacturerComparisonView } from "./manufacturerComparisonView";

const t = i18n.t.bind(i18n);

describe("manufacturerComparisonView", () => {
  it("points up and says how much more", () => {
    const view = manufacturerComparisonView({ kind: "above", differenceMl: 600 }, t);
    expect(view.icon).toBe("arrow-up");
    expect(view.text).toMatch(/^0,6.L über Hersteller.angabe$/);
    expect(view.spokenText).toBe("0,6 Liter über Herstellerangabe");
  });

  it("points down and says how much less", () => {
    const view = manufacturerComparisonView({ kind: "below", differenceMl: 400 }, t);
    expect(view.icon).toBe("arrow-down");
    expect(view.text).toMatch(/^0,4.L unter Hersteller.angabe$/);
  });

  it("names no amount when the average matches", () => {
    const view = manufacturerComparisonView({ kind: "equal", differenceMl: 50 }, t);
    expect(view.icon).toBe("equal");
    expect(view.text).toBe("Entspricht der Hersteller\u00ADangabe");
    expect(view.spokenText).toBe("Entspricht der Herstellerangabe");
  });
});

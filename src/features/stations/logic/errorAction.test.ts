import { stationsErrorAction } from "./errorAction";
import { PRICES_ERROR_CODES, type StationsErrorCode } from "./pricesErrors";

const ALL_CODES: StationsErrorCode[] = [...PRICES_ERROR_CODES, "network", "unknown"];

describe("stationsErrorAction", () => {
  it("sends outsideGermany to the place field", () => {
    expect(stationsErrorAction("outsideGermany")).toBe("focusPlace");
  });

  it("keeps retry as the main button for unauthorized and adds signing out", () => {
    expect(stationsErrorAction("unauthorized")).toBe("retryWithSignOut");
  });

  it("keeps retry for every other code, including the app's own", () => {
    const others = ALL_CODES.filter((code) => code !== "outsideGermany" && code !== "unauthorized");
    expect(others).toContain("network");
    expect(others).toContain("unknown");
    for (const code of others) expect(stationsErrorAction(code)).toBe("retry");
  });
});

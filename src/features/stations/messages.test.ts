import { PRICES_ERROR_CODES, type StationsErrorCode } from "./logic/pricesErrors";
import { stationsErrorText, suggestionHintText } from "./messages";

const ALL_CODES: StationsErrorCode[] = [...PRICES_ERROR_CODES, "network", "unknown"];

describe("stationsErrorText", () => {
  it.each(ALL_CODES)("has a German sentence for %s", (code) => {
    const text = stationsErrorText(code);
    expect(text).toMatch(/^[A-ZÄÖÜ].*\.$/);
    expect(text).not.toContain(code);
  });

  it("tells the user what to do when offline or over the limit", () => {
    expect(stationsErrorText("network")).toContain("Internetverbindung");
    expect(stationsErrorText("rateLimited")).toContain("Warte eine Minute");
    expect(stationsErrorText("outsideGermany")).toContain("Deutschland");
  });

  it("does not reveal setup details like the API key", () => {
    expect(stationsErrorText("missingApiKey")).toBe(stationsErrorText("unknown"));
  });
});

describe("suggestionHintText", () => {
  it("names the 2 km radius when no station is near", () => {
    expect(suggestionHintText({ kind: "none" })).toContain("2 km");
  });

  it("uses the price error text for a failed request", () => {
    expect(suggestionHintText({ kind: "error", code: "rateLimited" })).toBe(
      stationsErrorText("rateLimited"),
    );
  });

  it("sends a permanently denied permission to the settings", () => {
    const denied = (canAskAgain: boolean) =>
      suggestionHintText({ kind: "location", problem: { kind: "denied", canAskAgain } });
    expect(denied(false)).toContain("Einstellungen");
    expect(denied(true)).not.toBe(denied(false));
  });

  it.each(["unavailable", "permissionError"] as const)("has a text for %s", (kind) => {
    expect(suggestionHintText({ kind: "location", problem: { kind } })).toMatch(/\.$/);
  });
});

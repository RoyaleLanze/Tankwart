import {
  DEFAULT_SAVINGS_SETTINGS,
  parseSavingsSettings,
  serializeSavingsSettings,
} from "./savingsSettings";

describe("parseSavingsSettings", () => {
  it("defaults to 80 % of the tank with the detour counted (M10)", () => {
    expect(DEFAULT_SAVINGS_SETTINGS).toEqual({ tankSharePercent: 80, detourSetting: "on" });
    expect(parseSavingsSettings(null)).toEqual(DEFAULT_SAVINGS_SETTINGS);
  });

  it("reads back what was serialized", () => {
    const settings = { tankSharePercent: 25, detourSetting: "off" } as const;
    expect(parseSavingsSettings(serializeSavingsSettings(settings))).toEqual(settings);
  });

  it.each(["", "not json", "null", "42", "[]", '"text"'])("falls back for %j", (raw) => {
    expect(parseSavingsSettings(raw)).toEqual(DEFAULT_SAVINGS_SETTINGS);
  });

  it("falls back per field when a value is not one of the choices", () => {
    expect(parseSavingsSettings('{"tankSharePercent":60,"detourSetting":"off"}')).toEqual({
      tankSharePercent: 80,
      detourSetting: "off",
    });
    expect(parseSavingsSettings('{"tankSharePercent":50,"detourSetting":true}')).toEqual({
      tankSharePercent: 50,
      detourSetting: "on",
    });
    expect(parseSavingsSettings('{"tankSharePercent":"50"}').tankSharePercent).toBe(80);
  });
});

import { TANK_SHARE_OPTIONS_PERCENT } from "./cheapestStation";
import {
  DEFAULT_SAVINGS_SETTINGS,
  parseSavingsSettings,
  serializeSavingsSettings,
} from "./savingsSettings";

describe("serializeSavingsSettings", () => {
  it("writes exactly the two fields as JSON, the contract of the stored value", () => {
    expect(serializeSavingsSettings({ tankSharePercent: 80, detourSetting: "on" })).toBe(
      '{"tankSharePercent":80,"detourSetting":"on"}',
    );
  });
});

describe("parseSavingsSettings", () => {
  it("defaults to 80 % of the tank with the detour counted (M10)", () => {
    expect(DEFAULT_SAVINGS_SETTINGS).toEqual({ tankSharePercent: 80, detourSetting: "on" });
    expect(parseSavingsSettings(null)).toEqual(DEFAULT_SAVINGS_SETTINGS);
  });

  it("reads back what was serialized", () => {
    const settings = { tankSharePercent: 25, detourSetting: "off" } as const;
    expect(parseSavingsSettings(serializeSavingsSettings(settings))).toEqual(settings);
  });

  it.each(
    TANK_SHARE_OPTIONS_PERCENT.flatMap(
      (share) =>
        [
          [share, "on"],
          [share, "off"],
        ] as const,
    ),
  )("reads back the combination %i %% and detour %s", (tankSharePercent, detourSetting) => {
    const settings = { tankSharePercent, detourSetting } as const;
    expect(parseSavingsSettings(serializeSavingsSettings(settings))).toEqual(settings);
  });

  it("ignores unknown extra fields", () => {
    const raw = '{"tankSharePercent":50,"detourSetting":"off","theme":"dark","legacy":1}';
    expect(parseSavingsSettings(raw)).toEqual({ tankSharePercent: 50, detourSetting: "off" });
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
    expect(parseSavingsSettings('{"tankSharePercent":50,"detourSetting":"maybe"}')).toEqual({
      tankSharePercent: 50,
      detourSetting: "on",
    });
  });

  it("falls back for a missing field", () => {
    expect(parseSavingsSettings('{"detourSetting":"off"}')).toEqual({
      tankSharePercent: 80,
      detourSetting: "off",
    });
  });

  it.each([0, -25, 100.5, null])("falls back for the invalid share %j", (share) => {
    const raw = JSON.stringify({ tankSharePercent: share, detourSetting: "off" });
    expect(parseSavingsSettings(raw).tankSharePercent).toBe(80);
  });
});

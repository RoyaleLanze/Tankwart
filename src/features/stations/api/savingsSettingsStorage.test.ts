import { DEFAULT_SAVINGS_SETTINGS } from "../logic/savingsSettings";
import {
  loadSavingsSettings,
  SAVINGS_SETTINGS_KEY,
  saveSavingsSettings,
} from "./savingsSettingsStorage";

const store = new Map<string, string>();
const storage = {
  getItem: jest.fn((key: string) => store.get(key) ?? null),
  setItem: jest.fn((key: string, value: string) => void store.set(key, value)),
};
const fail = () => {
  throw new Error("broken");
};

let warn: jest.SpyInstance;
beforeEach(() => {
  store.clear();
  jest.clearAllMocks();
  warn = jest.spyOn(console, "warn").mockImplementation(() => {});
  Object.defineProperty(globalThis, "localStorage", { value: storage, configurable: true });
});
afterEach(() => warn.mockRestore());

describe("savingsSettingsStorage", () => {
  it("gives the defaults when nothing is stored", () => {
    expect(loadSavingsSettings()).toEqual(DEFAULT_SAVINGS_SETTINGS);
    expect(warn).not.toHaveBeenCalled();
  });

  it("gives back what was saved", () => {
    saveSavingsSettings({ tankSharePercent: 25, detourSetting: "off" });
    expect(loadSavingsSettings()).toEqual({ tankSharePercent: 25, detourSetting: "off" });
    expect(storage.setItem).toHaveBeenCalledWith(SAVINGS_SETTINGS_KEY, expect.any(String));
  });

  it("gives the defaults and does not throw if reading fails", () => {
    storage.getItem.mockImplementationOnce(fail);
    expect(loadSavingsSettings()).toEqual(DEFAULT_SAVINGS_SETTINGS);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("only logs if writing fails", () => {
    storage.setItem.mockImplementationOnce(fail);
    expect(() => saveSavingsSettings({ tankSharePercent: 50, detourSetting: "on" })).not.toThrow();
    expect(warn).toHaveBeenCalledTimes(1);
  });
});

import { createDraft } from "../logic/draft";
import type { RefuelingFormValues } from "../logic/formValues";
import { clearAllDrafts, clearDraft, DRAFT_KEY_PREFIX, loadDraft, saveDraft } from "./draftStorage";

const values = (volumeLiters: string): RefuelingFormValues => ({
  refueledOn: "",
  volumeLiters,
  pricePerLiter: "",
  totalEuros: "",
  odometerKm: "",
  stationId: null,
  stationName: "",
  stationAddress: "",
  isFullTank: true,
  previousMissed: false,
  note: "",
});

const store = new Map<string, string>();
const storage = {
  getItem: jest.fn((key: string) => store.get(key) ?? null),
  setItem: jest.fn((key: string, value: string) => void store.set(key, value)),
  removeItem: jest.fn((key: string) => void store.delete(key)),
  get length() {
    return store.size;
  },
  key: jest.fn((index: number) => [...store.keys()][index] ?? null),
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

describe("draftStorage", () => {
  it("keeps a draft per user and vehicle; clearing one leaves the others", () => {
    const combos = [
      ["u1", "v1"],
      ["u1", "v2"],
      ["u2", "v1"],
    ] as const;
    combos.forEach(([user, vehicle], i) => saveDraft(user, vehicle, createDraft(values(`${i}`))));
    combos.forEach(([user, vehicle], i) => {
      expect(loadDraft(user, vehicle)?.values.volumeLiters).toBe(`${i}`);
    });
    expect(store.has(`${DRAFT_KEY_PREFIX}u1:v1`)).toBe(true);
    clearDraft("u1", "v1");
    expect(loadDraft("u1", "v1")).toBeNull();
    expect(loadDraft("u1", "v2")).not.toBeNull();
    expect(loadDraft("u2", "v1")).not.toBeNull();
  });

  it("clears the drafts of all users and leaves other keys alone", () => {
    saveDraft("u1", "v1", createDraft(values("1")));
    saveDraft("u1", "v2", createDraft(values("2")));
    saveDraft("u2", "v1", createDraft(values("3")));
    store.set("sb-session", "keep");
    clearAllDrafts();
    expect([...store.keys()]).toEqual(["sb-session"]);
  });

  it("warns instead of throwing when clearing all drafts fails", () => {
    storage.key.mockImplementationOnce(fail);
    store.set(`${DRAFT_KEY_PREFIX}u1:v1`, "x");
    expect(() => clearAllDrafts()).not.toThrow();
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("returns null for a damaged stored value", () => {
    store.set(`${DRAFT_KEY_PREFIX}u1:v1`, "{oops");
    expect(loadDraft("u1", "v1")).toBeNull();
  });

  it.each([
    ["getItem", () => loadDraft("u1", "v1"), null],
    ["setItem", () => saveDraft("u1", "v1", createDraft(values("1"))), false],
    ["removeItem", () => clearDraft("u1", "v1"), undefined],
  ] as const)("returns %s's fallback and warns when it fails", (method, run, fallback) => {
    storage[method].mockImplementationOnce(fail);
    expect(run()).toBe(fallback);
    expect(warn).toHaveBeenCalledTimes(1);
  });
});

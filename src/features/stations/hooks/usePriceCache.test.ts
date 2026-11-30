import { loadPriceCache, savePriceCache } from "../api/priceCacheStorage";
import type { SearchOrigin, Station, StationList } from "../types";
import { usePriceCache } from "./usePriceCache";

jest.mock("../api/priceCacheStorage", () => ({
  loadPriceCache: jest.fn(),
  savePriceCache: jest.fn(),
}));
jest.mock("@/features/auth/hooks/sessionContext", () => ({ useUserId: () => "u1" }));
// Outside a component effects and memos cannot run: run them directly.
jest.mock("react", () => ({
  ...jest.requireActual("react"),
  useEffect: (callback: () => void) => callback(),
  useMemo: (factory: () => unknown) => factory(),
}));

const station: Station = {
  id: "s1",
  name: "Aral",
  brand: null,
  street: null,
  houseNumber: null,
  place: null,
  isOpen: true,
  distanceMeters: 500,
  pricesTenthCents: { e5: 1799, e10: null, diesel: null },
};
const list: StationList = { stations: [station], fetchedAt: new Date(0) };
const origin: SearchOrigin = { placeLabel: "Dortmund", radiusKm: 10 };

afterEach(() => jest.clearAllMocks());

describe("usePriceCache", () => {
  it.each([
    ["a place", origin],
    ["the device", { placeLabel: null, radiusKm: 5 } as SearchOrigin],
  ])("stores a loaded list with the origin of %s", (_name, searchOrigin) => {
    usePriceCache(list, searchOrigin, false);
    expect(savePriceCache).toHaveBeenCalledWith("u1", { list, origin: searchOrigin });
  });

  it.each([
    ["an empty list", { ...list, stations: [] }],
    ["no list", undefined],
  ])("stores nothing for %s", (_name, fresh) => {
    usePriceCache(fresh, origin, false);
    expect(savePriceCache).not.toHaveBeenCalled();
  });

  it("reads the stored list only after a failed search", () => {
    const stored = { list, origin };
    jest.mocked(loadPriceCache).mockReturnValue(stored);
    expect(usePriceCache(undefined, origin, false)).toBeNull();
    expect(loadPriceCache).not.toHaveBeenCalled();
    expect(usePriceCache(undefined, origin, true)).toBe(stored);
    expect(loadPriceCache).toHaveBeenCalledWith("u1");
  });
});

import { STATIONS_KEY, stationsKey } from "./useStations";

// The api module creates the Supabase client on import; stationsKey does not need it.
jest.mock("../api/stationsApi", () => ({ searchStations: jest.fn() }));

const POSITION = { lat: 51.5136, lng: 7.4653 };

describe("stationsKey", () => {
  it("is the bare prefix without a search", () => {
    expect(stationsKey(null)).toEqual(STATIONS_KEY);
  });

  it("is equal for the same position and radius", () => {
    const first = stationsKey({ position: { ...POSITION }, radiusKm: 5 });
    const second = stationsKey({ position: { ...POSITION }, radiusKm: 5 });
    expect(first).toEqual(second);
  });

  it.each([
    ["radius", { position: POSITION, radiusKm: 10 as const }],
    ["latitude", { position: { lat: 51.6, lng: POSITION.lng }, radiusKm: 5 as const }],
    ["longitude", { position: { lat: POSITION.lat, lng: 7.5 }, radiusKm: 5 as const }],
  ])("differs when the %s differs", (_name, other) => {
    expect(stationsKey(other)).not.toEqual(stationsKey({ position: POSITION, radiusKm: 5 }));
  });

  it("starts every key with the stations prefix", () => {
    const key = stationsKey({ position: POSITION, radiusKm: 5 });
    expect(key.slice(0, STATIONS_KEY.length)).toEqual(STATIONS_KEY);
  });
});

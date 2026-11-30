import { parseStationDetail } from "./pricesResponse";

const FETCHED_AT = "2026-11-30T09:52:00.000Z";

/** The detail answer of the prices function: one station with opening times, no distance. */
function detailBody(overrides: Record<string, unknown> = {}) {
  return {
    station: {
      id: "00000000-0000-4000-8000-000000000001",
      name: "Mock Tankstelle Nord",
      brand: "ARAL",
      street: "Hauptstraße",
      houseNumber: "1",
      postCode: 70173,
      place: "Stuttgart",
      lat: 48.78,
      lng: 9.18,
      e5: 1.789,
      e10: 1.729,
      diesel: 1.659,
      isOpen: true,
      openingTimes: [{ text: "Mo-Fr", start: "06:00:00", end: "22:00:00" }],
      overrideOpeningTimes: [],
      wholeDay: false,
      ...overrides,
    },
    fetchedAt: FETCHED_AT,
  };
}

describe("parseStationDetail", () => {
  it("maps the station with prices, opening times and fetch time", () => {
    expect(parseStationDetail(detailBody())).toEqual({
      id: "00000000-0000-4000-8000-000000000001",
      name: "Mock Tankstelle Nord",
      brand: "ARAL",
      street: "Hauptstraße",
      houseNumber: "1",
      place: "Stuttgart",
      isOpen: true,
      pricesTenthCents: { e5: 1789, e10: 1729, diesel: 1659 },
      openingTimes: [{ text: "Mo-Fr", start: "06:00:00", end: "22:00:00" }],
      wholeDay: false,
      fetchedAt: new Date(FETCHED_AT),
    });
  });

  it("treats a missing price as null", () => {
    const { pricesTenthCents } = parseStationDetail(detailBody({ e10: false, diesel: null }));
    expect(pricesTenthCents).toEqual({ e5: 1789, e10: null, diesel: null });
  });

  it("skips a malformed opening time and keeps the others", () => {
    const openingTimes = [
      { text: "Mo", start: "06:00:00", end: "22:00:00" },
      { text: "Di", start: "early", end: "22:00:00" },
      "garbage",
    ];
    expect(parseStationDetail(detailBody({ openingTimes })).openingTimes).toEqual([
      { text: "Mo", start: "06:00:00", end: "22:00:00" },
    ]);
  });

  it("defaults to no times and not around the clock if the fields are missing", () => {
    const { openingTimes: _times, wholeDay: _whole, ...station } = detailBody().station;
    const detail = parseStationDetail({ station, fetchedAt: FETCHED_AT });
    expect(detail.openingTimes).toEqual([]);
    expect(detail.wholeDay).toBe(false);
  });

  it("reads wholeDay", () => {
    const detail = parseStationDetail(detailBody({ wholeDay: true, openingTimes: [] }));
    expect(detail.wholeDay).toBe(true);
  });

  it.each([
    ["no station", { fetchedAt: FETCHED_AT }],
    ["a station without a name", { station: { id: "x" }, fetchedAt: FETCHED_AT }],
    ["no fetch time", { station: detailBody().station }],
    ["a string", "not json"],
  ])("throws for %s", (_name, body) => {
    expect(() => parseStationDetail(body)).toThrow();
  });
});

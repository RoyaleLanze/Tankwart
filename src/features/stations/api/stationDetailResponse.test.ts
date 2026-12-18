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
      overrides: [],
      wholeDay: false,
      ...overrides,
    },
    fetchedAt: FETCHED_AT,
  };
}

describe("parseStationDetail overrides", () => {
  const ENTRY = "13.04.2017, 15:00:00 - 13.11.2017, 15:00:00: geschlossen";

  it("passes the strings through", () => {
    expect(parseStationDetail(detailBody({ overrides: [ENTRY] })).overrides).toEqual([ENTRY]);
  });

  it("treats missing and null as empty", () => {
    const { overrides: _omitted, ...withoutOverrides } = detailBody().station;
    expect(parseStationDetail({ ...detailBody(), station: withoutOverrides }).overrides).toEqual(
      [],
    );
    expect(parseStationDetail(detailBody({ overrides: null })).overrides).toEqual([]);
  });

  it("skips elements that are not strings", () => {
    const body = detailBody({ overrides: [ENTRY, 5, null, { a: 1 }] });
    expect(parseStationDetail(body).overrides).toEqual([ENTRY]);
  });
});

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
      coordinates: { lat: 48.78, lng: 9.18 },
      pricesTenthCents: { e5: 1789, e10: 1729, diesel: 1659 },
      openingTimes: [{ text: "Mo-Fr", start: "06:00:00", end: "22:00:00" }],
      overrides: [],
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

  it("treats null openingTimes and wholeDay like missing ones", () => {
    const detail = parseStationDetail(detailBody({ openingTimes: null, wholeDay: null }));
    expect(detail.openingTimes).toEqual([]);
    expect(detail.wholeDay).toBe(false);
  });

  it("skips opening times with an invalid or missing time", () => {
    const valid = { text: "Mo", start: "06:00:00", end: "22:00:00" };
    const openingTimes = [
      valid,
      { text: "Di", start: "99:99", end: "22:00:00" },
      { text: "Mi", start: "6:00", end: "22:00" },
      { text: "Do", start: "06:00:00", end: "24:01" },
      { text: "Fr", start: "06:60", end: "22:00" },
      { text: "Sa", start: "06:00:00" },
    ];
    expect(parseStationDetail(detailBody({ openingTimes })).openingTimes).toEqual([valid]);
  });

  it.each(["00:00", "23:59", "23:59:59", "24:00", "24:00:00"])("accepts the time %s", (time) => {
    const openingTimes = [{ text: "Mo", start: "00:00", end: time }];
    expect(parseStationDetail(detailBody({ openingTimes })).openingTimes).toHaveLength(1);
  });

  it("rejects a station without isOpen: the open state is required", () => {
    const { isOpen: _isOpen, ...station } = detailBody().station;
    expect(() => parseStationDetail({ station, fetchedAt: FETCHED_AT })).toThrow();
  });

  it.each([
    ["out of range", 91],
    ["not a number", "48.78"],
  ])("rejects a station whose latitude is %s", (_name, lat) => {
    expect(() => parseStationDetail(detailBody({ lat }))).toThrow();
  });

  it.each([
    ["latitude", { lat: undefined }],
    ["longitude", { lng: null }],
    ["both coordinates", { lat: null, lng: undefined }],
  ])("keeps the detail without a route position if the %s is missing", (_name, missing) => {
    const detail = parseStationDetail(detailBody(missing));
    expect(detail.coordinates).toBeNull();
    expect(detail.name).toBe("Mock Tankstelle Nord");
  });

  it.each(["id", "name"])("rejects a station without the required field %s", (field) => {
    const station: Record<string, unknown> = { ...detailBody().station };
    delete station[field];
    expect(() => parseStationDetail({ station, fetchedAt: FETCHED_AT })).toThrow();
  });

  it("keeps a closed station as closed", () => {
    expect(parseStationDetail(detailBody({ isOpen: false })).isOpen).toBe(false);
  });

  it("turns empty and blank address texts into null", () => {
    const detail = parseStationDetail(
      detailBody({ brand: "", street: "   ", houseNumber: null, place: undefined }),
    );
    expect([detail.brand, detail.street, detail.houseNumber, detail.place]).toEqual([
      null,
      null,
      null,
      null,
    ]);
  });

  it("trims the address texts and the days text of an opening time", () => {
    const openingTimes = [{ text: "  Mo-Fr ", start: "06:00:00", end: "22:00:00" }];
    const detail = parseStationDetail(detailBody({ place: " Stuttgart ", openingTimes }));
    expect(detail.place).toBe("Stuttgart");
    expect(detail.openingTimes[0].text).toBe("Mo-Fr");
  });

  it("keeps an opening time with an empty days text", () => {
    const openingTimes = [{ text: "  ", start: "06:00:00", end: "22:00:00" }];
    expect(parseStationDetail(detailBody({ openingTimes })).openingTimes).toEqual([
      { text: "", start: "06:00:00", end: "22:00:00" },
    ]);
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

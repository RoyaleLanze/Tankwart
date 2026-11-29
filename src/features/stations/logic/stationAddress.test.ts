import { formatStationAddress } from "./stationAddress";

describe("formatStationAddress", () => {
  it.each([
    ["Hauptstraße", "12", "Dortmund", "Hauptstraße 12, Dortmund"],
    ["Hauptstraße", null, "Dortmund", "Hauptstraße, Dortmund"],
    ["Hauptstraße", "12", null, "Hauptstraße 12"],
    ["Hauptstraße", null, null, "Hauptstraße"],
    [null, "12", "Dortmund", "Dortmund"],
    [null, null, "Dortmund", "Dortmund"],
    [null, "12", null, null],
    [null, null, null, null],
  ])("street %p, number %p, place %p -> %p", (street, houseNumber, place, expected) => {
    expect(formatStationAddress({ street, houseNumber, place })).toBe(expected);
  });

  it("treats blank parts as missing and trims the others", () => {
    expect(formatStationAddress({ street: " Hauptstraße ", houseNumber: "  ", place: " " })).toBe(
      "Hauptstraße",
    );
    expect(formatStationAddress({ street: "  ", houseNumber: "1", place: "Bochum" })).toBe(
      "Bochum",
    );
  });
});

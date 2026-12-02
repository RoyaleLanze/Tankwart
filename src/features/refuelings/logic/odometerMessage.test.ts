import { decodeOdometerMessage, encodeOdometerError } from "./odometerMessage";

describe("odometer error message", () => {
  it.each([
    [{ code: "odometerBelowInitial" }, "odometerBelowInitial"],
    [{ code: "odometerNotAbovePrevious", minKm: 84_000 }, "odometerNotAbovePrevious:84000:"],
    [{ code: "odometerNotBelowNext", maxKm: 85_000 }, "odometerNotBelowNext::85000"],
    [
      { code: "odometerNotAbovePrevious", minKm: 84_000, maxKm: 85_000 },
      "odometerNotAbovePrevious:84000:85000",
    ],
  ] as const)("round-trips %j", (error, message) => {
    expect(encodeOdometerError(error)).toBe(message);
    expect(decodeOdometerMessage(message)).toStrictEqual(error);
  });

  it("keeps a bound of 0 km", () => {
    const message = encodeOdometerError({ code: "odometerNotAbovePrevious", minKm: 0 });
    expect(decodeOdometerMessage(message)).toStrictEqual({
      code: "odometerNotAbovePrevious",
      minKm: 0,
    });
  });

  it("returns an empty code for an empty message", () => {
    expect(decodeOdometerMessage("")).toStrictEqual({ code: "" });
  });
});

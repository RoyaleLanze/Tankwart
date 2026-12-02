import { lastOdometerKm } from "./lastOdometer";
import { withoutRefueling } from "./rules";

const INITIAL_KM = 80_000;
const context = {
  initialOdometerKm: INITIAL_KM,
  otherRefuelings: [
    { refueledOn: "2026-10-01", odometerKm: 82_000 },
    { refueledOn: "2026-11-10", odometerKm: 84_000 },
    { refueledOn: "2026-11-20", odometerKm: 85_500 },
  ],
};

describe("lastOdometerKm", () => {
  it("is the initial odometer without refuelings", () => {
    expect(lastOdometerKm("2026-12-01", { ...context, otherRefuelings: [] })).toBe(INITIAL_KM);
  });

  it("is the latest reading before the date", () => {
    expect(lastOdometerKm("2026-11-15", context)).toBe(84_000);
    expect(lastOdometerKm("2026-12-01", context)).toBe(85_500);
  });

  it("is the initial odometer for a date before every refueling", () => {
    expect(lastOdometerKm("2026-09-01", context)).toBe(INITIAL_KM);
  });

  it("counts a refueling on the same day", () => {
    expect(lastOdometerKm("2026-11-10", context)).toBe(84_000);
  });

  it("takes the highest reading of several refuelings on the same day", () => {
    const sameDay = [
      { refueledOn: "2026-11-10", odometerKm: 84_300 },
      { refueledOn: "2026-11-10", odometerKm: 84_000 },
    ];
    expect(lastOdometerKm("2026-11-10", { ...context, otherRefuelings: sameDay })).toBe(84_300);
  });

  it("ignores later refuelings, e.g. when adding one in the past", () => {
    expect(lastOdometerKm("2026-10-15", context)).toBe(82_000);
  });

  it("never falls below the initial odometer", () => {
    const low = [{ refueledOn: "2026-10-01", odometerKm: 70_000 }];
    expect(lastOdometerKm("2026-12-01", { ...context, otherRefuelings: low })).toBe(INITIAL_KM);
  });

  it.each(["", "2026-1", "2026-11-", "abc"])(
    "uses all refuelings while the date %j is incomplete",
    (date) => {
      expect(lastOdometerKm(date, context)).toBe(85_500);
    },
  );

  it("does not show the refueling being edited as the last one", () => {
    const all = [
      { id: "a", refueledOn: "2026-11-10", odometerKm: 84_000 },
      { id: "b", refueledOn: "2026-11-20", odometerKm: 85_500 },
    ];
    // The form's context leaves the edited row out (withoutRefueling), see useRefuelingContext.
    const others = withoutRefueling(all, "b");
    expect(lastOdometerKm("2026-11-20", { ...context, otherRefuelings: others })).toBe(84_000);
  });
});

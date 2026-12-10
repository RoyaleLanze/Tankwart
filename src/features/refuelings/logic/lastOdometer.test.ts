import { lastOdometer } from "./lastOdometer";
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

const fromRefueling = (km: number) => ({ km, source: "refueling" });
const fromInitial = { km: INITIAL_KM, source: "initial" };

describe("lastOdometer", () => {
  it("is the initial odometer without refuelings", () => {
    expect(lastOdometer("2026-12-01", { ...context, otherRefuelings: [] })).toEqual(fromInitial);
  });

  it("is the latest reading before the date", () => {
    expect(lastOdometer("2026-11-15", context)).toEqual(fromRefueling(84_000));
    expect(lastOdometer("2026-12-01", context)).toEqual(fromRefueling(85_500));
  });

  it("takes the highest reading up to the date from unsorted input", () => {
    const unsorted = [
      { refueledOn: "2026-11-20", odometerKm: 85_500 },
      { refueledOn: "2026-10-01", odometerKm: 82_000 },
      { refueledOn: "2026-11-10", odometerKm: 84_000 },
    ];
    expect(lastOdometer("2026-11-15", { ...context, otherRefuelings: unsorted })).toEqual(
      fromRefueling(84_000),
    );
  });

  it("takes the maximum, not the latest, when a later refueling has a lower reading", () => {
    const inconsistent = [
      { refueledOn: "2026-10-01", odometerKm: 83_000 },
      { refueledOn: "2026-11-10", odometerKm: 81_000 },
    ];
    expect(lastOdometer("2026-12-01", { ...context, otherRefuelings: inconsistent })).toEqual(
      fromRefueling(83_000),
    );
  });

  it("is the initial odometer for a date before every refueling", () => {
    expect(lastOdometer("2026-09-01", context)).toEqual(fromInitial);
  });

  it("counts a refueling on the same day", () => {
    expect(lastOdometer("2026-11-10", context)).toEqual(fromRefueling(84_000));
  });

  it("does not count a refueling on the day after the date", () => {
    expect(lastOdometer("2026-11-09", context)).toEqual(fromRefueling(82_000));
  });

  it("takes the highest reading of several refuelings on the same day", () => {
    const sameDay = [
      { refueledOn: "2026-11-10", odometerKm: 84_300 },
      { refueledOn: "2026-11-10", odometerKm: 84_000 },
    ];
    expect(lastOdometer("2026-11-10", { ...context, otherRefuelings: sameDay })).toEqual(
      fromRefueling(84_300),
    );
  });

  it("ignores later refuelings, e.g. when adding one in the past", () => {
    expect(lastOdometer("2026-10-15", context)).toEqual(fromRefueling(82_000));
  });

  it("never falls below the initial odometer, then the source is the initial odometer", () => {
    const low = [{ refueledOn: "2026-10-01", odometerKm: 70_000 }];
    expect(lastOdometer("2026-12-01", { ...context, otherRefuelings: low })).toEqual(fromInitial);
  });

  it.each(["", "2026-1", "2026-11-", "abc"])(
    "uses all refuelings while the date %j is incomplete",
    (date) => {
      expect(lastOdometer(date, context)).toEqual(fromRefueling(85_500));
    },
  );

  it.each(["2026-11-1", " 2026-11-15 "])(
    "does not filter by the date %j, which is not a complete ISO date as the form writes it",
    (date) => {
      expect(lastOdometer(date, context)).toEqual(fromRefueling(85_500));
    },
  );

  it("treats a shape-valid but impossible date as complete and filters by it", () => {
    const withLaterRefueling = [
      ...context.otherRefuelings,
      { refueledOn: "2027-01-05", odometerKm: 90_000 },
    ];
    expect(lastOdometer("2026-13-45", { ...context, otherRefuelings: withLaterRefueling })).toEqual(
      fromRefueling(85_500),
    );
  });

  it("does not show the refueling being edited as the last one", () => {
    const all = [
      { id: "a", refueledOn: "2026-11-10", odometerKm: 84_000 },
      { id: "b", refueledOn: "2026-11-20", odometerKm: 85_500 },
    ];
    // The form's context leaves the edited row out (withoutRefueling), see useRefuelingContext.
    const others = withoutRefueling(all, "b");
    expect(lastOdometer("2026-11-20", { ...context, otherRefuelings: others })).toEqual(
      fromRefueling(84_000),
    );
  });
});

import type { Vehicle } from "../types";
import { upsertVehicle } from "./upsertVehicle";

const vehicle = (id: string, name = id): Vehicle => ({
  id,
  name,
  fuelType: "e10",
  initialOdometerKm: 0,
  tankCapacityMl: 50_000,
  makeModel: null,
  licensePlate: null,
  manufacturerConsumptionMlPer100Km: null,
  createdAt: "2026-12-01T10:00:00Z",
});

describe("upsertVehicle", () => {
  it("adds a new vehicle at the end", () => {
    expect(upsertVehicle([vehicle("a")], vehicle("b")).map((v) => v.id)).toEqual(["a", "b"]);
  });

  it("adds to an empty list", () => {
    expect(upsertVehicle([], vehicle("a"))).toEqual([vehicle("a")]);
  });

  it("replaces a vehicle with the same id in place instead of adding it twice", () => {
    const result = upsertVehicle([vehicle("a"), vehicle("b"), vehicle("c")], vehicle("b", "new"));
    expect(result.map((v) => v.name)).toEqual(["a", "new", "c"]);
  });

  it("does not change the list it was given", () => {
    const list = [vehicle("a")];
    upsertVehicle(list, vehicle("b"));
    expect(list).toHaveLength(1);
  });
});

import type { Vehicle, VehicleInput } from "../types";
import { decideRetry, isAlreadySaved, SavedButDiffersError } from "./saveRetry";

const input: VehicleInput = {
  name: "Golf",
  fuelType: "diesel",
  initialOdometerKm: 1000,
  tankCapacityMl: 50_000,
  makeModel: "VW Golf",
  licensePlate: "S-AB 123",
  manufacturerConsumptionMlPer100Km: 5500,
};
const stored: Vehicle = { ...input, id: "v1", createdAt: "2026-12-01T10:00:00Z" };
const found = (changes: Partial<Vehicle> = {}) => ({
  kind: "found" as const,
  vehicle: { ...stored, ...changes },
});

describe("isAlreadySaved", () => {
  const duplicateId = {
    code: "23505",
    message: 'duplicate key value violates unique constraint "vehicles_pkey"',
  };

  it("recognizes a duplicate id", () => {
    expect(isAlreadySaved(duplicateId)).toBe(true);
  });

  it("ignores other unique violations, other codes and non-errors", () => {
    expect(isAlreadySaved({ code: "23505", message: 'violates "refuelings_pkey"' })).toBe(false);
    expect(isAlreadySaved({ code: "42501", message: "vehicles_pkey" })).toBe(false);
    expect(isAlreadySaved({ code: "", message: "Failed to fetch" })).toBe(false);
    expect(isAlreadySaved(null)).toBe(false);
  });
});

describe("decideRetry", () => {
  it("counts the same values as saved, whatever id and creation time say", () => {
    expect(decideRetry(found({ id: "other", createdAt: "2030-01-01T00:00:00Z" }), input)).toBe(
      "saved",
    );
  });

  // Typed over every key of VehicleInput: a field added to the type fails to compile here until
  // it has a changed value, so the comparison cannot skip it unnoticed.
  const changedValue: Record<keyof VehicleInput, Partial<VehicleInput>> = {
    name: { name: "Polo" },
    fuelType: { fuelType: "e5" },
    initialOdometerKm: { initialOdometerKm: 1001 },
    tankCapacityMl: { tankCapacityMl: 45_000 },
    makeModel: { makeModel: null },
    licensePlate: { licensePlate: "S-XY 1" },
    manufacturerConsumptionMlPer100Km: { manufacturerConsumptionMlPer100Km: null },
  };

  it.each(Object.entries(changedValue))("reports a changed %s as different", (_key, changes) => {
    expect(decideRetry(found(), { ...input, ...changes })).toBe("differs");
  });

  it("fails if there is no row to compare: a foreign id, or reading failed", () => {
    expect(decideRetry({ kind: "notFound" }, input)).toBe("failed");
    expect(decideRetry({ kind: "failed" }, input)).toBe("failed");
  });
});

describe("SavedButDiffersError", () => {
  it("is recognized as its class and as an Error", () => {
    const error = new SavedButDiffersError();
    expect(error).toBeInstanceOf(SavedButDiffersError);
    expect(error).toBeInstanceOf(Error);
  });
});

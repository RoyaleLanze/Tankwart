import type { VehicleInput } from "../types";
import { createVehicle, deleteVehicle, getVehicle } from "./vehiclesApi";

type Result = { data: unknown; error: unknown };

const mockLog: string[] = [];
const mockRemove = jest.fn();
const mockEq = jest.fn();
const mockInsert = jest.fn();
let mockIdsResult: Result = { data: [], error: null };
let mockDeleteResult: Result = { data: null, error: null };

// Both queries end with an await. The stand-in answers with the ids result for the select chain
// and with the delete result once `delete` was called in the chain.
jest.mock("@/lib/supabase", () => {
  let isDelete = false;
  const builder: Record<string, unknown> = {
    then: (resolve: (value: unknown) => unknown) =>
      resolve(isDelete ? mockDeleteResult : mockIdsResult),
  };
  for (const method of ["from", "select", "delete", "eq", "insert", "single", "maybeSingle"]) {
    builder[method] = (...args: unknown[]) => {
      if (method === "from") isDelete = false;
      if (method === "delete") isDelete = true;
      if (method === "eq") mockEq(...args);
      if (method === "insert") mockInsert(...args);
      mockLog.push(`db.${method}`);
      return builder;
    };
  }
  const auth = {
    getSession: () => Promise.resolve({ data: { session: { user: { id: "u1" } } }, error: null }),
  };
  const storage = {
    from: () => ({
      remove: (...args: unknown[]) => {
        mockLog.push("storage.remove");
        return mockRemove(...args);
      },
    }),
  };
  return { supabase: Object.assign(builder, { auth, storage }) };
});

beforeEach(() => {
  mockLog.length = 0;
  mockEq.mockReset();
  mockInsert.mockReset();
  mockRemove.mockReset().mockResolvedValue({ data: [], error: null });
  mockIdsResult = { data: [], error: null };
  mockDeleteResult = { data: null, error: null };
});

describe("deleteVehicle", () => {
  it("removes the photos of all its refuelings in one call before it deletes the vehicle", async () => {
    mockIdsResult = { data: [{ id: "r1" }, { id: "r2" }], error: null };
    await deleteVehicle("v1");
    expect(mockEq).toHaveBeenCalledWith("vehicle_id", "v1");
    expect(mockEq).toHaveBeenCalledWith("id", "v1");
    expect(mockRemove).toHaveBeenCalledTimes(1);
    expect(mockRemove).toHaveBeenCalledWith(["u1/r1.jpg", "u1/r2.jpg"]);
    expect(mockLog.indexOf("storage.remove")).toBeLessThan(mockLog.indexOf("db.delete"));
  });

  it("skips Storage when the vehicle has no refuelings", async () => {
    await deleteVehicle("v1");
    expect(mockRemove).not.toHaveBeenCalled();
    expect(mockLog).toContain("db.delete");
  });

  it("deletes nothing when the refuelings cannot be listed", async () => {
    const error = new Error("list failed");
    mockIdsResult = { data: null, error };
    await expect(deleteVehicle("v1")).rejects.toBe(error);
    expect(mockRemove).not.toHaveBeenCalled();
    expect(mockLog).not.toContain("db.delete");
  });

  it("keeps the vehicle and throws when the photos cannot be deleted", async () => {
    mockIdsResult = { data: [{ id: "r1" }], error: null };
    const error = new Error("storage down");
    mockRemove.mockResolvedValue({ data: null, error });
    await expect(deleteVehicle("v1")).rejects.toBe(error);
    expect(mockLog).not.toContain("db.delete");
  });

  it("throws the database error of the vehicle delete", async () => {
    const error = new Error("boom");
    mockDeleteResult = { data: null, error };
    await expect(deleteVehicle("v1")).rejects.toBe(error);
  });
});

const dbRow = {
  id: "v-uuid",
  name: "Golf",
  fuel_type: "diesel",
  initial_odometer_km: 1000,
  tank_capacity_ml: 50_000,
  make_model: null,
  license_plate: null,
  manufacturer_consumption_ml_per_100km: null,
  created_at: "2026-12-01T10:00:00Z",
  user_id: "u1",
};
const input: VehicleInput = {
  name: "Golf",
  fuelType: "diesel",
  initialOdometerKm: 1000,
  tankCapacityMl: 50_000,
  makeModel: null,
  licensePlate: null,
  manufacturerConsumptionMlPer100Km: null,
};

describe("createVehicle", () => {
  it("inserts the id of the caller together with the user's values and returns the stored row", async () => {
    mockIdsResult = { data: dbRow, error: null };
    const vehicle = await createVehicle("v-uuid", input);
    expect(mockInsert).toHaveBeenCalledWith(
      expect.objectContaining({ id: "v-uuid", name: "Golf", fuel_type: "diesel" }),
    );
    expect(mockInsert.mock.calls[0]?.[0]).not.toHaveProperty("user_id");
    expect(vehicle).toMatchObject({ id: "v-uuid", createdAt: "2026-12-01T10:00:00Z" });
  });

  it("throws the Supabase error, e.g. a duplicate id", async () => {
    const error = { code: "23505", message: 'violates unique constraint "vehicles_pkey"' };
    mockIdsResult = { data: null, error };
    await expect(createVehicle("v-uuid", input)).rejects.toBe(error);
  });
});

describe("getVehicle", () => {
  it("returns the vehicle with this id", async () => {
    mockIdsResult = { data: dbRow, error: null };
    await expect(getVehicle("v-uuid")).resolves.toMatchObject({ id: "v-uuid", name: "Golf" });
    expect(mockEq).toHaveBeenCalledWith("id", "v-uuid");
  });

  it("returns null if there is none or RLS hides it", async () => {
    mockIdsResult = { data: null, error: null };
    await expect(getVehicle("v-uuid")).resolves.toBeNull();
  });

  it("throws the Supabase error", async () => {
    const error = new Error("offline");
    mockIdsResult = { data: null, error };
    await expect(getVehicle("v-uuid")).rejects.toBe(error);
  });
});

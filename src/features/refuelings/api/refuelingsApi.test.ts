import {
  createRefueling,
  deleteRefueling,
  getRefueling,
  listRefuelings,
  updateRefueling,
} from "./refuelingsApi";
import type { RefuelingInput } from "../types";

// Minimal chainable stand-in for the Supabase query builder: every method records its call and
// returns the builder, awaiting it yields the prepared result.
const mockCalls: [string, unknown[]][] = [];
const mockRemove = jest.fn();
let mockResult: { data: unknown; error: unknown } = { data: null, error: null };

jest.mock("@/lib/supabase", () => {
  const builder: Record<string, unknown> = {
    then: (resolve: (value: unknown) => unknown) => resolve(mockResult),
  };
  for (const method of [
    "from",
    "select",
    "insert",
    "update",
    "delete",
    "eq",
    "order",
    "single",
    "maybeSingle",
  ]) {
    builder[method] = (...args: unknown[]) => {
      mockCalls.push([method, args]);
      return builder;
    };
  }
  const storage = {
    from: () => ({
      remove: (...args: unknown[]) => {
        mockCalls.push(["storage.remove", args]);
        return mockRemove(...args);
      },
    }),
  };
  return { supabase: Object.assign(builder, { storage }) };
});

const input: RefuelingInput = {
  refueledOn: "2026-11-20",
  volumeMl: 41230,
  pricePerLiterTenthCents: 1749,
  totalCents: 7211,
  odometerKm: 55120,
  stationId: null,
  stationName: "Freie Tankstelle",
  stationAddress: null,
  isFullTank: false,
  previousMissed: true,
  note: null,
};
const row = {
  id: "r1",
  vehicle_id: "v1",
  refueled_on: "2026-11-20",
  volume_ml: 41230,
  price_per_liter_tenth_cents: 1749,
  total_cents: 7211,
  odometer_km: 55120,
  station_id: null,
  station_name: "Freie Tankstelle",
  station_address: null,
  is_full_tank: false,
  previous_missed: true,
  note: null,
  created_at: "2026-11-20T10:00:00Z",
};

const sentRow = (method: string) => mockCalls.find(([name]) => name === method)?.[1][0];

beforeEach(() => {
  mockCalls.length = 0;
  mockRemove.mockReset().mockResolvedValue({ data: [], error: null });
  mockResult = { data: row, error: null };
});

describe("refuelingsApi", () => {
  it("keeps every field through row and refueling without swapping amounts", async () => {
    const created = await createRefueling("r1", "v1", input);
    const { created_at, ...sent } = row;
    expect(sentRow("insert")).toEqual(sent);
    expect(created).toEqual({ ...input, id: row.id, vehicleId: "v1", createdAt: created_at });
  });

  it("sends vehicle_id on create but not on update", async () => {
    await createRefueling("r1", "v1", input);
    await updateRefueling("r1", input);
    expect(sentRow("insert")).toHaveProperty("vehicle_id", "v1");
    expect(sentRow("update")).not.toHaveProperty("vehicle_id");
  });

  it("lists newest day first, then highest odometer", async () => {
    mockResult = { data: [row], error: null };
    await listRefuelings("v1");
    expect(mockCalls.filter(([name]) => name === "order")).toEqual([
      ["order", ["refueled_on", { ascending: false }]],
      ["order", ["odometer_km", { ascending: false }]],
    ]);
  });

  it("reads one refueling by id, or null when RLS hides it", async () => {
    expect(await getRefueling("r1")).toEqual({
      ...input,
      id: "r1",
      vehicleId: "v1",
      createdAt: row.created_at,
    });
    expect(mockCalls).toContainEqual(["eq", ["id", "r1"]]);
    expect(mockCalls.map(([name]) => name)).toContain("maybeSingle");

    mockResult = { data: null, error: null };
    expect(await getRefueling("r1")).toBeNull();
  });

  it("updates one refueling by id and expects exactly one row back", async () => {
    const updated = await updateRefueling("r1", input);
    expect(mockCalls.map(([name]) => name)).toEqual(["from", "update", "eq", "select", "single"]);
    expect(mockCalls).toContainEqual(["eq", ["id", "r1"]]);
    const { id, created_at, vehicle_id, ...sent } = row;
    expect(sentRow("update")).toEqual(sent);
    expect(updated).toEqual({ ...input, id: "r1", vehicleId: vehicle_id, createdAt: created_at });
  });

  it("throws PGRST116 when the updated refueling is gone, so the caller can tell", async () => {
    const noRow = { code: "PGRST116", message: "Cannot coerce the result to a single JSON object" };
    mockResult = { data: null, error: noRow };
    await expect(updateRefueling("r1", input)).rejects.toBe(noRow);
  });

  it("deletes a refueling without a photo by id, without touching Storage", async () => {
    await deleteRefueling("r1");
    expect(mockCalls.map(([name]) => name)).toEqual([
      "from",
      "select",
      "eq",
      "maybeSingle",
      "from",
      "delete",
      "eq",
    ]);
    expect(mockCalls).toContainEqual(["eq", ["id", "r1"]]);
  });

  it("removes the photo object before it deletes the row", async () => {
    mockResult = { data: { receipt_path: "u1/r1.jpg" }, error: null };
    await deleteRefueling("r1");
    const names = mockCalls.map(([name]) => name);
    expect(mockRemove).toHaveBeenCalledWith(["u1/r1.jpg"]);
    expect(names.indexOf("storage.remove")).toBeLessThan(names.indexOf("delete"));
  });

  it("keeps the row and throws when the photo delete fails", async () => {
    mockResult = { data: { receipt_path: "u1/r1.jpg" }, error: null };
    const error = new Error("storage down");
    mockRemove.mockResolvedValue({ data: null, error });
    await expect(deleteRefueling("r1")).rejects.toBe(error);
    expect(mockCalls.map(([name]) => name)).not.toContain("delete");
  });

  it("counts deleting a refueling that is already gone as deleted", async () => {
    // Zero matching rows is no error for a delete without .single(); RLS hides foreign rows alike.
    mockResult = { data: null, error: null };
    await expect(deleteRefueling("r1")).resolves.toBeUndefined();
    expect(mockRemove).not.toHaveBeenCalled();
  });

  it("rethrows the original error object", async () => {
    const error = new Error("boom");
    mockResult = { data: null, error };
    await expect(listRefuelings("v1")).rejects.toBe(error);
    await expect(createRefueling("r1", "v1", input)).rejects.toBe(error);
    await expect(updateRefueling("r1", input)).rejects.toBe(error);
    await expect(deleteRefueling("r1")).rejects.toBe(error);
    await expect(getRefueling("r1")).rejects.toBe(error);
  });
});

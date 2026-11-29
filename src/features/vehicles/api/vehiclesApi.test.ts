import { deleteVehicle } from "./vehiclesApi";

type Result = { data: unknown; error: unknown };

const mockLog: string[] = [];
const mockRemove = jest.fn();
let mockPathsResult: Result = { data: [], error: null };
let mockDeleteResult: Result = { data: null, error: null };

// Both queries end with an await. The stand-in answers with the paths result for a select
// chain and with the delete result once `delete` was called in the chain.
jest.mock("@/lib/supabase", () => {
  let isDelete = false;
  const builder: Record<string, unknown> = {
    then: (resolve: (value: unknown) => unknown) =>
      resolve(isDelete ? mockDeleteResult : mockPathsResult),
  };
  for (const method of ["from", "select", "delete", "eq", "not"]) {
    builder[method] = () => {
      if (method === "from") isDelete = false;
      if (method === "delete") isDelete = true;
      mockLog.push(`db.${method}`);
      return builder;
    };
  }
  const storage = {
    from: () => ({
      remove: (...args: unknown[]) => {
        mockLog.push("storage.remove");
        return mockRemove(...args);
      },
    }),
  };
  return { supabase: Object.assign(builder, { storage }) };
});

beforeEach(() => {
  mockLog.length = 0;
  mockRemove.mockReset().mockResolvedValue({ data: [], error: null });
  mockPathsResult = { data: [], error: null };
  mockDeleteResult = { data: null, error: null };
});

describe("deleteVehicle", () => {
  it("removes all photos in one call before it deletes the vehicle", async () => {
    mockPathsResult = {
      data: [{ receipt_path: "u1/a.jpg" }, { receipt_path: "u1/b.jpg" }],
      error: null,
    };
    await deleteVehicle("v1");
    expect(mockRemove).toHaveBeenCalledTimes(1);
    expect(mockRemove).toHaveBeenCalledWith(["u1/a.jpg", "u1/b.jpg"]);
    expect(mockLog.indexOf("storage.remove")).toBeLessThan(mockLog.indexOf("db.delete"));
  });

  it("skips Storage when no refueling has a photo", async () => {
    await deleteVehicle("v1");
    expect(mockRemove).not.toHaveBeenCalled();
    expect(mockLog).toContain("db.delete");
  });

  it("keeps the vehicle and throws when a photo cannot be deleted", async () => {
    mockPathsResult = { data: [{ receipt_path: "u1/a.jpg" }], error: null };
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

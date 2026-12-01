import { newId } from "@/lib/id";

import { getVehicle } from "../api/vehiclesApi";
import { SavedButDiffersError } from "../logic/saveRetry";
import type { Vehicle, VehicleInput } from "../types";
import { useSaveVehicle } from "./useSaveVehicle";

// Factory mocks: the hook is called without a renderer, so every hook it uses is replaced.
jest.mock("../api/vehiclesApi", () => ({ getVehicle: jest.fn() }));
jest.mock("@/lib/id", () => ({ newId: jest.fn() }));
const mockCreate = jest.fn();
const mockCache = jest.fn();
jest.mock("./useVehicles", () => ({
  useCreateVehicle: () => ({ mutateAsync: mockCreate }),
  useCacheVehicle: () => mockCache,
}));
// Outside a component useState cannot run: a slot that survives between calls acts like state
// between renders; clearing it stands for opening a new form.
let mockSlot: { value: unknown } | undefined;
jest.mock("react", () => ({
  ...jest.requireActual("react"),
  useState: (init: () => unknown) => {
    mockSlot ??= { value: init() };
    return [mockSlot.value, jest.fn()];
  },
}));
const getMock = jest.mocked(getVehicle);
const newIdMock = jest.mocked(newId);

const input: VehicleInput = {
  name: "Golf",
  fuelType: "diesel",
  initialOdometerKm: 1000,
  tankCapacityMl: 50_000,
  makeModel: null,
  licensePlate: null,
  manufacturerConsumptionMlPer100Km: null,
};
const stored: Vehicle = { ...input, id: "id-1", createdAt: "2026-12-01T10:00:00Z" };
const duplicateId = {
  code: "23505",
  message: 'duplicate key value violates unique constraint "vehicles_pkey"',
};

/** The hook is a plain factory here (see the mocks); the same slot means the same form. */
const createSave = useSaveVehicle;

beforeEach(() => {
  mockSlot = undefined;
  mockCreate.mockReset().mockResolvedValue(stored);
  mockCache.mockReset();
  getMock.mockReset();
  newIdMock.mockReset().mockReturnValueOnce("id-1").mockReturnValueOnce("id-2");
});

describe("useSaveVehicle", () => {
  it("saves with the form's id and caches nothing itself on the first try", async () => {
    await createSave()(input);
    expect(mockCreate).toHaveBeenCalledWith({ id: "id-1", input });
    expect(getMock).not.toHaveBeenCalled();
    expect(mockCache).not.toHaveBeenCalled();
  });

  it("sends the same id on every attempt of one form", async () => {
    mockCreate.mockRejectedValueOnce({ code: "", message: "timeout" });
    await expect(createSave()(input)).rejects.toMatchObject({ message: "timeout" });
    await createSave()(input);
    expect(mockCreate.mock.calls.map(([variables]) => variables.id)).toEqual(["id-1", "id-1"]);
    expect(newIdMock).toHaveBeenCalledTimes(1);
  });

  it("makes a new id for a new form", async () => {
    await createSave()(input);
    mockSlot = undefined;
    await createSave()(input);
    expect(mockCreate.mock.calls.map(([variables]) => variables.id)).toEqual(["id-1", "id-2"]);
  });

  it("counts a repeated attempt with a duplicate id as saved if the row has the same values", async () => {
    mockCreate.mockRejectedValue(duplicateId);
    getMock.mockResolvedValue(stored);
    await expect(createSave()(input)).resolves.toBeUndefined();
    expect(getMock).toHaveBeenCalledWith("id-1");
    expect(mockCache).toHaveBeenCalledWith(stored);
  });

  it("does not overwrite a row with other values: caches it and reports it", async () => {
    mockCreate.mockRejectedValue(duplicateId);
    getMock.mockResolvedValue({ ...stored, name: "Polo" });
    await expect(createSave()(input)).rejects.toBeInstanceOf(SavedButDiffersError);
    expect(mockCache).toHaveBeenCalledWith({ ...stored, name: "Polo" });
  });

  it("keeps the original error if the id belongs to a row we cannot see", async () => {
    mockCreate.mockRejectedValue(duplicateId);
    getMock.mockResolvedValue(null);
    await expect(createSave()(input)).rejects.toBe(duplicateId);
    expect(mockCache).not.toHaveBeenCalled();
  });

  it("keeps the original error if the row cannot be read back", async () => {
    mockCreate.mockRejectedValue(duplicateId);
    getMock.mockRejectedValue(new Error("offline"));
    await expect(createSave()(input)).rejects.toBe(duplicateId);
  });

  it("throws any other error without reading anything", async () => {
    const error = { code: "42501", message: "permission denied" };
    mockCreate.mockRejectedValue(error);
    await expect(createSave()(input)).rejects.toBe(error);
    expect(getMock).not.toHaveBeenCalled();
  });
});

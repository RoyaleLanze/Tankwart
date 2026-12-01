import { newId } from "@/lib/id";

import type { VehicleInput } from "../types";
import { useSaveVehicle } from "./useSaveVehicle";

// Factory mocks: the hook is called without a renderer, so every hook it uses is replaced.
jest.mock("@/lib/id", () => ({ newId: jest.fn() }));
const mockCreate = jest.fn();
const mockUpdate = jest.fn();
const mockUpdateFor = jest.fn();
jest.mock("./useVehicles", () => ({
  useCreateVehicle: () => ({ mutateAsync: mockCreate }),
  useUpdateVehicle: (id: string) => {
    mockUpdateFor(id);
    return { mutateAsync: mockUpdate };
  },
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
const duplicateId = {
  code: "23505",
  message: 'duplicate key value violates unique constraint "vehicles_pkey"',
};

// The hook is a plain factory here (see the mocks); the same slot means the same form.
const createSave = useSaveVehicle;

beforeEach(() => {
  mockSlot = undefined;
  mockCreate.mockReset().mockResolvedValue(undefined);
  mockUpdate.mockReset().mockResolvedValue(undefined);
  mockUpdateFor.mockReset();
  newIdMock.mockReset().mockReturnValueOnce("id-1").mockReturnValueOnce("id-2");
});

describe("useSaveVehicle", () => {
  it("only inserts on the first try", async () => {
    await createSave()(input);
    expect(mockCreate).toHaveBeenCalledWith({ id: "id-1", input });
    expect(mockUpdate).not.toHaveBeenCalled();
  });

  it("updates the vehicle with the same id and the current values after a duplicate id", async () => {
    mockCreate.mockRejectedValueOnce({ code: "", message: "timeout" });
    await expect(createSave()(input)).rejects.toMatchObject({ message: "timeout" });
    mockCreate.mockRejectedValueOnce(duplicateId);
    const changed = { ...input, name: "Polo" };
    await createSave()(changed);
    expect(mockCreate.mock.calls.map(([variables]) => variables.id)).toEqual(["id-1", "id-1"]);
    expect(mockUpdateFor).toHaveBeenLastCalledWith("id-1");
    expect(mockUpdate).toHaveBeenCalledTimes(1);
    expect(mockUpdate).toHaveBeenCalledWith(changed);
  });

  it("throws the update error, e.g. a vehicle of someone else, and a retry updates again", async () => {
    const hidden = { code: "PGRST116", message: "no rows" };
    mockCreate.mockRejectedValue(duplicateId);
    mockUpdate.mockRejectedValueOnce(hidden);
    await expect(createSave()(input)).rejects.toBe(hidden);
    await createSave()(input);
    expect(mockUpdate).toHaveBeenCalledTimes(2);
  });

  it("throws any other insert error without updating", async () => {
    const error = { code: "42501", message: "permission denied" };
    mockCreate.mockRejectedValue(error);
    await expect(createSave()(input)).rejects.toBe(error);
    expect(mockUpdate).not.toHaveBeenCalled();
  });

  it("makes a new id for a new form", async () => {
    await createSave()(input);
    mockSlot = undefined;
    await createSave()(input);
    expect(mockCreate.mock.calls.map(([variables]) => variables.id)).toEqual(["id-1", "id-2"]);
  });
});

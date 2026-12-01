import { MutationObserver, QueryClient } from "@tanstack/react-query";

import { createVehicle, updateVehicle } from "../api/vehiclesApi";
import type { Vehicle, VehicleInput } from "../types";
import { saveVehicleOptions } from "./useSaveVehicle";
import { VEHICLES_KEY } from "./useVehicles";

// Factory mock: automocking would load the Supabase client.
jest.mock("../api/vehiclesApi", () => ({ createVehicle: jest.fn(), updateVehicle: jest.fn() }));
const createMock = jest.mocked(createVehicle);
const updateMock = jest.mocked(updateVehicle);

const input: VehicleInput = {
  name: "Golf",
  fuelType: "diesel",
  initialOdometerKm: 1000,
  tankCapacityMl: 50_000,
  makeModel: null,
  licensePlate: null,
  manufacturerConsumptionMlPer100Km: null,
};
const vehicle = (id: string, name: string): Vehicle => ({
  ...input,
  id,
  name,
  createdAt: "2026-12-01T10:00:00Z",
});
const duplicateId = {
  code: "23505",
  message: 'duplicate key value violates unique constraint "vehicles_pkey"',
};

let queryClient: QueryClient;

/** Runs the mutation the way useMutation does, on a real QueryClient. */
function save(changes: Partial<VehicleInput> = {}) {
  const observer = new MutationObserver(queryClient, saveVehicleOptions(queryClient));
  return observer.mutate({ id: "v-1", input: { ...input, ...changes } });
}

beforeEach(() => {
  createMock.mockReset();
  updateMock.mockReset();
  queryClient = new QueryClient();
});

afterEach(() => queryClient.clear());

describe("saveVehicleOptions", () => {
  it("adds a vehicle the first try stored to the cached list, without updating", async () => {
    queryClient.setQueryData(VEHICLES_KEY, [vehicle("other", "Polo")]);
    createMock.mockResolvedValue(vehicle("v-1", "Golf"));
    await save();
    expect(createMock).toHaveBeenCalledWith("v-1", input);
    expect(updateMock).not.toHaveBeenCalled();
    expect(queryClient.getQueryData<Vehicle[]>(VEHICLES_KEY)?.map((v) => v.id)).toEqual([
      "other",
      "v-1",
    ]);
  });

  it("updates with the same id and the new values after a duplicate id: one entry, new values", async () => {
    queryClient.setQueryData(VEHICLES_KEY, [vehicle("v-1", "Golf")]);
    createMock.mockRejectedValue(duplicateId);
    updateMock.mockResolvedValue(vehicle("v-1", "Passat"));
    await save({ name: "Passat" });
    expect(updateMock).toHaveBeenCalledTimes(1);
    expect(updateMock).toHaveBeenCalledWith("v-1", { ...input, name: "Passat" });
    expect(queryClient.getQueryData(VEHICLES_KEY)).toEqual([vehicle("v-1", "Passat")]);
  });

  it("throws the update error and leaves the cached list as it was, not even invalidated", async () => {
    const list = [vehicle("other", "Polo")];
    queryClient.setQueryData(VEHICLES_KEY, list);
    const hidden = { code: "PGRST116", message: "no rows" };
    createMock.mockRejectedValue(duplicateId);
    updateMock.mockRejectedValue(hidden);
    await expect(save()).rejects.toBe(hidden);
    expect(queryClient.getQueryData(VEHICLES_KEY)).toBe(list);
    expect(queryClient.getQueryState(VEHICLES_KEY)?.isInvalidated).toBe(false);
  });

  it("throws any other insert error without updating", async () => {
    const error = { code: "42501", message: "permission denied" };
    createMock.mockRejectedValue(error);
    await expect(save()).rejects.toBe(error);
    expect(updateMock).not.toHaveBeenCalled();
  });

  it("writes nothing if the list is no longer cached, e.g. after a sign-out", async () => {
    createMock.mockResolvedValue(vehicle("v-1", "Golf"));
    await save();
    expect(queryClient.getQueryData(VEHICLES_KEY)).toBeUndefined();
  });
});

import { MutationObserver, QueryClient, QueryObserver } from "@tanstack/react-query";

import { loadUserId } from "@/features/auth/api/authApi";
import { newId } from "@/lib/id";

import { createVehicle, updateVehicle } from "../api/vehiclesApi";
import type { Vehicle, VehicleInput } from "../types";
import {
  addVehicleOptions,
  saveVehicleOptions,
  useAddVehicle,
  useSaveFirstVehicle,
} from "./useSaveVehicle";
import { VEHICLES_KEY } from "./useVehicles";

// Factory mock: automocking would load the Supabase client.
jest.mock("../api/vehiclesApi", () => ({ createVehicle: jest.fn(), updateVehicle: jest.fn() }));
jest.mock("@/lib/id", () => ({ newId: jest.fn() }));
jest.mock("@/features/auth/api/authApi", () => ({ loadUserId: jest.fn() }));
jest.mock("@/features/auth/hooks/sessionContext", () => ({ useUserId: () => "user-a" }));
// Outside a component the hooks cannot run. useState keeps its value between calls like state
// between renders (clearing the slot opens a new form); useMutation keeps its options and runs
// the mutation on the test's QueryClient.
let mockSlot: { value: unknown } | undefined;
let mockMutationOptions: Record<string, unknown> | undefined;
let mockQueryClient: QueryClient;
jest.mock("react", () => ({
  ...jest.requireActual("react"),
  useState: (init: unknown) => {
    mockSlot ??= { value: typeof init === "function" ? init() : init };
    return [mockSlot.value, jest.fn()];
  },
}));
jest.mock("@tanstack/react-query", () => {
  const actual = jest.requireActual("@tanstack/react-query");
  return {
    ...actual,
    useQueryClient: () => mockQueryClient,
    useMutation: (options: Record<string, unknown>) => {
      mockMutationOptions = options;
      const observer = new actual.MutationObserver(mockQueryClient, options);
      return { mutateAsync: (variables: unknown) => observer.mutate(variables) };
    },
  };
});
const createMock = jest.mocked(createVehicle);
const updateMock = jest.mocked(updateVehicle);
const userIdMock = jest.mocked(loadUserId);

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
function save(changes: Partial<VehicleInput> = {}, options = saveVehicleOptions) {
  const observer = new MutationObserver(queryClient, options(queryClient));
  return observer.mutate({ id: "v-1", userId: "user-a", input: { ...input, ...changes } });
}

const cachedIds = () => queryClient.getQueryData<Vehicle[]>(VEHICLES_KEY)?.map((v) => v.id);
const isInvalidated = () => queryClient.getQueryState(VEHICLES_KEY)?.isInvalidated;

beforeEach(() => {
  createMock.mockReset();
  updateMock.mockReset();
  queryClient = new QueryClient();
  mockQueryClient = queryClient;
  mockSlot = undefined;
  jest.mocked(newId).mockReset();
  userIdMock.mockReset().mockResolvedValue("user-a");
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

describe("saveVehicleOptions after a user switch (#218)", () => {
  it("leaves the vehicle out of the next user's list", async () => {
    queryClient.setQueryData(VEHICLES_KEY, [vehicle("b-1", "Polo")]);
    userIdMock.mockResolvedValue("user-b");
    createMock.mockResolvedValue(vehicle("v-1", "Golf"));
    await save();
    expect(cachedIds()).toEqual(["b-1"]);
  });

  it("reloads the list instead of writing it after a sign-out", async () => {
    queryClient.setQueryData(VEHICLES_KEY, [vehicle("other", "Polo")]);
    userIdMock.mockResolvedValue(null);
    createMock.mockResolvedValue(vehicle("v-1", "Golf"));
    await save();
    expect(cachedIds()).toEqual(["other"]);
    expect(isInvalidated()).toBe(true);
  });

  it("fails if the user cannot be told, and the retry updates the same vehicle", async () => {
    queryClient.setQueryData(VEHICLES_KEY, [vehicle("other", "Polo")]);
    const offline = new Error("offline");
    userIdMock.mockRejectedValueOnce(offline);
    createMock.mockResolvedValueOnce(vehicle("v-1", "Golf")).mockRejectedValue(duplicateId);
    updateMock.mockResolvedValue(vehicle("v-1", "Golf"));
    await expect(save()).rejects.toBe(offline);
    expect(cachedIds()).toEqual(["other"]);
    await save();
    expect(updateMock).toHaveBeenCalledWith("v-1", input);
    expect(cachedIds()).toEqual(["other", "v-1"]);
  });

  it("cancels a list load that started before the save, so it cannot drop the vehicle", async () => {
    let finishLoad: (list: Vehicle[]) => void = () => undefined;
    const loading = queryClient.fetchQuery({
      queryKey: VEHICLES_KEY,
      queryFn: () => new Promise<Vehicle[]>((resolve) => (finishLoad = resolve)),
    });
    queryClient.setQueryData(VEHICLES_KEY, [vehicle("other", "Polo")]);
    createMock.mockResolvedValue(vehicle("v-1", "Golf"));
    await save();
    finishLoad([vehicle("other", "Polo")]);
    await loading.catch(() => undefined);
    expect(cachedIds()).toEqual(["other", "v-1"]);
  });
});

describe("addVehicleOptions", () => {
  it("reloads the list after an error, so a vehicle stored despite a timeout shows up", async () => {
    queryClient.setQueryData(VEHICLES_KEY, [vehicle("other", "Polo")]);
    const timeout = new Error("timeout");
    createMock.mockRejectedValue(timeout);
    await expect(save({}, addVehicleOptions)).rejects.toBe(timeout);
    expect(isInvalidated()).toBe(true);
  });

  it("fails without waiting for the reload, which offline takes seconds", async () => {
    queryClient.setQueryData(VEHICLES_KEY, [vehicle("other", "Polo")]);
    const list = new QueryObserver(queryClient, {
      queryKey: VEHICLES_KEY,
      queryFn: () => new Promise<Vehicle[]>(() => undefined),
    });
    const unsubscribe = list.subscribe(() => undefined);
    const timeout = new Error("timeout");
    createMock.mockRejectedValue(timeout);
    await expect(save({}, addVehicleOptions)).rejects.toBe(timeout);
    expect(queryClient.getQueryState(VEHICLES_KEY)?.fetchStatus).toBe("fetching");
    unsubscribe();
  });

  it("adds the stored vehicle like the onboarding", async () => {
    queryClient.setQueryData(VEHICLES_KEY, [vehicle("other", "Polo")]);
    createMock.mockResolvedValue(vehicle("v-1", "Golf"));
    await save({}, addVehicleOptions);
    expect(cachedIds()).toEqual(["other", "v-1"]);
  });
});

describe("useSaveFirstVehicle and useAddVehicle", () => {
  // The hooks are plain functions here (see the mocks).
  const createSave = useSaveFirstVehicle;

  it("reloads the list after an error only when adding another vehicle", () => {
    useSaveFirstVehicle();
    expect(mockMutationOptions?.onError).toBeUndefined();
    useAddVehicle();
    expect(mockMutationOptions?.onError).toEqual(expect.any(Function));
  });

  it("saves for the signed-in user, so the vehicle goes into that user's cached list", async () => {
    jest.mocked(newId).mockReturnValue("v-1");
    queryClient.setQueryData(VEHICLES_KEY, [vehicle("other", "Polo")]);
    createMock.mockResolvedValue(vehicle("v-1", "Golf"));
    await useAddVehicle()(input);
    expect(cachedIds()).toEqual(["other", "v-1"]);
    expect(isInvalidated()).toBe(false);
  });

  it("sends the same id on every attempt of one form, and a new one for a new form", async () => {
    jest.mocked(newId).mockReturnValueOnce("id-1").mockReturnValue("id-other");
    createMock.mockResolvedValue(vehicle("id-1", "Golf"));
    await createSave()(input);
    await createSave()(input);
    mockSlot = undefined;
    await createSave()(input);
    expect(createMock.mock.calls.map(([id]) => id)).toEqual(["id-1", "id-1", "id-other"]);
  });
});

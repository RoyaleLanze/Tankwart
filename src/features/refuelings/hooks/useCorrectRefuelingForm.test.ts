import {
  MutationObserver,
  onlineManager,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react-native";
import { createElement, type ReactNode } from "react";

import { loadUserId } from "@/features/auth/api/authApi";
import { UserIdProvider } from "@/features/auth/hooks/sessionContext";
import type { Vehicle } from "@/features/vehicles/types";

import { createRefueling, getRefueling, listRefuelings } from "../api/refuelingsApi";
import type { SavedAs } from "../logic/saveOutcome";
import type { SendError } from "../logic/sendError";
import type { Refueling, RefuelingInput } from "../types";
import {
  type CreateRefuelingVariables,
  registerCreateRefuelingDefaults,
  type SentRefueling,
} from "./createRefuelingMutation";
import {
  QUEUE_REFUELING_MUTATION_KEY,
  registerQueueRefuelingDefaults,
} from "./queueRefuelingMutation";
import { useCorrectRefuelingForm } from "./useCorrectRefuelingForm";

// The whole correction: real form, real save and real queue; only the server and the photo are
// stand-ins. Factory mocks: automocking would load the Supabase client.
jest.mock("../api/refuelingsApi", () => ({
  createRefueling: jest.fn(),
  getRefueling: jest.fn(),
  listRefuelings: jest.fn(),
}));
jest.mock("@/features/auth/api/authApi", () => ({ loadUserId: jest.fn() }));
jest.mock("../api/receiptsApi", () => ({ uploadReceipt: jest.fn(), removeReceipt: jest.fn() }));
let mockReceiptEdits = 0;
jest.mock("./useReceiptPhoto", () => ({
  useReceiptPhoto: () => ({
    field: { hasPhoto: false },
    edits: mockReceiptEdits,
    applyPhoto: async () => ({ status: "saved" }),
  }),
}));
jest.mock("@/lib/useIsOnline", () => ({ useIsOnline: () => true }));
const createMock = jest.mocked(createRefueling);
const getMock = jest.mocked(getRefueling);

const vehicle: Vehicle = {
  id: "v1",
  name: "Golf",
  fuelType: "e10",
  initialOdometerKm: 50000,
  tankCapacityMl: 50000,
  makeModel: null,
  licensePlate: null,
  manufacturerConsumptionMlPer100Km: null,
  createdAt: "2026-01-01",
};
const input: RefuelingInput = {
  refueledOn: "2026-11-20",
  volumeMl: 41230,
  pricePerLiterTenthCents: 1749,
  totalCents: 7211,
  odometerKm: 55120,
  stationId: null,
  stationName: "Aral",
  stationAddress: null,
  isFullTank: true,
  previousMissed: false,
  note: null,
};
const failed: CreateRefuelingVariables = { id: "r1", userId: "u1", vehicleId: "v1", input };
const stored: Refueling = { ...input, id: "r1", vehicleId: "v1", createdAt: "", receiptPath: null };
const checkError = { code: "23514", message: "violates check constraint" };
const dayOdometerError = {
  code: "23505",
  message: 'duplicate key value violates "refuelings_vehicle_day_odometer_key"',
};
const pkeyError = { code: "23505", message: 'duplicate key value violates "refuelings_pkey"' };

let queryClient: QueryClient;

/** The refueling the server rejected, as it waits in the queue for the correction. */
async function queueFailed() {
  createMock.mockRejectedValueOnce(checkError);
  await new MutationObserver<SentRefueling, SendError, CreateRefuelingVariables>(queryClient, {
    mutationKey: QUEUE_REFUELING_MUTATION_KEY,
  })
    .mutate(failed)
    .catch(() => undefined);
}

/** Status of each queued mutation of r1, e.g. ["error"] while the failed one is there. */
const queueOfR1 = () =>
  queryClient
    .getMutationCache()
    .findAll({ mutationKey: QUEUE_REFUELING_MUTATION_KEY })
    .map((mutation) => mutation.state.status);

const wrapper = (props: { children: ReactNode }) =>
  createElement(
    QueryClientProvider,
    { client: queryClient },
    createElement(UserIdProvider, { ...props, userId: "u1" }),
  );

async function submitCorrection(): Promise<SavedAs | null> {
  const { result } = await renderHook(() => useCorrectRefuelingForm(vehicle, [], failed), {
    wrapper,
  });
  let savedAs: SavedAs | null = null;
  await act(async () => {
    savedAs = await result.current.submit();
  });
  return savedAs;
}

beforeEach(async () => {
  createMock.mockReset();
  getMock.mockReset();
  jest.mocked(listRefuelings).mockReset().mockResolvedValue([]);
  jest.mocked(loadUserId).mockResolvedValue("u1");
  mockReceiptEdits = 0;
  queryClient = new QueryClient();
  registerCreateRefuelingDefaults(queryClient);
  registerQueueRefuelingDefaults(queryClient);
  await queueFailed();
});

afterEach(() => {
  // Cleared first, so going online sends no paused one after the test.
  queryClient.clear();
  onlineManager.setOnline(true);
});

it("saves the correction online, and the failed one goes", async () => {
  createMock.mockResolvedValue(stored);
  await expect(submitCorrection()).resolves.toBe("saved");
  expect(queueOfR1()).toEqual([]);
});

it("queues the correction offline in place of the failed one, never twice", async () => {
  onlineManager.setOnline(false);
  await expect(submitCorrection()).resolves.toBe("queued");
  expect(queueOfR1()).toEqual(["pending"]);
});

it.each([
  ["an odometer the database refuses", dayOdometerError],
  ["a rejection", checkError],
])("keeps the failed one after %s", async (_case, error) => {
  createMock.mockRejectedValue(error);
  await expect(submitCorrection()).resolves.toBeNull();
  expect(createMock).toHaveBeenCalledTimes(2);
  expect(queueOfR1()).toEqual(["error"]);
});

it("lets the failed one go when the row exists with other values", async () => {
  createMock.mockRejectedValue(pkeyError);
  getMock.mockResolvedValue({ ...stored, odometerKm: 55100 });
  await expect(submitCorrection()).resolves.toBeNull();
  expect(queueOfR1()).toEqual([]);
});

it("drops the error above the save button when the user changes the photo", async () => {
  createMock.mockRejectedValue(checkError);
  const hook = await renderHook(() => useCorrectRefuelingForm(vehicle, [], failed), { wrapper });
  await act(async () => {
    await hook.result.current.submit();
  });
  const shown = hook.result.current.submitError;
  expect(shown).toBeDefined();

  await hook.rerender({});
  expect(hook.result.current.submitError).toBe(shown);

  mockReceiptEdits = 1;
  await hook.rerender({});
  expect(hook.result.current.submitError).toBeUndefined();
});

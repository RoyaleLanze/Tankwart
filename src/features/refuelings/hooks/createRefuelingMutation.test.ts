import { hydrate, type MutationKey, MutationObserver, QueryClient } from "@tanstack/react-query";

import { loadUserId } from "@/features/auth/api/authApi";

import { createRefueling, getRefueling } from "../api/refuelingsApi";
import { SendError } from "../logic/sendError";
import type { Refueling, RefuelingInput } from "../types";
import {
  CREATE_REFUELING_MUTATION_KEY,
  type CreateRefuelingVariables,
  QUEUE_REFUELING_MUTATION_KEY,
  registerCreateRefuelingDefaults,
  resumeQueuedRefuelings,
  shouldPersistMutation,
} from "./createRefuelingMutation";
import { refuelingsKey } from "./useRefuelings";

// Factory mocks: automocking would load the modules and with them the Supabase client.
jest.mock("../api/refuelingsApi", () => ({ createRefueling: jest.fn(), getRefueling: jest.fn() }));
jest.mock("@/features/auth/api/authApi", () => ({ loadUserId: jest.fn() }));
const createMock = jest.mocked(createRefueling);
const getMock = jest.mocked(getRefueling);
const userIdMock = jest.mocked(loadUserId);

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
const variables: CreateRefuelingVariables = { id: "r-uuid", userId: "u1", vehicleId: "v1", input };
const stored: Refueling = {
  ...input,
  id: "r-uuid",
  vehicleId: "v1",
  createdAt: "2026-11-20",
  receiptPath: null,
};
const networkError = { code: "", message: "TypeError: Network request failed" };
const pkeyError = { code: "23505", message: 'duplicate key value violates "refuelings_pkey"' };

/** Runs a mutation the way useMutation does: by key only, without a mutationFn of its own. */
function run(
  queryClient: QueryClient,
  mutationKey: MutationKey = CREATE_REFUELING_MUTATION_KEY,
  sent: CreateRefuelingVariables = variables,
) {
  // No wait between retries, so the test does not need fake timers.
  return new MutationObserver<Refueling, Error, CreateRefuelingVariables>(queryClient, {
    mutationKey,
    retryDelay: 0,
  }).mutate(sent);
}

let queryClient: QueryClient;

beforeEach(() => {
  createMock.mockReset();
  getMock.mockReset();
  userIdMock.mockReset().mockResolvedValue("u1");
  queryClient = new QueryClient();
  registerCreateRefuelingDefaults(queryClient);
});

// Ends the garbage collection timers, which would keep Jest running for 5 minutes.
afterEach(() => queryClient.clear());

describe("sending", () => {
  it("saves with the id, vehicle and input and loads that vehicle's list again", async () => {
    createMock.mockResolvedValue(stored);
    const invalidate = jest.spyOn(queryClient, "invalidateQueries");
    await expect(run(queryClient)).resolves.toBe(stored);
    expect(createMock).toHaveBeenCalledWith("r-uuid", "v1", input);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: refuelingsKey("v1") });
  });

  it.each([
    ["another user is signed in", "u2"],
    ["nobody is signed in", null],
  ])("never inserts when %s", async (_case, currentUser) => {
    userIdMock.mockResolvedValue(currentUser);
    await expect(run(queryClient)).rejects.toEqual(new SendError("foreignUser"));
    expect(createMock).not.toHaveBeenCalled();
  });

  it("takes an existing own row with this id as saved (lost response)", async () => {
    createMock.mockRejectedValue(pkeyError);
    getMock.mockResolvedValue(stored);
    await expect(run(queryClient)).resolves.toBe(stored);
    expect(getMock).toHaveBeenCalledWith("r-uuid");
  });

  it("rejects when the id exists but RLS hides the row (someone else's)", async () => {
    createMock.mockRejectedValue(pkeyError);
    getMock.mockResolvedValue(null);
    await expect(run(queryClient)).rejects.toEqual(new SendError("rejected"));
  });

  it("turns a duplicate odometer into its code", async () => {
    createMock.mockRejectedValue({
      code: "23505",
      message: 'violates "refuelings_vehicle_day_odometer_key"',
    });
    await expect(run(queryClient)).rejects.toEqual(new SendError("odometerDuplicateSameDay"));
  });

  it("does not retry from the form, the form shows the error", async () => {
    createMock.mockRejectedValue(networkError);
    await expect(run(queryClient)).rejects.toEqual(new SendError("network"));
    expect(createMock).toHaveBeenCalledTimes(1);
  });
});

describe("queued refuelings", () => {
  it("retries network errors three times", async () => {
    createMock.mockRejectedValue(networkError);
    await expect(run(queryClient, QUEUE_REFUELING_MUTATION_KEY)).rejects.toEqual(
      new SendError("network"),
    );
    expect(createMock).toHaveBeenCalledTimes(4);
  });

  it("never retries an answer of the server", async () => {
    createMock.mockRejectedValue({ code: "23514", message: "check" });
    await expect(run(queryClient, QUEUE_REFUELING_MUTATION_KEY)).rejects.toBeInstanceOf(SendError);
    expect(createMock).toHaveBeenCalledTimes(1);
  });

  it("keeps a failed one, but removes one of another user", async () => {
    createMock.mockRejectedValue({ code: "23514", message: "check" });
    await run(queryClient, QUEUE_REFUELING_MUTATION_KEY).catch(() => undefined);
    expect(queryClient.getMutationCache().getAll()).toHaveLength(1);
    userIdMock.mockResolvedValue("u2");
    const other = { ...variables, id: "other-uuid" };
    await run(queryClient, QUEUE_REFUELING_MUTATION_KEY, other).catch(() => undefined);
    const left = queryClient.getMutationCache().getAll();
    expect(left.map((mutation) => mutation.state.variables)).toEqual([variables]);
  });

  it("continues a restored one that was waiting or being sent", async () => {
    createMock.mockResolvedValue(stored);
    hydrate(queryClient, {
      queries: [],
      mutations: [
        {
          mutationKey: QUEUE_REFUELING_MUTATION_KEY,
          state: {
            status: "pending",
            variables,
            isPaused: false,
            context: undefined,
            data: undefined,
            error: null,
            failureCount: 0,
            failureReason: null,
            submittedAt: 0,
          },
        },
      ],
    });
    resumeQueuedRefuelings(queryClient);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(createMock).toHaveBeenCalledWith("r-uuid", "v1", input);
  });
});

describe("shouldPersistMutation", () => {
  function mutationOf(mutationKey: MutationKey, status: "pending" | "error" | "success") {
    const mutation = queryClient
      .getMutationCache()
      .build<unknown, Error, unknown, unknown>(queryClient, { mutationKey });
    mutation.state.status = status;
    return mutation;
  }

  it("stores queued refuelings that wait or failed", () => {
    expect(shouldPersistMutation(mutationOf(QUEUE_REFUELING_MUTATION_KEY, "pending"))).toBe(true);
    expect(shouldPersistMutation(mutationOf(QUEUE_REFUELING_MUTATION_KEY, "error"))).toBe(true);
  });

  it("stores neither sent ones nor saves from the open form", () => {
    expect(shouldPersistMutation(mutationOf(QUEUE_REFUELING_MUTATION_KEY, "success"))).toBe(false);
    expect(shouldPersistMutation(mutationOf(CREATE_REFUELING_MUTATION_KEY, "error"))).toBe(false);
  });
});

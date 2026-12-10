import { MutationObserver, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook } from "@testing-library/react-native";
import { createElement, type ReactNode } from "react";

import { loadUserId } from "@/features/auth/api/authApi";

import { createRefueling, getRefueling } from "../api/refuelingsApi";
import { failedSendOutcome } from "../logic/saveOutcome";
import { SendError, type SendErrorCode, sendErrorCodeOf } from "../logic/sendError";
import { sendFailureText } from "../messages";
import type { Refueling, RefuelingInput } from "../types";
import {
  CREATE_REFUELING_MUTATION_KEY,
  type CreateRefuelingVariables,
  registerCreateRefuelingDefaults,
  useCreateRefueling,
  type SentRefueling,
} from "./createRefuelingMutation";
import { refuelingsKey } from "./refuelingsKey";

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
const odometerError = { code: "23505", message: 'violates "refuelings_vehicle_day_odometer_key"' };
const otherUniqueError = { code: "23505", message: 'violates "refuelings_other_key"' };

/** Runs the mutation the way useMutation does: by key only, without a mutationFn of its own. */
function run(queryClient: QueryClient) {
  return new MutationObserver<SentRefueling, SendError, CreateRefuelingVariables>(queryClient, {
    mutationKey: CREATE_REFUELING_MUTATION_KEY,
  }).mutate(variables);
}

async function expectSendError(promise: Promise<unknown>, code: SendErrorCode) {
  await expect(promise).rejects.toBeInstanceOf(SendError);
  await expect(promise).rejects.toMatchObject({ code });
}

let queryClient: QueryClient;
let invalidate: jest.SpyInstance;

beforeEach(() => {
  createMock.mockReset();
  getMock.mockReset();
  userIdMock.mockReset().mockResolvedValue("u1");
  queryClient = new QueryClient();
  registerCreateRefuelingDefaults(queryClient);
  invalidate = jest.spyOn(queryClient, "invalidateQueries");
});

// Ends the garbage collection timers, which would keep Jest running for 5 minutes.
afterEach(() => queryClient.clear());

describe("sending", () => {
  it("saves with the id, vehicle and input, without reading back", async () => {
    createMock.mockResolvedValue(stored);
    await expect(run(queryClient)).resolves.toEqual({ row: stored, wasReadBack: false });
    expect(createMock).toHaveBeenCalledWith("r-uuid", "v1", input);
    expect(getMock).not.toHaveBeenCalled();
  });

  it.each([
    ["another user is signed in", "u2"],
    ["nobody is signed in", null],
  ])("never inserts or reads when %s", async (_case, currentUser) => {
    userIdMock.mockResolvedValue(currentUser);
    await expectSendError(run(queryClient), "foreignUser");
    expect(createMock).not.toHaveBeenCalled();
    expect(getMock).not.toHaveBeenCalled();
  });

  it("does not insert when the session cannot be loaded", async () => {
    userIdMock.mockRejectedValue(new TypeError("Network request failed"));
    await expectSendError(run(queryClient), "network");
    expect(createMock).not.toHaveBeenCalled();
  });

  it("does not insert when the session cannot be renewed", async () => {
    userIdMock.mockRejectedValue({ name: "AuthApiError", code: "refresh_token_not_found" });
    await expectSendError(run(queryClient), "sessionExpired");
    expect(createMock).not.toHaveBeenCalled();
  });

  it.each<[string, object, SendErrorCode]>([
    ["a duplicate odometer", odometerError, "odometerDuplicateSameDay"],
    ["a lost request", networkError, "network"],
    ["another unique constraint", otherUniqueError, "rejected"],
    ["a refused token (PostgREST)", { code: "PGRST301", message: "JWT expired" }, "sessionExpired"],
  ])("turns %s into its code without reading back", async (_case, error, code) => {
    createMock.mockRejectedValue(error);
    await expectSendError(run(queryClient), code);
    expect(createMock).toHaveBeenCalledTimes(1); // no silent retry, the form shows the error
    expect(getMock).not.toHaveBeenCalled();
  });
});

describe("the text the form shows for an expired session", () => {
  it("is the sign-in text, from a real server error through the form's outcome", async () => {
    createMock.mockRejectedValue({ code: "PGRST301", message: "JWT expired" });
    const error = await run(queryClient).catch((caught: unknown) => caught);
    expect(failedSendOutcome(sendErrorCodeOf(error), sendFailureText)).toEqual({
      status: "failed",
      message: sendFailureText("sessionExpired"),
    });
  });
});

describe("reading back after the id existed", () => {
  beforeEach(() => createMock.mockRejectedValue(pkeyError));

  it("takes an own row with this id as sent (lost response)", async () => {
    getMock.mockResolvedValue(stored);
    await expect(run(queryClient)).resolves.toEqual({ row: stored, wasReadBack: true });
    expect(getMock).toHaveBeenCalledWith("r-uuid");
  });

  it("rejects when RLS hides the row (someone else's id)", async () => {
    getMock.mockResolvedValue(null);
    await expectSendError(run(queryClient), "rejected");
  });

  it.each([
    ["a lost request", networkError],
    ["a server answer", { code: "42501", message: "rls" }],
  ])("treats a failed read (%s) as network, so the user can retry", async (_case, error) => {
    getMock.mockRejectedValue(error);
    await expectSendError(run(queryClient), "network");
  });
});

describe("loading the list again", () => {
  it("invalidates only this vehicle's list, once", async () => {
    createMock.mockResolvedValue(stored);
    await run(queryClient);
    expect(invalidate).toHaveBeenCalledTimes(1);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: refuelingsKey("v1") });
  });

  it("does not invalidate when sending fails", async () => {
    createMock.mockRejectedValue(networkError);
    await expect(run(queryClient)).rejects.toBeInstanceOf(SendError);
    expect(invalidate).not.toHaveBeenCalled();
  });

  it("stays pending until the list is loaded again", async () => {
    createMock.mockResolvedValue(stored);
    let finishInvalidation: () => void = () => {};
    invalidate.mockReturnValue(
      new Promise<void>((resolve) => {
        finishInvalidation = resolve;
      }),
    );
    const onSettled = jest.fn();
    run(queryClient).then(onSettled);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(onSettled).not.toHaveBeenCalled();
    finishInvalidation();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(onSettled).toHaveBeenCalledWith({ row: stored, wasReadBack: false });
  });
});

describe("useCreateRefueling", () => {
  it("runs the sending registered for its mutationKey", async () => {
    createMock.mockResolvedValue(stored);
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(QueryClientProvider, { client: queryClient }, children);
    const { result } = await renderHook(() => useCreateRefueling(), { wrapper });
    await result.current.mutateAsync(variables);
    expect(createMock).toHaveBeenCalledWith("r-uuid", "v1", input);
    const mutation = queryClient
      .getMutationCache()
      .find({ mutationKey: CREATE_REFUELING_MUTATION_KEY });
    expect(mutation?.state.status).toBe("success");
  });
});

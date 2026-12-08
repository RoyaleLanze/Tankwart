import {
  MutationObserver,
  onlineManager,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react-native";
import { createElement, type ReactNode } from "react";

import { loadUserId } from "@/features/auth/api/authApi";

import { createRefueling } from "../api/refuelingsApi";
import type { SendError } from "../logic/sendError";
import type { Refueling, RefuelingInput } from "../types";
import type { CreateRefuelingVariables, SentRefueling } from "./createRefuelingMutation";
import { useFailedRefuelingActions, useFailedRefuelingValues } from "./failedRefuelings";
import {
  QUEUE_REFUELING_MUTATION_KEY,
  registerQueueRefuelingDefaults,
} from "./queueRefuelingMutation";

// Factory mocks: automocking would load the modules and with them the Supabase client.
jest.mock("../api/refuelingsApi", () => ({
  createRefueling: jest.fn(),
  getRefueling: jest.fn(),
  listRefuelings: jest.fn(),
}));
jest.mock("@/features/auth/api/authApi", () => ({ loadUserId: jest.fn() }));
jest.mock("@/features/auth/hooks/sessionContext", () => ({ useUserId: () => "u1" }));
const createMock = jest.mocked(createRefueling);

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
const variables: CreateRefuelingVariables = { id: "r1", userId: "u1", vehicleId: "v1", input };
const stored: Refueling = { ...input, id: "r1", vehicleId: "v1", createdAt: "", receiptPath: null };
const checkError = { code: "23514", message: "violates check constraint" };

let queryClient: QueryClient;

function queue(sent: CreateRefuelingVariables = variables) {
  return new MutationObserver<SentRefueling, SendError, CreateRefuelingVariables>(queryClient, {
    mutationKey: QUEUE_REFUELING_MUTATION_KEY,
  }).mutate(sent);
}

/** A queued refueling the server rejected, as it stays in the queue. */
async function queueFailed(sent: CreateRefuelingVariables = variables) {
  createMock.mockRejectedValueOnce(checkError);
  await queue(sent).catch(() => undefined);
}

const statuses = () =>
  queryClient
    .getMutationCache()
    .getAll()
    .map((m) => m.state.status);
const wrapper = ({ children }: { children: ReactNode }) =>
  createElement(QueryClientProvider, { client: queryClient }, children);

beforeEach(() => {
  createMock.mockReset();
  jest.mocked(loadUserId).mockResolvedValue("u1");
  queryClient = new QueryClient();
  registerQueueRefuelingDefaults(queryClient);
});

afterEach(() => {
  onlineManager.setOnline(true);
  queryClient.clear();
});

describe("discard", () => {
  it("removes the failed refueling", async () => {
    await queueFailed();
    const { result } = await renderHook(() => useFailedRefuelingActions(), { wrapper });
    result.current.discard("r1");
    expect(statuses()).toEqual([]);
  });

  it("keeps a waiting one with the same id, as after correcting offline", async () => {
    await queueFailed();
    onlineManager.setOnline(false);
    queue({ ...variables, input: { ...input, odometerKm: 55130 } }).catch(() => undefined);
    const { result } = await renderHook(() => useFailedRefuelingActions(), { wrapper });
    result.current.discard("r1");
    expect(statuses()).toEqual(["pending"]);
  });
});

describe("resend", () => {
  it("sends the same values again, and the failed one goes", async () => {
    await queueFailed();
    createMock.mockResolvedValue(stored);
    const { result } = await renderHook(() => useFailedRefuelingActions(), { wrapper });
    await act(async () => result.current.resend("r1"));
    expect(createMock).toHaveBeenLastCalledWith("r1", "v1", input);
    expect(statuses()).toEqual(["success"]);
  });

  it("waits as a queued one while offline", async () => {
    await queueFailed();
    onlineManager.setOnline(false);
    const { result } = await renderHook(() => useFailedRefuelingActions(), { wrapper });
    await act(async () => result.current.resend("r1"));
    expect(statuses()).toEqual(["pending"]);
    expect(createMock).toHaveBeenCalledTimes(1);
  });
});

describe("useFailedRefuelingValues", () => {
  it("reads the failed values once, so they stay after the failed one is removed", async () => {
    await queueFailed();
    const { result, rerender } = await renderHook(() => useFailedRefuelingValues("r1"), {
      wrapper,
    });
    queryClient.getMutationCache().clear();
    await rerender({});
    expect(result.current).toEqual(variables);
  });

  it("finds none of another user", async () => {
    // Recorded by u2, who was signed in when it failed.
    jest.mocked(loadUserId).mockResolvedValueOnce("u2");
    await queueFailed({ ...variables, userId: "u2" });
    expect(statuses()).toEqual(["error"]);
    const { result } = await renderHook(() => useFailedRefuelingValues("r1"), { wrapper });
    expect(result.current).toBeUndefined();
  });
});

import {
  MutationObserver,
  onlineManager,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react-native";
import { createElement, type ReactNode } from "react";

import { loadUserId } from "@/features/auth/api/authApi";

import { createRefueling, getRefueling, listRefuelings } from "../api/refuelingsApi";
import type { SendError } from "../logic/sendError";
import type { Refueling, RefuelingInput } from "../types";
import type { CreateRefuelingVariables, SentRefueling } from "./createRefuelingMutation";
import { useFailedRefuelingActions, useFailedRefuelingValues } from "./failedRefuelings";
import {
  QUEUE_REFUELING_MUTATION_KEY,
  registerQueueRefuelingDefaults,
} from "./queueRefuelingMutation";
import { refuelingsKey } from "./refuelingsKey";

// Factory mocks: automocking would load the modules and with them the Supabase client.
jest.mock("../api/refuelingsApi", () => ({
  createRefueling: jest.fn(),
  getRefueling: jest.fn(),
  listRefuelings: jest.fn(),
}));
jest.mock("@/features/auth/api/authApi", () => ({ loadUserId: jest.fn() }));
jest.mock("@/features/auth/hooks/sessionContext", () => ({ useUserId: () => "u1" }));
const createMock = jest.mocked(createRefueling);
const getMock = jest.mocked(getRefueling);
const listMock = jest.mocked(listRefuelings);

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
const pkeyError = { code: "23505", message: 'duplicate key value violates "refuelings_pkey"' };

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

/** A refueling that waits for the network, as queued offline. */
function queueWaiting(sent: CreateRefuelingVariables = variables) {
  onlineManager.setOnline(false);
  queue(sent).catch(() => undefined);
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
const statuses = () =>
  queryClient
    .getMutationCache()
    .getAll()
    .map((m) => m.state.status);
const idsInQueue = () =>
  queryClient
    .getMutationCache()
    .getAll()
    .map((m) => (m.state.variables as CreateRefuelingVariables).id);
const wrapper = ({ children }: { children: ReactNode }) =>
  createElement(QueryClientProvider, { client: queryClient }, children);

beforeEach(() => {
  createMock.mockReset();
  getMock.mockReset();
  jest.mocked(loadUserId).mockResolvedValue("u1");
  queryClient = new QueryClient();
  registerQueueRefuelingDefaults(queryClient);
});

afterEach(() => {
  // Cleared first, so going online sends no paused one after the test.
  queryClient.clear();
  onlineManager.setOnline(true);
});

async function renderActions() {
  const { result } = await renderHook(() => useFailedRefuelingActions(), { wrapper });
  return result.current;
}

describe("discard", () => {
  it("removes the failed refueling", async () => {
    await queueFailed();
    (await renderActions()).discard("r1");
    expect(statuses()).toEqual([]);
  });

  it("keeps a waiting one with the same id, as after correcting offline", async () => {
    await queueFailed();
    queueWaiting({ ...variables, input: { ...input, odometerKm: 55130 } });
    (await renderActions()).discard("r1");
    expect(statuses()).toEqual(["pending"]);
  });

  it("removes only the refueling with that id", async () => {
    await queueFailed();
    await queueFailed({ ...variables, id: "r2" });
    (await renderActions()).discard("r1");
    expect(idsInQueue()).toEqual(["r2"]);
  });

  it("does nothing for an unknown id", async () => {
    await queueFailed();
    (await renderActions()).discard("unknown");
    expect(statuses()).toEqual(["error"]);
  });

  it("leaves a waiting one alone when nothing failed", async () => {
    queueWaiting();
    (await renderActions()).discard("r1");
    expect(statuses()).toEqual(["pending"]);
  });
});

describe("resend", () => {
  // A cached list that cannot be reloaded: a sent one then stays in the queue as "success".
  beforeEach(() => {
    queryClient.setQueryData(refuelingsKey("v1"), []);
    listMock.mockRejectedValue(new TypeError("Network request failed"));
  });

  it("sends the same values again, and the failed one goes", async () => {
    await queueFailed();
    createMock.mockResolvedValue(stored);
    const actions = await renderActions();
    await act(async () => actions.resend("r1"));
    expect(createMock).toHaveBeenLastCalledWith("r1", "v1", input);
    expect(statuses()).toEqual(["success"]);
  });

  it("keeps exactly one failed entry when it fails again", async () => {
    await queueFailed();
    createMock.mockRejectedValue(checkError);
    const actions = await renderActions();
    await act(async () => actions.resend("r1"));
    await act(settle);
    expect(statuses()).toEqual(["error"]);
    expect(createMock).toHaveBeenCalledTimes(2);
  });

  it("sends nothing for an unknown id", async () => {
    await queueFailed();
    const actions = await renderActions();
    await act(async () => actions.resend("unknown"));
    expect(statuses()).toEqual(["error"]);
    expect(createMock).toHaveBeenCalledTimes(1);
  });

  it("sends nothing for one that only waits", async () => {
    queueWaiting();
    const actions = await renderActions();
    await act(async () => actions.resend("r1"));
    expect(statuses()).toEqual(["pending"]);
    expect(createMock).not.toHaveBeenCalled();
  });

  it("sends once the device is online again", async () => {
    await queueFailed();
    onlineManager.setOnline(false);
    createMock.mockResolvedValue(stored);
    const actions = await renderActions();
    await act(async () => actions.resend("r1"));
    await act(async () => onlineManager.setOnline(true));
    await act(settle);
    expect(statuses()).toEqual(["success"]);
    expect(createMock).toHaveBeenCalledTimes(2);
  });

  it("counts a row that arrived meanwhile as sent, without a second one", async () => {
    await queueFailed();
    createMock.mockRejectedValue(pkeyError);
    getMock.mockResolvedValue(stored);
    const actions = await renderActions();
    await act(async () => actions.resend("r1"));
    await act(settle);
    expect(statuses()).toEqual(["success"]);
    expect(getMock).toHaveBeenCalledWith("r1");
  });

  it("waits as a queued one while offline", async () => {
    await queueFailed();
    onlineManager.setOnline(false);
    const actions = await renderActions();
    await act(async () => actions.resend("r1"));
    expect(statuses()).toEqual(["pending"]);
    expect(createMock).toHaveBeenCalledTimes(1);
  });
});

describe("useFailedRefuelingValues", () => {
  it("reads the failed values and reason once, so they stay after it is removed", async () => {
    await queueFailed();
    const { result, rerender } = await renderHook(() => useFailedRefuelingValues("r1"), {
      wrapper,
    });
    queryClient.getMutationCache().clear();
    await rerender({});
    expect(result.current).toEqual({ ...variables, syncError: "rejected" });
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

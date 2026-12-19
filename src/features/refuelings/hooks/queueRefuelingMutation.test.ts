import {
  dehydrate,
  type DehydratedState,
  hydrate,
  MutationObserver,
  type MutationState,
  onlineManager,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { renderHook } from "@testing-library/react-native";
import { createElement, type ReactNode } from "react";

import { loadUserId } from "@/features/auth/api/authApi";
import { UserIdProvider } from "@/features/auth/hooks/sessionContext";

import { createRefueling, getRefueling, listRefuelings } from "../api/refuelingsApi";
import { MAX_SESSION_RETRIES, SendError, type SendErrorCode } from "../logic/sendError";
import type { Refueling, RefuelingInput } from "../types";
import {
  CREATE_REFUELING_MUTATION_KEY,
  type CreateRefuelingVariables,
  registerCreateRefuelingDefaults,
  type SentRefueling,
} from "./createRefuelingMutation";
import {
  QUEUE_REFUELING_MUTATION_KEY,
  registerQueueRefuelingDefaults,
  removeQueuedOfVehicle,
  resumeQueuedRefuelings,
  shouldPersistMutation,
  useQueuedRefuelings,
  useUnsentRefuelingCount,
} from "./queueRefuelingMutation";
import { refuelingsKey } from "./refuelingsKey";

// Factory mocks: automocking would load the modules and with them the Supabase client.
jest.mock("../api/refuelingsApi", () => ({
  createRefueling: jest.fn(),
  getRefueling: jest.fn(),
  listRefuelings: jest.fn(),
}));
jest.mock("@/features/auth/api/authApi", () => ({ loadUserId: jest.fn() }));
const createMock = jest.mocked(createRefueling);
const getMock = jest.mocked(getRefueling);
const listMock = jest.mocked(listRefuelings);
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
const checkError = { code: "23514", message: "violates check constraint", details: "secret" };
const pkeyError = { code: "23505", message: 'duplicate key value violates "refuelings_pkey"' };

/** Queues a refueling the way useMutation does: by key only, no wait between retries. */
function queue(sent: CreateRefuelingVariables = variables) {
  return new MutationObserver<SentRefueling, SendError, CreateRefuelingVariables>(queryClient, {
    mutationKey: QUEUE_REFUELING_MUTATION_KEY,
    retryDelay: 0,
  }).mutate(sent);
}

async function expectSendError(promise: Promise<unknown>, code: SendErrorCode) {
  await expect(promise).rejects.toMatchObject({ code });
}

const queued = () => queryClient.getMutationCache().getAll();
const wrapper = ({ children }: { children: ReactNode }) =>
  createElement(QueryClientProvider, { client: queryClient }, children);
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
/** An empty list of vehicle v1 in the cache, as Home has it; only a cached list is reloaded. */
const cacheEmptyList = () => queryClient.setQueryData(refuelingsKey("v1"), []);

let queryClient: QueryClient;

beforeEach(() => {
  createMock.mockReset();
  getMock.mockReset();
  listMock.mockReset();
  userIdMock.mockReset().mockResolvedValue("u1");
  queryClient = new QueryClient();
  registerCreateRefuelingDefaults(queryClient);
  registerQueueRefuelingDefaults(queryClient);
});

afterEach(() => {
  // Cleared first, so going online sends no paused one after the test.
  queryClient.clear();
  onlineManager.setOnline(true);
});

describe("retrying", () => {
  it("keeps retrying network errors until it is sent", async () => {
    for (let i = 0; i < 5; i++) createMock.mockRejectedValueOnce(networkError);
    createMock.mockResolvedValue(stored);
    await expect(queue()).resolves.toEqual({ row: stored, wasReadBack: false });
    expect(createMock).toHaveBeenCalledTimes(6);
  });

  it("gives up on an expired session after the limit and keeps the refueling", async () => {
    createMock.mockRejectedValue({ code: "PGRST303", message: "JWT expired" });
    await expectSendError(queue(), "sessionExpired");
    expect(createMock).toHaveBeenCalledTimes(MAX_SESSION_RETRIES + 1);
    expect(queued()).toHaveLength(1);
  });

  it("keeps retrying a rate limit beyond the session limit, as a lost request", async () => {
    const rateLimited = { name: "AuthApiError", code: "over_request_rate_limit", status: 429 };
    for (let i = 0; i <= MAX_SESSION_RETRIES; i++) userIdMock.mockRejectedValueOnce(rateLimited);
    createMock.mockResolvedValue(stored);
    await expect(queue()).resolves.toEqual({ row: stored, wasReadBack: false });
    expect(createMock).toHaveBeenCalledTimes(1);
  });

  it("never retries an answer of the server", async () => {
    createMock.mockRejectedValue(checkError);
    await expectSendError(queue(), "rejected");
    expect(createMock).toHaveBeenCalledTimes(1);
  });

  it("keeps waiting while the session cannot be renewed, then sends once", async () => {
    const refused = { name: "AuthApiError", code: "refresh_token_not_found" };
    userIdMock.mockRejectedValueOnce(refused).mockRejectedValueOnce(refused);
    createMock.mockRejectedValueOnce({ code: "PGRST303", message: "JWT expired" });
    createMock.mockResolvedValue(stored);
    await expect(queue()).resolves.toEqual({ row: stored, wasReadBack: false });
    expect(createMock).toHaveBeenCalledTimes(2);
  });

  it("never sends one removed while a retry waited (signed out)", async () => {
    createMock.mockImplementationOnce(async () => {
      queryClient.getMutationCache().clear();
      throw networkError;
    });
    await expectSendError(queue(), "foreignUser");
    expect(createMock).toHaveBeenCalledTimes(1);
  });
});

describe("reading back after the id existed", () => {
  beforeEach(() => createMock.mockRejectedValue(pkeyError));

  it("counts a row with the queued values as sent", async () => {
    getMock.mockResolvedValue(stored);
    await expect(queue()).resolves.toEqual({ row: stored, wasReadBack: true });
  });

  it("does not count a row with other values as sent, and keeps it as failed", async () => {
    getMock.mockResolvedValue({ ...stored, odometerKm: 55000 });
    await expectSendError(queue(), "differs");
    const { result } = await renderHook(() => useQueuedRefuelings(), { wrapper });
    expect(result.current).toEqual([
      expect.objectContaining({ syncState: "failed", syncError: "differs" }),
    ]);
  });
});

describe("another user", () => {
  it("keeps a failed one, but removes one of another user at once", async () => {
    createMock.mockRejectedValue(checkError);
    await queue().catch(() => undefined);
    userIdMock.mockResolvedValue("u2");
    await queue({ ...variables, id: "other-uuid" }).catch(() => undefined);
    expect(queued().map((mutation) => mutation.state.variables)).toEqual([variables]);
  });
});

describe("removeQueuedOfVehicle", () => {
  it("drops the ones of that vehicle and keeps the others", async () => {
    createMock.mockRejectedValue(checkError);
    await queue().catch(() => undefined);
    await queue({ ...variables, id: "second-uuid" }).catch(() => undefined);
    const other = { ...variables, id: "other-uuid", vehicleId: "v2" };
    await queue(other).catch(() => undefined);
    expect(queued()).toHaveLength(3);
    removeQueuedOfVehicle(queryClient, "v1");
    expect(queued().map((mutation) => mutation.state.variables)).toEqual([other]);
  });
});

describe("restoring", () => {
  type RestoredState = DehydratedState["mutations"][number]["state"];

  /** One queued refueling in a stored cache, as the persister reads it back. */
  function restore(client: QueryClient, state: Partial<RestoredState>) {
    hydrate(client, {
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
            ...state,
          },
        },
      ],
    });
    resumeQueuedRefuelings(client);
  }

  it("continues a restored one that was being sent", async () => {
    createMock.mockResolvedValue(stored);
    restore(queryClient, {});
    await settle();
    expect(createMock).toHaveBeenCalledTimes(1);
    expect(createMock).toHaveBeenCalledWith("r-uuid", "v1", input);
  });

  it("sends a restored paused one only once online, and only once", async () => {
    createMock.mockResolvedValue(stored);
    queryClient.mount();
    onlineManager.setOnline(false);
    restore(queryClient, { isPaused: true });
    await settle();
    expect(createMock).not.toHaveBeenCalled();
    onlineManager.setOnline(true);
    await queryClient.resumePausedMutations();
    await settle();
    expect(createMock).toHaveBeenCalledTimes(1);
    queryClient.unmount();
  });

  it("neither sends nor drops a restored failed one", async () => {
    restore(queryClient, { status: "error", error: { code: "rejected" } as SendError });
    await settle();
    expect(createMock).not.toHaveBeenCalled();
    expect(queued()).toHaveLength(1);
  });

  it("drops a restored one when nobody is signed in, also from the device", async () => {
    userIdMock.mockResolvedValue(null);
    restore(queryClient, {});
    await settle();
    expect(createMock).not.toHaveBeenCalled();
    expect(queued()).toHaveLength(0);
    expect(storedCache(queryClient).mutations).toEqual([]);
  });

  it("sends one queued offline exactly once after a restart", async () => {
    createMock.mockResolvedValue(stored);
    onlineManager.setOnline(false);
    queue().catch(() => undefined);
    await settle();
    const restarted = new QueryClient();
    registerQueueRefuelingDefaults(restarted);
    restarted.mount();
    hydrate(restarted, storedCache(queryClient));
    resumeQueuedRefuelings(restarted);
    onlineManager.setOnline(true);
    await settle();
    expect(createMock).toHaveBeenCalledTimes(1);
    expect(storedCache(restarted).mutations).toEqual([]);
    restarted.unmount();
    restarted.clear();
  });
});

/** The cache as the persister writes it: dehydrated and turned into JSON. */
function storedCache(client: QueryClient) {
  const dehydrated = dehydrate(client, {
    shouldDehydrateQuery: () => false,
    shouldDehydrateMutation: shouldPersistMutation,
  });
  return JSON.parse(JSON.stringify(dehydrated)) as ReturnType<typeof dehydrate>;
}

describe("shouldPersistMutation", () => {
  function mutation(mutationKey: readonly string[], status: "pending" | "error" | "success") {
    const state: MutationState = {
      status,
      variables,
      isPaused: false,
      context: undefined,
      data: undefined,
      error: null,
      failureCount: 0,
      failureReason: null,
      submittedAt: 0,
    };
    return queryClient.getMutationCache().build(queryClient, { mutationKey }, state);
  }

  it.each([
    ["a waiting refueling", QUEUE_REFUELING_MUTATION_KEY, "pending", true],
    ["a failed refueling", QUEUE_REFUELING_MUTATION_KEY, "error", true],
    ["a sent refueling", QUEUE_REFUELING_MUTATION_KEY, "success", false],
    ["a save from the open form", CREATE_REFUELING_MUTATION_KEY, "pending", false],
    ["another mutation", ["vehicles", "create"], "error", false],
  ] as const)("%s -> %s", (_case, key, status, expected) => {
    expect(shouldPersistMutation(mutation(key, status))).toBe(expected);
  });
});

describe("what is stored on the device", () => {
  it("stores a waiting one with its variables, paused", async () => {
    onlineManager.setOnline(false);
    queue().catch(() => undefined);
    await settle();
    const [mutation] = storedCache(queryClient).mutations;
    expect(mutation.mutationKey).toEqual([...QUEUE_REFUELING_MUTATION_KEY]);
    expect(mutation.state).toMatchObject({ status: "pending", isPaused: true, variables });
    expect(createMock).not.toHaveBeenCalled();
  });

  it("stores a failed one with nothing of the server error but its code", async () => {
    createMock.mockRejectedValue(checkError);
    await queue().catch(() => undefined);
    const { mutations } = storedCache(queryClient);
    expect(mutations).toHaveLength(1);
    expect(mutations[0].state.error).toEqual({ code: "rejected" });
    expect(mutations[0].state.failureReason).toEqual({ code: "rejected" });
    expect(JSON.stringify(mutations)).not.toContain("secret");
  });

  it("stores neither sent ones nor saves from the open form", async () => {
    createMock.mockResolvedValueOnce(stored).mockRejectedValue(checkError);
    listMock.mockResolvedValue([stored]);
    cacheEmptyList();
    await queue();
    await new MutationObserver<SentRefueling, SendError, CreateRefuelingVariables>(queryClient, {
      mutationKey: CREATE_REFUELING_MUTATION_KEY,
    })
      .mutate(variables)
      .catch(() => undefined);
    // The sent one has left the queue; only the form's failed save is in memory.
    expect(queued().map((mutation) => mutation.options.mutationKey)).toEqual([
      [...CREATE_REFUELING_MUTATION_KEY],
    ]);
    expect(storedCache(queryClient).mutations).toEqual([]);
  });
});

describe("after sending", () => {
  /** A loaded list of vehicle v1 that no screen watches, as after leaving the history. */
  function loadListWithoutObserver() {
    return queryClient.fetchQuery({
      queryKey: refuelingsKey("v1"),
      queryFn: () => listMock("v1"),
      retry: false,
    });
  }

  beforeEach(() => createMock.mockResolvedValue(stored));

  it("reloads the list also without a screen on it, then leaves the queue", async () => {
    listMock.mockResolvedValueOnce([]);
    await loadListWithoutObserver();
    let queueSizeWhileReloading = -1;
    listMock.mockImplementationOnce(async () => {
      queueSizeWhileReloading = queued().length;
      return [stored];
    });
    await queue();
    expect(queueSizeWhileReloading).toBe(1);
    expect(queryClient.getQueryData(refuelingsKey("v1"))).toEqual([stored]);
    expect(queued()).toEqual([]);
  });

  it("stays as waiting, not failed, if the list cannot be reloaded", async () => {
    listMock.mockResolvedValueOnce([]).mockRejectedValueOnce(networkError);
    await loadListWithoutObserver();
    await queue();
    expect(queued().map((mutation) => mutation.state.status)).toEqual(["success"]);
    const { result } = await renderHook(() => useQueuedRefuelings(), { wrapper });
    expect(result.current).toEqual([expect.objectContaining({ syncState: "pending" })]);
  });

  it("stays if reloading throws", async () => {
    cacheEmptyList();
    jest.spyOn(queryClient, "fetchQuery").mockRejectedValue(new Error("boom"));
    await queue();
    expect(queued()).toHaveLength(1);
  });

  it("leaves if the list reloaded after sending lacks it, as deleted on another device", async () => {
    listMock.mockResolvedValue([]);
    cacheEmptyList();
    await queue();
    expect(queued()).toEqual([]);
  });

  it("leaves with the next list that has it, and deleting it then brings nothing back", async () => {
    listMock.mockRejectedValueOnce(networkError);
    cacheEmptyList();
    await queue();
    expect(queued()).toHaveLength(1);
    listMock.mockResolvedValueOnce([stored]);
    await loadListWithoutObserver();
    expect(queued()).toEqual([]);
    // Deleted: the list without it loads, and no queued copy waits under its id.
    listMock.mockResolvedValueOnce([]);
    await queryClient.refetchQueries({ queryKey: refuelingsKey("v1") });
    const { result } = await renderHook(() => useQueuedRefuelings(), { wrapper });
    expect(result.current).toEqual([]);
  });

  it("leaves at once if the cached list has it already (read back)", async () => {
    queryClient.setQueryData(refuelingsKey("v1"), [stored]);
    createMock.mockRejectedValue(pkeyError);
    getMock.mockResolvedValue(stored);
    listMock.mockRejectedValue(networkError);
    await queue();
    expect(queued()).toEqual([]);
  });

  it("reloads a list without a queryFn, as restored after a restart", async () => {
    cacheEmptyList();
    listMock.mockResolvedValue([stored]);
    await queue();
    expect(listMock).toHaveBeenCalledWith("v1");
    expect(queued()).toEqual([]);
  });

  it("waits for a load already running instead of cancelling it, then loads again", async () => {
    let finishEarlyLoad: (list: Refueling[]) => void = () => undefined;
    listMock.mockImplementationOnce(() => new Promise((resolve) => (finishEarlyLoad = resolve)));
    listMock.mockResolvedValueOnce([stored]);
    // Started before the insert, as a pull-to-refresh or the form's reload.
    const earlyLoad = loadListWithoutObserver();
    const sending = queue();
    await settle();
    finishEarlyLoad([]);
    await expect(earlyLoad).resolves.toEqual([]);
    await sending;
    expect(listMock).toHaveBeenCalledTimes(2);
    expect(queryClient.getQueryData(refuelingsKey("v1"))).toEqual([stored]);
    expect(queued()).toEqual([]);
  });

  it("creates no list when the cache has none and leaves: any later load has it", async () => {
    await queue();
    expect(listMock).not.toHaveBeenCalled();
    expect(queryClient.getQueryCache().find({ queryKey: refuelingsKey("v1") })).toBeUndefined();
    expect(queued()).toEqual([]);
  });

  it("leaves only after the load that began after the insert, also if both lack it", async () => {
    let finishEarlyLoad: (list: Refueling[]) => void = () => undefined;
    listMock.mockImplementationOnce(() => new Promise((resolve) => (finishEarlyLoad = resolve)));
    let queueSizeInLateLoad = -1;
    listMock.mockImplementationOnce(async () => {
      queueSizeInLateLoad = queued().length;
      return [];
    });
    const earlyLoad = loadListWithoutObserver();
    const sending = queue();
    await settle();
    finishEarlyLoad([]);
    await earlyLoad;
    await sending;
    expect(queueSizeInLateLoad).toBe(1);
    expect(listMock).toHaveBeenCalledTimes(2);
    expect(queued()).toEqual([]);
  });
});

describe("useQueuedRefuelings", () => {
  it("lists a waiting one and a failed one with its reason, but no sent one", async () => {
    createMock.mockResolvedValueOnce(stored).mockRejectedValueOnce(checkError);
    listMock.mockResolvedValue([{ ...stored, id: "sent" }]);
    cacheEmptyList();
    await queue({ ...variables, id: "sent" });
    await queue({ ...variables, id: "failed" }).catch(() => undefined);
    onlineManager.setOnline(false);
    queue({ ...variables, id: "waiting" }).catch(() => undefined);
    const { result } = await renderHook(() => useQueuedRefuelings(), { wrapper });
    expect(result.current).toEqual([
      expect.objectContaining({ id: "failed", syncState: "failed", syncError: "rejected" }),
      expect.objectContaining({ id: "waiting", userId: "u1", syncState: "pending", input }),
    ]);
  });
});

describe("useQueuedRefuelings, more cases", () => {
  it("lists the entry of another user too, with its owner, for the caller to filter", async () => {
    onlineManager.setOnline(false);
    queue({ ...variables, id: "foreign", userId: "u2" }).catch(() => undefined);
    const { result } = await renderHook(() => useQueuedRefuelings(), { wrapper });
    expect(result.current).toEqual([expect.objectContaining({ id: "foreign", userId: "u2" })]);
  });

  it("has no error for a waiting one and the reason for a failed one", async () => {
    createMock.mockRejectedValueOnce(checkError);
    await queue({ ...variables, id: "failed" }).catch(() => undefined);
    onlineManager.setOnline(false);
    queue({ ...variables, id: "waiting" }).catch(() => undefined);
    const { result } = await renderHook(() => useQueuedRefuelings(), { wrapper });
    expect(result.current.map(({ id, syncError }) => [id, syncError])).toEqual([
      ["failed", "rejected"],
      ["waiting", null],
    ]);
  });

  it("shows a sent one that no list has yet as waiting, without an error", async () => {
    createMock.mockResolvedValue(stored);
    listMock.mockRejectedValue(networkError);
    cacheEmptyList();
    await queue();
    expect(queued().map((mutation) => mutation.state.status)).toEqual(["success"]);
    const { result } = await renderHook(() => useQueuedRefuelings(), { wrapper });
    expect(result.current).toEqual([
      expect.objectContaining({ id: "r-uuid", syncState: "pending", syncError: null }),
    ]);
  });

  it("keeps the order in which the refuelings were handed over", async () => {
    onlineManager.setOnline(false);
    for (const id of ["c", "a", "b"]) queue({ ...variables, id }).catch(() => undefined);
    const { result } = await renderHook(() => useQueuedRefuelings(), { wrapper });
    expect(result.current.map(({ id }) => id)).toEqual(["c", "a", "b"]);
  });
});

describe("useUnsentRefuelingCount", () => {
  const signedInWrapper = (props: { children: ReactNode }) =>
    wrapper({ children: createElement(UserIdProvider, { ...props, userId: "u1" }) });

  it("counts the user's waiting and failed ones, but no sent one still waiting for a list", async () => {
    createMock.mockResolvedValueOnce(stored).mockRejectedValueOnce(checkError);
    // The list cannot be reloaded: the sent one stays in the queue until a list has it.
    listMock.mockRejectedValue(networkError);
    cacheEmptyList();
    await queue({ ...variables, id: "sent" });
    await queue({ ...variables, id: "failed" }).catch(() => undefined);
    onlineManager.setOnline(false);
    queue({ ...variables, id: "waiting" }).catch(() => undefined);
    queue({ ...variables, id: "foreign", userId: "u2" }).catch(() => undefined);
    expect(queued()).toHaveLength(4);
    const { result } = await renderHook(() => useUnsentRefuelingCount(), {
      wrapper: signedInWrapper,
    });
    expect(result.current).toBe(2);
  });
});

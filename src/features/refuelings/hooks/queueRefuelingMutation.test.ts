import {
  dehydrate,
  hydrate,
  MutationObserver,
  onlineManager,
  QueryClient,
} from "@tanstack/react-query";

import { loadUserId } from "@/features/auth/api/authApi";

import { createRefueling, getRefueling } from "../api/refuelingsApi";
import { SendError, type SendErrorCode } from "../logic/sendError";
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
  resumeQueuedRefuelings,
  shouldPersistMutation,
} from "./queueRefuelingMutation";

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
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

let queryClient: QueryClient;

beforeEach(() => {
  createMock.mockReset();
  getMock.mockReset();
  userIdMock.mockReset().mockResolvedValue("u1");
  queryClient = new QueryClient();
  registerCreateRefuelingDefaults(queryClient);
  registerQueueRefuelingDefaults(queryClient);
});

afterEach(() => {
  onlineManager.setOnline(true);
  queryClient.clear();
});

describe("retrying", () => {
  it("retries network errors three times", async () => {
    createMock.mockRejectedValue(networkError);
    await expectSendError(queue(), "network");
    expect(createMock).toHaveBeenCalledTimes(4);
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

  it("does not count a row with other values as sent", async () => {
    getMock.mockResolvedValue({ ...stored, odometerKm: 55000 });
    await expectSendError(queue(), "differs");
    expect(queued()).toHaveLength(1);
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

describe("restoring", () => {
  it("continues a restored one that was being sent", async () => {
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
    await settle();
    expect(createMock).toHaveBeenCalledTimes(1);
    expect(createMock).toHaveBeenCalledWith("r-uuid", "v1", input);
  });
});

describe("what is stored on the device", () => {
  /** The cache as the persister writes it: dehydrated and turned into JSON. */
  function storedCache() {
    const dehydrated = dehydrate(queryClient, {
      shouldDehydrateQuery: () => false,
      shouldDehydrateMutation: shouldPersistMutation,
    });
    return JSON.parse(JSON.stringify(dehydrated)) as ReturnType<typeof dehydrate>;
  }

  it("stores a waiting one with its variables, paused", async () => {
    onlineManager.setOnline(false);
    queue().catch(() => undefined);
    await settle();
    const [mutation] = storedCache().mutations;
    expect(mutation.mutationKey).toEqual([...QUEUE_REFUELING_MUTATION_KEY]);
    expect(mutation.state).toMatchObject({ status: "pending", isPaused: true, variables });
    expect(createMock).not.toHaveBeenCalled();
  });

  it("stores a failed one with nothing of the server error but its code", async () => {
    createMock.mockRejectedValue(checkError);
    await queue().catch(() => undefined);
    const { mutations } = storedCache();
    expect(mutations).toHaveLength(1);
    expect(mutations[0].state.error).toEqual({ code: "rejected" });
    expect(mutations[0].state.failureReason).toEqual({ code: "rejected" });
    expect(JSON.stringify(mutations)).not.toContain("secret");
  });

  it("stores neither sent ones nor saves from the open form", async () => {
    createMock.mockResolvedValueOnce(stored).mockRejectedValue(checkError);
    await queue();
    await new MutationObserver<SentRefueling, SendError, CreateRefuelingVariables>(queryClient, {
      mutationKey: CREATE_REFUELING_MUTATION_KEY,
    })
      .mutate(variables)
      .catch(() => undefined);
    expect(queued()).toHaveLength(2);
    expect(storedCache().mutations).toEqual([]);
  });
});

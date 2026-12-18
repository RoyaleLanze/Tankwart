import { type MutationState, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react-native";
import { createElement, type ReactNode } from "react";

import { useUserId } from "@/features/auth/hooks/sessionContext";

import { listRefuelings } from "../api/refuelingsApi";
import { SendError } from "../logic/sendError";
import type { Refueling, RefuelingInput } from "../types";
import type { CreateRefuelingVariables } from "./createRefuelingMutation";
import { QUEUE_REFUELING_MUTATION_KEY } from "./queueRefuelingMutation";
import { useRefuelings } from "./useRefuelings";

jest.mock("../api/refuelingsApi", () => ({ listRefuelings: jest.fn() }));
jest.mock("@/features/auth/hooks/sessionContext", () => ({ useUserId: jest.fn() }));
// Factory mock: the queue sends through it, and loading it would load the Supabase client.
jest.mock("@/features/auth/api/authApi", () => ({ loadUserId: jest.fn() }));
const listMock = jest.mocked(listRefuelings);
const userIdMock = jest.mocked(useUserId);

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
const server: Refueling[] = [
  { ...input, id: "s1", vehicleId: "v1", createdAt: "2026-11-20", receiptPath: null },
];

let queryClient: QueryClient;
const wrapper = ({ children }: { children: ReactNode }) =>
  createElement(QueryClientProvider, { client: queryClient }, children);

/** Puts a refueling into the queue in the given state, as a paused or failed mutation would be. */
function addQueued(id: string, status: "pending" | "error") {
  const variables: CreateRefuelingVariables = { id, userId: "u1", vehicleId: "v1", input };
  const state: MutationState = {
    status,
    variables,
    isPaused: status === "pending",
    context: undefined,
    data: undefined,
    error: status === "error" ? new SendError("rejected") : null,
    failureCount: 0,
    failureReason: null,
    submittedAt: Date.UTC(2026, 10, 21),
  };
  return queryClient
    .getMutationCache()
    .build(queryClient, { mutationKey: QUEUE_REFUELING_MUTATION_KEY }, state);
}

const ids = (list: readonly Refueling[] | undefined) => list?.map((refueling) => refueling.id);

beforeEach(() => {
  queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  listMock.mockReset().mockResolvedValue(server);
  userIdMock.mockReturnValue("u1");
});

afterEach(() => queryClient.clear());

describe("useRefuelings", () => {
  it("has no data while the list loads", async () => {
    listMock.mockReturnValue(new Promise(() => undefined));
    addQueued("q1", "pending");
    const { result } = await renderHook(() => useRefuelings("v1"), { wrapper });
    expect(result.current.data).toBeUndefined();
  });

  it("adds a waiting one, but not a failed one: that one counts nowhere", async () => {
    addQueued("q1", "pending");
    addQueued("f1", "error");
    const { result } = await renderHook(() => useRefuelings("v1"), { wrapper });
    await waitFor(() => expect(ids(result.current.data)).toEqual(["s1", "q1"]));
  });

  it("gives another user only the server list", async () => {
    userIdMock.mockReturnValue("u2");
    addQueued("q1", "pending");
    const { result } = await renderHook(() => useRefuelings("v1"), { wrapper });
    await waitFor(() => expect(result.current.data).toBe(server));
  });

  it("keeps the same list on a rerender while the queue is unchanged", async () => {
    addQueued("q1", "pending");
    const { result, rerender } = await renderHook(() => useRefuelings("v1"), { wrapper });
    await waitFor(() => expect(result.current.data).toBeDefined());
    const first = result.current.data;
    await rerender({});
    expect(result.current.data).toBe(first);
  });

  it("drops one that leaves the queue without a remount", async () => {
    const waiting = addQueued("q1", "pending");
    const { result } = await renderHook(() => useRefuelings("v1"), { wrapper });
    await waitFor(() => expect(ids(result.current.data)).toEqual(["s1", "q1"]));
    await act(() => queryClient.getMutationCache().remove(waiting));
    expect(ids(result.current.data)).toEqual(["s1"]);
  });
});

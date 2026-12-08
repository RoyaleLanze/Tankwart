import type { Refueling, RefuelingInput } from "../types";
import { compareNewestFirst, mergePending, type QueuedRefueling } from "./mergePending";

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

function stored(id: string, refueledOn: string, odometerKm: number): Refueling {
  return {
    ...input,
    refueledOn,
    odometerKm,
    id,
    vehicleId: "v1",
    createdAt: "2026-11-20T10:00:00.000Z",
    receiptPath: null,
  };
}

function queued(id: string, overrides: Partial<QueuedRefueling> = {}): QueuedRefueling {
  return {
    id,
    userId: "u1",
    vehicleId: "v1",
    input,
    syncState: "pending",
    syncError: null,
    queuedAt: Date.UTC(2026, 10, 21, 8),
    ...overrides,
  };
}

const owner = { userId: "u1", vehicleId: "v1" };
// Newest first, as the server sends it.
const server = [stored("s2", "2026-11-25", 55600), stored("s1", "2026-11-10", 54800)];
const ids = (list: readonly Refueling[]) => list.map((refueling) => refueling.id);

describe("mergePending", () => {
  it("returns the server list itself when nothing waits", () => {
    expect(mergePending(server, [], owner)).toBe(server);
  });

  it("sorts a waiting one in by date and marks it", () => {
    const merged = mergePending(server, [queued("q1")], owner);
    expect(ids(merged)).toEqual(["s2", "q1", "s1"]);
    expect(merged[1]).toMatchObject({ syncState: "pending", syncError: null, receiptPath: null });
    expect(merged[1].createdAt).toBe("2026-11-21T08:00:00.000Z");
    expect(merged[0].syncState).toBeUndefined();
  });

  it("orders the same day by odometer, highest first", () => {
    const sameDay = [stored("s1", "2026-11-20", 55000)];
    const later = queued("q1", { input: { ...input, odometerKm: 55200 } });
    const earlier = queued("q2", { input: { ...input, odometerKm: 54900 } });
    expect(ids(mergePending(sameDay, [earlier, later], owner))).toEqual(["q1", "s1", "q2"]);
  });

  it("keeps a failed one with its reason", () => {
    const failed = queued("q1", { syncState: "failed", syncError: "rejected" });
    const merged = mergePending([], [failed], owner);
    expect(merged).toEqual([
      expect.objectContaining({ syncState: "failed", syncError: "rejected" }),
    ]);
  });

  it("shows nothing twice once the server has the id", () => {
    expect(ids(mergePending(server, [queued("s1")], owner))).toEqual(["s2", "s1"]);
  });

  it("shows two queued ones with the same id once", () => {
    expect(ids(mergePending([], [queued("q1"), queued("q1")], owner))).toEqual(["q1"]);
  });

  it("never shows one of another user", () => {
    expect(mergePending(server, [queued("q1", { userId: "u2" })], owner)).toBe(server);
  });

  it("never shows one of another vehicle", () => {
    expect(mergePending(server, [queued("q1", { vehicleId: "v2" })], owner)).toBe(server);
  });

  it("shows none without a vehicle", () => {
    expect(mergePending([], [queued("q1")], { userId: "u1", vehicleId: undefined })).toEqual([]);
  });

  it("does not change the server list", () => {
    const copy = [...server];
    mergePending(server, [queued("q1")], owner);
    expect(server).toEqual(copy);
  });
});

describe("compareNewestFirst", () => {
  it("puts the later date first, then the higher odometer", () => {
    const list = [
      stored("a", "2026-01-01", 100),
      stored("b", "2026-02-01", 50),
      stored("c", "2026-01-01", 200),
    ];
    expect(ids([...list].sort(compareNewestFirst))).toEqual(["b", "c", "a"]);
  });
});

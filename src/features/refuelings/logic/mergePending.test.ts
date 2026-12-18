import type { Refueling, RefuelingInput } from "../types";
import { statsEntries } from "@/features/stats/logic/period";

import { lastOdometer } from "./lastOdometer";
import {
  arrivedIds,
  compareNewestFirst,
  failedRefuelings,
  mergePending,
  type QueuedRefueling,
} from "./mergePending";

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

  it("leaves out a failed one, so it counts in no figure and no odometer check", () => {
    const failed = queued("q1", {
      syncState: "failed",
      syncError: "rejected",
      input: { ...input, refueledOn: "2026-11-30", odometerKm: 99999 },
    });
    const merged = mergePending(server, [failed], owner);
    expect(merged).toBe(server);
    const context = { initialOdometerKm: 54000, otherRefuelings: merged };
    expect(lastOdometer("2026-12-01", context).km).toBe(55600);
    expect(statsEntries(merged, 54000)).toHaveLength(2);
  });

  it.each([Number.NaN, undefined])("does not throw on a stored time of %s", (queuedAt) => {
    const [merged] = mergePending([], [queued("q1", { queuedAt })], owner);
    expect(merged.createdAt).toBe(input.refueledOn);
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

  it("orders a full tie by id, highest first, whatever the queue order", () => {
    const same = [stored("s1", "2026-11-20", 55000)];
    const first = queued("q1", { input: { ...input, odometerKm: 55000 }, queuedAt: 2000 });
    const second = queued("q2", { input: { ...input, odometerKm: 55000 }, queuedAt: 1000 });
    expect(ids(mergePending(same, [first, second], owner))).toEqual(["s1", "q2", "q1"]);
    expect(ids(mergePending(same, [second, first], owner))).toEqual(["s1", "q2", "q1"]);
  });

  it("sorts queued ones around a server row of the same date by odometer, highest first", () => {
    const same = [stored("s1", "2026-11-20", 55000)];
    const higher = queued("q1", { input: { ...input, odometerKm: 55100 } });
    const lower = queued("q2", { input: { ...input, odometerKm: 54900 } });
    expect(ids(mergePending(same, [higher, lower], owner))).toEqual(["q1", "s1", "q2"]);
  });

  it("shows a waiting and a failed copy of one id once, as waiting", () => {
    const failed = queued("q1", { syncState: "failed", syncError: "rejected" });
    const merged = mergePending([], [failed, queued("q1")], owner);
    expect(merged).toEqual([expect.objectContaining({ id: "q1", syncState: "pending" })]);
  });

  it("shows a waiting one once, however the queue orders its failed copy", () => {
    const failed = queued("q1", { syncState: "failed", syncError: "rejected" });
    expect(ids(mergePending([], [queued("q1"), failed], owner))).toEqual(["q1"]);
  });

  it("mixes: leaves out the sent one and the foreign ones, sorts in the new own ones", () => {
    const merged = mergePending(
      server,
      [
        queued("s1"),
        queued("foreign", { userId: "u2" }),
        queued("q1", { input: { ...input, refueledOn: "2026-12-01" } }),
        queued("q2"),
      ],
      owner,
    );
    expect(ids(merged)).toEqual(["q1", "s2", "q2", "s1"]);
  });

  it("does not change the server list", () => {
    const copy = [...server];
    mergePending(server, [queued("q1")], owner);
    expect(server).toEqual(copy);
  });
});

describe("failedRefuelings", () => {
  const failed = (id: string, overrides: Partial<QueuedRefueling> = {}) =>
    queued(id, { syncState: "failed", syncError: "rejected", ...overrides });

  it("lists only the failed ones of this user and vehicle with their reason", () => {
    const list = failedRefuelings(
      server,
      [
        queued("q1"),
        failed("f1"),
        failed("f2", { userId: "u2" }),
        failed("f3", { vehicleId: "v2" }),
      ],
      owner,
    );
    expect(list).toEqual([
      expect.objectContaining({ id: "f1", syncState: "failed", syncError: "rejected" }),
    ]);
  });

  it("orders several failed ones newest first and equal ones by id, whatever the queue order", () => {
    const older = failed("f1", { input: { ...input, refueledOn: "2026-11-01" } });
    const sameA = failed("f2");
    const sameB = failed("f3");
    expect(ids(failedRefuelings(server, [older, sameA, sameB], owner))).toEqual(["f3", "f2", "f1"]);
    expect(ids(failedRefuelings(server, [sameB, older, sameA], owner))).toEqual(["f3", "f2", "f1"]);
  });

  it("leaves out one whose id the list has", () => {
    expect(failedRefuelings(server, [failed("s1")], owner)).toEqual([]);
  });
});

describe("arrivedIds", () => {
  it("returns the queued ids the list has", () => {
    expect(arrivedIds(["s1", "q1"], server)).toEqual(["s1"]);
  });

  it("returns none for an empty list or an empty queue", () => {
    expect(arrivedIds(["q1"], [])).toEqual([]);
    expect(arrivedIds([], server)).toEqual([]);
  });

  it("keeps duplicate queued ids, so every copy leaves the queue", () => {
    expect(arrivedIds(["s1", "s1"], server)).toEqual(["s1", "s1"]);
  });

  it("returns none for a list without the id, as after deleting it", () => {
    expect(arrivedIds(["s1"], [stored("s2", "2026-11-25", 55600)])).toEqual([]);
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

  it("orders the same date and odometer by id, highest first, like the history", () => {
    const list = [stored("a", "2026-01-01", 100), stored("c", "2026-01-01", 100)];
    expect(ids([...list].sort(compareNewestFirst))).toEqual(["c", "a"]);
    expect(ids([...list].reverse().sort(compareNewestFirst))).toEqual(["c", "a"]);
    expect(compareNewestFirst(list[0], list[0])).toBe(0);
  });
});

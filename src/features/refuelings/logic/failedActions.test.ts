import { canResend, unsentCount, unsentCountOfAll } from "./failedActions";
import type { QueuedRefueling } from "./mergePending";
import type { SendErrorCode } from "./sendError";

describe("canResend", () => {
  it.each<SendErrorCode>(["network", "sessionExpired"])("offers resending after %s", (code) => {
    expect(canResend(code)).toBe(true);
  });

  it.each<SendErrorCode>([
    "odometerDuplicateSameDay",
    "rejected",
    "gone",
    "differs",
    "foreignUser",
    // Retried without limit, so it never ends as failed.
    "rateLimited",
  ])("offers only correcting or discarding after %s", (code) => {
    expect(canResend(code)).toBe(false);
  });

  it("does not offer resending for an unknown error", () => {
    expect(canResend(null)).toBe(false);
  });
});

describe("unsentCount", () => {
  const entry = (id: string, userId: string, vehicleId = "v1"): QueuedRefueling => ({
    id,
    userId,
    vehicleId,
    input: {
      refueledOn: "2026-12-01",
      volumeMl: 40000,
      pricePerLiterTenthCents: 1749,
      totalCents: 6996,
      odometerKm: 1000,
      stationId: null,
      stationName: "Aral",
      stationAddress: null,
      isFullTank: true,
      previousMissed: false,
      note: null,
    },
    syncState: "pending",
    syncError: null,
    queuedAt: 0,
  });
  const failed = (id: string, userId: string): QueuedRefueling => ({
    ...entry(id, userId),
    syncState: "failed",
    syncError: "rejected",
  });

  it("counts waiting and failed ones of the user over all vehicles", () => {
    expect(unsentCount([entry("a", "u1"), failed("b", "u1"), entry("c", "u1", "v2")], "u1")).toBe(
      3,
    );
  });

  it("leaves out other users' ones", () => {
    expect(unsentCount([entry("a", "u1"), entry("b", "u2")], "u1")).toBe(1);
  });

  it("counts an id queued twice (failed and resent) once", () => {
    expect(unsentCount([failed("a", "u1"), entry("a", "u1")], "u1")).toBe(1);
  });

  it("is zero without any", () => {
    expect(unsentCount([], "u1")).toBe(0);
  });
});

describe("unsentCountOfAll", () => {
  const queued = (id: string, userId: string): QueuedRefueling => ({
    id,
    userId,
    vehicleId: "v1",
    input: {
      refueledOn: "2026-12-01",
      volumeMl: 40000,
      pricePerLiterTenthCents: 1749,
      totalCents: 6996,
      odometerKm: 1000,
      stationId: null,
      stationName: "Aral",
      stationAddress: null,
      isFullTank: true,
      previousMissed: false,
      note: null,
    },
    syncState: "pending",
    syncError: null,
    queuedAt: 0,
  });

  it("counts the ones of every user, an id queued twice once", () => {
    expect(unsentCountOfAll([queued("a", "u1"), queued("b", "u2"), queued("a", "u1")])).toBe(2);
  });

  it("is zero without any", () => {
    expect(unsentCountOfAll([])).toBe(0);
  });
});

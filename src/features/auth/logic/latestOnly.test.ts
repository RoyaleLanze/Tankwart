import { createLatestOnly } from "./latestOnly";

describe("createLatestOnly", () => {
  it("accepts the only started read", () => {
    const latest = createLatestOnly();
    expect(latest.isLatest(latest.start())).toBe(true);
  });

  it("makes an older read stale once a newer one has started", () => {
    const latest = createLatestOnly();
    const first = latest.start();
    const second = latest.start();
    expect(latest.isLatest(first)).toBe(false);
    expect(latest.isLatest(second)).toBe(true);
  });

  it("makes every read stale after cancel", () => {
    const latest = createLatestOnly();
    const ticket = latest.start();
    latest.cancel();
    expect(latest.isLatest(ticket)).toBe(false);
  });

  it("accepts a read started after cancel", () => {
    const latest = createLatestOnly();
    latest.cancel();
    expect(latest.isLatest(latest.start())).toBe(true);
  });

  it("keeps a ticket from before cancel stale after a new start", () => {
    const latest = createLatestOnly();
    const old = latest.start();
    latest.cancel();
    latest.start();
    expect(latest.isLatest(old)).toBe(false);
  });

  it("accepts only the last of three reads", () => {
    const latest = createLatestOnly();
    const tickets = [latest.start(), latest.start(), latest.start()];
    expect(tickets.map(latest.isLatest)).toEqual([false, false, true]);
  });

  it("is not disturbed by repeated cancel calls before a start", () => {
    const latest = createLatestOnly();
    latest.cancel();
    latest.cancel();
    const ticket = latest.start();
    latest.cancel();
    latest.cancel();
    expect(latest.isLatest(ticket)).toBe(false);
    expect(latest.isLatest(latest.start())).toBe(true);
  });
});

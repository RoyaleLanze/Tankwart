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
});

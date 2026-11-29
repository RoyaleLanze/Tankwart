import { createLocateGuard } from "./locateGuard";

describe("createLocateGuard", () => {
  it("lets the first caller start", () => {
    expect(createLocateGuard().tryStart()).toBe(true);
  });

  it("blocks a second start before the first one has finished", () => {
    const guard = createLocateGuard();
    guard.tryStart();
    expect(guard.tryStart()).toBe(false);
    expect(guard.tryStart()).toBe(false);
  });

  it("allows a new start after finish", () => {
    const guard = createLocateGuard();
    guard.tryStart();
    guard.finish();
    expect(guard.tryStart()).toBe(true);
  });

  it("keeps separate guards independent", () => {
    createLocateGuard().tryStart();
    expect(createLocateGuard().tryStart()).toBe(true);
  });
});

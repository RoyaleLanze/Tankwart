import { isAlreadySaved } from "./saveError";

describe("isAlreadySaved", () => {
  it("recognizes a duplicate vehicle id", () => {
    const error = {
      code: "23505",
      message: 'duplicate key value violates unique constraint "vehicles_pkey"',
    };
    expect(isAlreadySaved(error)).toBe(true);
  });

  it("ignores other constraints, other codes and non-errors", () => {
    expect(isAlreadySaved({ code: "23505", message: 'violates "refuelings_pkey"' })).toBe(false);
    expect(isAlreadySaved({ code: "42501", message: "vehicles_pkey" })).toBe(false);
    expect(isAlreadySaved({ code: "", message: "Failed to fetch" })).toBe(false);
    expect(isAlreadySaved(null)).toBe(false);
  });
});

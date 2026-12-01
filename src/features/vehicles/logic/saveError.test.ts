import { isAlreadySaved } from "./saveError";

describe("isAlreadySaved", () => {
  it("recognizes a duplicate vehicle id", () => {
    const message = 'duplicate key value violates unique constraint "vehicles_pkey"';
    expect(isAlreadySaved({ code: "23505", message })).toBe(true);
  });

  it("ignores the primary key of another table", () => {
    expect(isAlreadySaved({ code: "23505", message: 'violates "refuelings_pkey"' })).toBe(false);
  });
});

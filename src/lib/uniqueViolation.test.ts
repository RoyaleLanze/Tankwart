import { hasUniqueViolation } from "./uniqueViolation";

describe("hasUniqueViolation", () => {
  it("matches code 23505 with the constraint named in the message", () => {
    const error = { code: "23505", message: 'violates unique constraint "a_pkey"' };
    expect(hasUniqueViolation(error, "a_pkey")).toBe(true);
  });

  it("rejects another constraint, another code and non-errors", () => {
    expect(hasUniqueViolation({ code: "23505", message: '"b_key"' }, "a_pkey")).toBe(false);
    expect(hasUniqueViolation({ code: "23503", message: "a_pkey" }, "a_pkey")).toBe(false);
    expect(hasUniqueViolation(null, "a_pkey")).toBe(false);
  });
});

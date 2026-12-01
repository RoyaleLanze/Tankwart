import { hasUniqueViolation } from "./uniqueViolation";

const violation = (message: string) => ({ code: "23505", message });

describe("hasUniqueViolation", () => {
  it("matches the code and the constraint named in the message", () => {
    expect(hasUniqueViolation(violation('violates unique constraint "a_pkey"'), "a_pkey")).toBe(
      true,
    );
  });

  it("matches an Error instance with a code, as the Supabase client throws it", () => {
    const error = Object.assign(new Error('violates "a_pkey"'), { code: "23505" });
    expect(hasUniqueViolation(error, "a_pkey")).toBe(true);
  });

  it("rejects another constraint", () => {
    expect(hasUniqueViolation(violation('violates "b_key"'), "a_pkey")).toBe(false);
  });

  it("rejects another code, even if the message names the constraint", () => {
    expect(hasUniqueViolation({ code: "23503", message: "a_pkey" }, "a_pkey")).toBe(false);
  });

  it.each([null, undefined, "a_pkey", 23505, {}, { code: "23505" }, { code: "23505", message: 1 }])(
    "rejects %j",
    (error) => {
      expect(hasUniqueViolation(error, "a_pkey")).toBe(false);
    },
  );
});

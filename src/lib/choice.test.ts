import { findOptionValue } from "./choice";

const OPTIONS = [{ value: "signIn" }, { value: "signUp" }] as const;

describe("findOptionValue", () => {
  it("returns exactly the matching value", () => {
    expect(findOptionValue(OPTIONS, "signUp")).toBe("signUp");
  });

  it.each(["speed", ""])("finds nothing for %j", (value) => {
    expect(findOptionValue(OPTIONS, value)).toBeUndefined();
  });

  it("finds nothing in an empty list", () => {
    expect(findOptionValue([], "signIn")).toBeUndefined();
  });
});

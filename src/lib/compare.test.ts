import { compareGerman } from "./compare";

describe("compareGerman", () => {
  it("sorts an umlaut like its base letter", () => {
    expect(["Zell", "Österreich", "Ort", "Oz"].sort(compareGerman)).toEqual([
      "Ort",
      "Österreich",
      "Oz",
      "Zell",
    ]);
  });

  it("puts ß next to ss", () => {
    expect(compareGerman("Straße", "Strasse")).toBeGreaterThanOrEqual(0);
    expect(compareGerman("Straße", "Strassf")).toBeLessThan(0);
  });

  it("sorts lower case before upper case for otherwise equal letters", () => {
    expect(compareGerman("a", "A")).toBeLessThan(0);
  });

  it("returns 0 for equal strings", () => {
    expect(compareGerman("Köln", "Köln")).toBe(0);
  });
});

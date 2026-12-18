import { decimalInputText, parseDecimal, parseWholeNumber } from "./parse";

describe("parseWholeNumber", () => {
  it.each([
    ["84000", 84_000],
    ["0", 0],
    [" 120 ", 120],
    ["007", 7],
  ])("reads %j as %d", (text, expected) => {
    expect(parseWholeNumber(text)).toBe(expected);
  });

  it.each(["", " ", "84.000", "84,5", "-5", "+5", "1e3", "84 000", "abc"])("rejects %j", (text) => {
    expect(parseWholeNumber(text)).toBeNaN();
  });
});

describe("parseDecimal", () => {
  it.each([
    ["50", 50],
    ["45,5", 45.5],
    ["45.5", 45.5],
    [" 5,8 ", 5.8],
    ["0,05", 0.05],
    ["0", 0],
  ])("reads %j as %d", (text, expected) => {
    expect(parseDecimal(text)).toBe(expected);
  });

  it.each(["", ",5", "5,", "1,2,3", "1.000,5", "-5", "5 L", "abc"])("rejects %j", (text) => {
    expect(parseDecimal(text)).toBeNaN();
  });

  it("reads a dot as decimal separator, never as thousands separator", () => {
    expect(parseDecimal("1.000")).toBe(1);
  });

  it('does not support thousands separators: "1,000" is 1', () => {
    expect(parseDecimal("1,000")).toBe(1);
  });
});

describe("decimalInputText", () => {
  it.each([
    [50, "50"],
    [45.5, "45,5"],
    [45.501, "45,501"],
    [0.001, "0,001"],
    [2147483.647, "2147483,647"],
  ])("writes %d as %j, which parseDecimal reads back", (value, text) => {
    expect(decimalInputText(value, ",")).toBe(text);
    expect(parseDecimal(text)).toBe(value);
  });

  it.each([
    [50, 2, "50,00"],
    [45.5, 2, "45,50"],
    [1.749, 3, "1,749"],
    [45.501, 2, "45,501"],
    [45.12345, 2, "45,12345"],
    [1.7495, 3, "1,7495"],
    [0, 2, "0,00"],
  ])("pads %d to at least %d decimals: %j", (value, digits, text) => {
    expect(decimalInputText(value, ",", digits)).toBe(text);
    expect(parseDecimal(text)).toBe(value);
  });
});

it("writes the given separator, a point for English", () => {
  expect(decimalInputText(45.5, ".", 2)).toBe("45.50");
  expect(decimalInputText(50, ".")).toBe("50");
  expect(parseDecimal(decimalInputText(45.5, ".", 2))).toBe(45.5);
});

it("returns Infinity for more digits than a number holds", () => {
  const digits = "9".repeat(400);
  expect([parseWholeNumber(digits), parseDecimal(digits)]).toEqual([Infinity, Infinity]);
});

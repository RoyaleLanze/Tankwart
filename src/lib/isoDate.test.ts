import { isoDateToLocalDate } from "./isoDate";
import { todayIsoDate } from "./today";

// jest.globalSetup.js sets Europe/Berlin, so these tests catch a UTC-based conversion.
describe("isoDateToLocalDate", () => {
  it("gives local midnight of the day", () => {
    const date = isoDateToLocalDate("2026-11-18");
    expect(date?.getFullYear()).toBe(2026);
    expect(date?.getMonth()).toBe(10);
    expect(date?.getDate()).toBe(18);
    expect(date?.getHours()).toBe(0);
  });

  it.each([
    ["month change", "2026-01-31"],
    ["month start", "2026-02-01"],
    ["year end", "2026-12-31"],
    ["year start", "2027-01-01"],
    ["leap day", "2028-02-29"],
    ["summer time starts", "2026-03-29"],
    ["summer time ends", "2026-10-25"],
  ])("round trips with todayIsoDate: %s", (_name, isoDate) => {
    const date = isoDateToLocalDate(isoDate);
    expect(date).not.toBeNull();
    expect(todayIsoDate(date as Date)).toBe(isoDate);
  });

  it("round trips today", () => {
    const today = todayIsoDate();
    expect(todayIsoDate(isoDateToLocalDate(today) as Date)).toBe(today);
  });

  it.each([
    "",
    "abc",
    "2026-2-3",
    "2026-02-30",
    "2027-02-29",
    "2026-13-01",
    "2026-00-10",
    "2026-11-18T10:00",
  ])("rejects %j", (text) => {
    expect(isoDateToLocalDate(text)).toBeNull();
  });
});

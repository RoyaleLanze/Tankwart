import type { SendErrorCode } from "./sendError";
import type { SaveFieldError } from "./saveError";
import {
  failedOutcome,
  endsDraft,
  failedSendOutcome,
  formStateOf,
  isRowStored,
  type SaveOutcome,
} from "./saveOutcome";

// One entry per status: a new SaveOutcome status is a type error here until it is placed.
const ENDS_DRAFT: Record<SaveOutcome["status"], { outcome: SaveOutcome; expected: boolean }> = {
  saved: { outcome: { status: "saved" }, expected: true },
  queued: { outcome: { status: "queued" }, expected: true },
  differs: { outcome: { status: "differs", message: "x" }, expected: true },
  fieldError: {
    outcome: {
      status: "fieldError",
      error: { field: "odometerKm", code: "odometerNotAbovePrevious" },
    },
    expected: false,
  },
  failed: { outcome: { status: "failed", message: "x" }, expected: false },
};

describe("endsDraft", () => {
  it.each(Object.entries(ENDS_DRAFT))("%s", (_status, { outcome, expected }) => {
    expect(endsDraft(outcome)).toBe(expected);
  });
});

describe("isRowStored", () => {
  it.each([
    ["saved", { status: "saved" }, true],
    ["differs", { status: "differs", message: "x" }, true],
    [
      "fieldError",
      { status: "fieldError", error: { field: "odometerKm", code: "odometerNotAbovePrevious" } },
      false,
    ],
    ["failed", { status: "failed", message: "x" }, false],
    ["queued", { status: "queued" }, false],
  ] satisfies [string, SaveOutcome, boolean][])("%s -> %s", (_name, outcome, expected) => {
    expect(isRowStored(outcome)).toBe(expected);
  });
});

describe("formStateOf", () => {
  it("leaves with no error after a save", () => {
    expect(formStateOf({ status: "saved" })).toEqual({ savedAs: "saved", error: null });
  });

  it("leaves with no error once handed over to be sent later", () => {
    expect(formStateOf({ status: "queued" })).toEqual({ savedAs: "queued", error: null });
  });

  it("puts a field error at the field and focuses it", () => {
    const state = formStateOf({
      status: "fieldError",
      error: { field: "odometerKm", code: "odometerDuplicateSameDay" },
    });
    expect(state).toEqual({
      savedAs: null,
      error: { name: "odometerKm", message: "odometerDuplicateSameDay", shouldFocus: true },
    });
  });

  it("uses the form field name for a unit field, not the database name", () => {
    const state = formStateOf({
      status: "fieldError",
      error: { field: "volumeMl", code: "odometerDuplicateSameDay" },
    });
    expect(state.error?.name).toBe("volumeLiters");
  });

  it("shows a failed save on root without moving the focus", () => {
    expect(formStateOf({ status: "failed", message: "Kein Netz" })).toEqual({
      savedAs: null,
      error: { name: "root", message: "Kein Netz", shouldFocus: false },
    });
  });

  it("shows differs on root and does not count as saved", () => {
    expect(formStateOf({ status: "differs", message: "Anders gespeichert" })).toEqual({
      savedAs: null,
      error: { name: "root", message: "Anders gespeichert", shouldFocus: false },
    });
  });

  it.each<[SaveFieldError["field"], string]>([
    ["refueledOn", "refueledOn"],
    ["volumeMl", "volumeLiters"],
    ["pricePerLiterTenthCents", "pricePerLiter"],
    ["totalCents", "totalEuros"],
    ["odometerKm", "odometerKm"],
    ["stationName", "stationName"],
  ])("maps the database field %s to the form field %s and focuses it", (field, formField) => {
    const state = formStateOf({
      status: "fieldError",
      error: { field, code: "valueTooLarge" },
    });
    expect(state.error).toEqual({ name: formField, message: "valueTooLarge", shouldFocus: true });
  });

  it("focuses a field only for a field error and reports saved only for saved", () => {
    const outcomes: SaveOutcome[] = [
      { status: "saved" },
      { status: "fieldError", error: { field: "odometerKm", code: "odometerDuplicateSameDay" } },
      { status: "differs", message: "Anders gespeichert" },
      { status: "failed", message: "Kein Netz" },
    ];
    const states = outcomes.map((outcome) => ({
      status: outcome.status,
      savedAs: formStateOf(outcome).savedAs,
      shouldFocus: formStateOf(outcome).error?.shouldFocus ?? false,
    }));
    expect(states).toEqual([
      { status: "saved", savedAs: "saved", shouldFocus: false },
      { status: "fieldError", savedAs: null, shouldFocus: true },
      { status: "differs", savedAs: null, shouldFocus: false },
      { status: "failed", savedAs: null, shouldFocus: false },
    ]);
  });
});

describe("failedOutcome", () => {
  const textOf = (kind: string) => `text:${kind}`;

  it("puts a duplicate day and odometer at the odometer field", () => {
    const error = {
      code: "23505",
      message: 'violates unique constraint "refuelings_vehicle_day_odometer_key"',
    };
    expect(failedOutcome(error, textOf)).toEqual({
      status: "fieldError",
      error: { field: "odometerKm", code: "odometerDuplicateSameDay" },
    });
  });

  it.each([
    ["a missing row", { code: "PGRST116", message: "0 rows" }, "text:gone"],
    ["rejected data", { code: "23514", message: "check" }, "text:rejected"],
    ["a network failure", new TypeError("Network request failed"), "text:network"],
  ])("passes the kind of %s to the wording", (_name, error, message) => {
    expect(failedOutcome(error, textOf)).toEqual({ status: "failed", message });
  });

  it("fails with the rejected text for missing rights (42501)", () => {
    const error = { code: "42501", message: "permission denied" };
    expect(failedOutcome(error, textOf)).toEqual({ status: "failed", message: "text:rejected" });
  });

  it("does not ask for a text when a field error is found", () => {
    const textOf = jest.fn(() => "unused");
    const error = {
      code: "23505",
      message: 'violates unique constraint "refuelings_vehicle_day_odometer_key"',
    };
    failedOutcome(error, textOf);
    expect(textOf).not.toHaveBeenCalled();
  });

  it("keeps a missing row failed as gone, even if the message names a constraint", () => {
    const error = {
      code: "PGRST116",
      message: "refuelings_vehicle_day_odometer_key refuelings_pkey",
    };
    expect(failedOutcome(error, textOf)).toEqual({ status: "failed", message: "text:gone" });
  });

  it("treats a duplicate id as rejected, not as a field error", () => {
    const error = { code: "23505", message: 'violates unique constraint "refuelings_pkey"' };
    expect(failedOutcome(error, textOf)).toEqual({ status: "failed", message: "text:rejected" });
  });

  it.each([null, undefined, "boom"])("treats %p as a network failure", (error) => {
    expect(failedOutcome(error, textOf)).toEqual({ status: "failed", message: "text:network" });
  });
});

describe("failedSendOutcome", () => {
  const textOf = (kind: string) => `text:${kind}`;

  it("puts a duplicate day and odometer at the odometer field", () => {
    expect(failedSendOutcome("odometerDuplicateSameDay", textOf)).toEqual({
      status: "fieldError",
      error: { field: "odometerKm", code: "odometerDuplicateSameDay" },
    });
  });

  // A Record over every SendErrorCode: a new code is a type error here until it is placed.
  const expectedByCode: Record<SendErrorCode, SaveOutcome> = {
    odometerDuplicateSameDay: {
      status: "fieldError",
      error: { field: "odometerKm", code: "odometerDuplicateSameDay" },
    },
    network: { status: "failed", message: "text:network" },
    gone: { status: "failed", message: "text:gone" },
    foreignUser: { status: "failed", message: "text:foreignUser" },
    sessionExpired: { status: "failed", message: "text:sessionExpired" },
    rateLimited: { status: "failed", message: "text:sessionExpired" },
    rejected: { status: "failed", message: "text:rejected" },
    differs: { status: "failed", message: "text:rejected" },
  };

  it.each(Object.entries(expectedByCode))("maps the code %s", (code, expected) => {
    expect(failedSendOutcome(code as SendErrorCode, textOf)).toEqual(expected);
  });

  it("treats null (no send error) as rejected", () => {
    expect(failedSendOutcome(null, textOf)).toEqual({ status: "failed", message: "text:rejected" });
  });

  it("does not ask for a text at a field error, and the form shows it at the field", () => {
    const unused = jest.fn(() => "unused");
    const outcome = failedSendOutcome("odometerDuplicateSameDay", unused);
    expect(unused).not.toHaveBeenCalled();
    expect(formStateOf(outcome).error).toEqual({
      name: "odometerKm",
      message: "odometerDuplicateSameDay",
      shouldFocus: true,
    });
  });

  it("carries the sign-in text to the form's root error", () => {
    const outcome = failedSendOutcome("sessionExpired", textOf);
    expect(formStateOf(outcome).error).toEqual({
      name: "root",
      message: "text:sessionExpired",
      shouldFocus: false,
    });
  });
});

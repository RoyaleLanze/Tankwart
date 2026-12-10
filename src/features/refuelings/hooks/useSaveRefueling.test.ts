import { onlineManager } from "@tanstack/react-query";

import { i18n } from "@/lib/i18n";

import { SendError } from "../logic/sendError";
import { SAVE_REJECTED_TEXT, sendFailureText } from "../messages";
import type { Refueling, RefuelingInput } from "../types";
import { useSaveRefueling } from "./useSaveRefueling";

// The hook only calls these hooks (mocked here), so it can run without a React renderer.
const mockCreate = jest.fn();
const mockQueue = jest.fn();
jest.mock("./createRefuelingMutation", () => ({
  useCreateRefueling: () => ({ mutateAsync: mockCreate }),
}));
jest.mock("./queueRefuelingMutation", () => ({
  useQueueRefueling: () => ({ mutate: mockQueue }),
}));
jest.mock("@/features/auth/hooks/sessionContext", () => ({ useUserId: () => "u1" }));

const input: RefuelingInput = {
  refueledOn: "2026-11-20",
  volumeMl: 41230,
  pricePerLiterTenthCents: 1749,
  totalCents: 7211,
  odometerKm: 55120,
  stationId: null,
  stationName: "Aral",
  stationAddress: null,
  isFullTank: true,
  previousMissed: false,
  note: null,
};
const stored: Refueling = {
  ...input,
  id: "r1",
  vehicleId: "v1",
  createdAt: "2026-11-20",
  receiptPath: null,
};
// A row that does not match the input, e.g. a value the database stored normalized.
const otherValues: Refueling = { ...stored, note: "normalized" };
const saved = { status: "saved" };
const differs = { status: "differs", message: i18n.t("refuelingForm.savedButDiffers") };
const rejected = { status: "failed", message: SAVE_REJECTED_TEXT };

// The hook calls no React hook except the mocked ones, so it is a plain factory here.
const createSave = useSaveRefueling;
const save = () => createSave("v1", "r1")(input);

beforeEach(() => {
  mockCreate.mockReset();
  mockQueue.mockReset();
  onlineManager.setOnline(true);
});

it("hands the refueling over to the queue when offline, without waiting", async () => {
  onlineManager.setOnline(false);
  await expect(save()).resolves.toEqual({ status: "queued" });
  expect(mockQueue).toHaveBeenCalledWith({ id: "r1", userId: "u1", vehicleId: "v1", input });
  expect(mockCreate).not.toHaveBeenCalled();
});

it("sends id, user, vehicle and input", async () => {
  mockCreate.mockResolvedValue({ row: stored, wasReadBack: false });
  await save();
  expect(mockCreate).toHaveBeenCalledWith({ id: "r1", userId: "u1", vehicleId: "v1", input });
});

it.each([
  ["a fresh insert", stored, false, saved],
  ["a fresh insert, even with other values", otherValues, false, saved],
  ["a read-back row with the same values", stored, true, saved],
  ["a read-back row with other values", otherValues, true, differs],
])("reports %s", async (_case, row, wasReadBack, outcome) => {
  mockCreate.mockResolvedValue({ row, wasReadBack });
  await expect(save()).resolves.toEqual(outcome);
});

it.each([
  [
    "a duplicate odometer at the field",
    new SendError("odometerDuplicateSameDay"),
    { status: "fieldError", error: { field: "odometerKm", code: "odometerDuplicateSameDay" } },
  ],
  [
    "foreignUser with its own text",
    new SendError("foreignUser"),
    { status: "failed", message: sendFailureText("foreignUser") },
  ],
  [
    "sessionExpired with its own text",
    new SendError("sessionExpired"),
    { status: "failed", message: sendFailureText("sessionExpired") },
  ],
  ["an error that is no send error as rejected", new Error("x"), rejected],
])("reports %s", async (_case, error, outcome) => {
  mockCreate.mockRejectedValue(error);
  await expect(save()).resolves.toEqual(outcome);
});

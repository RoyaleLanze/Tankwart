import { onlineManager } from "@tanstack/react-query";
import { renderHook } from "@testing-library/react-native";

import { i18n } from "@/lib/i18n";

import type { SaveOutcome } from "../logic/saveOutcome";
import type { RefuelingInput } from "../types";
import { useNewRefuelingSave } from "./useNewRefuelingSave";

// The hooks it builds on are mocked: what is tested is the order of save, photo and onTaken.
const mockSave = jest.fn();
const mockPhoto = { field: { hasPhoto: false }, applyPhoto: jest.fn() };
jest.mock("./useSaveRefueling", () => ({ useSaveRefueling: () => mockSave }));
jest.mock("./useReceiptPhoto", () => ({ useReceiptPhoto: () => mockPhoto }));
jest.mock("@/lib/useIsOnline", () => ({ useIsOnline: () => true }));
jest.mock("../api/receiptsApi", () => ({ uploadReceipt: jest.fn(), removeReceipt: jest.fn() }));

const input = { odometerKm: 55120 } as RefuelingInput;
const onTaken = jest.fn();
const photoFailed: SaveOutcome = { status: "failed", message: "upload failed" };

async function save(): Promise<SaveOutcome> {
  const { result } = await renderHook(() => useNewRefuelingSave("v1", "r1", onTaken));
  return result.current.save(input);
}

function withPhoto() {
  mockPhoto.field.hasPhoto = true;
}

beforeEach(() => {
  onTaken.mockReset();
  mockSave.mockReset();
  mockPhoto.field.hasPhoto = false;
  mockPhoto.applyPhoto.mockReset().mockResolvedValue({ status: "saved" });
  onlineManager.setOnline(true);
});

afterAll(() => onlineManager.setOnline(true));

it.each<SaveOutcome>([
  { status: "saved" },
  { status: "queued" },
  { status: "differs", message: "older values" },
])("lets go of the old copy (draft or failed one) once $status", async (outcome) => {
  mockSave.mockResolvedValue(outcome);
  await save();
  expect(onTaken).toHaveBeenCalledTimes(1);
});

it.each<SaveOutcome>([
  { status: "failed", message: "rejected" },
  { status: "fieldError", error: { field: "odometerKm", code: "odometerDuplicateSameDay" } },
])("keeps the old copy and the photo after $status, so nothing is lost", async (outcome) => {
  withPhoto();
  mockSave.mockResolvedValue(outcome);
  await expect(save()).resolves.toEqual(outcome);
  expect(mockPhoto.applyPhoto).not.toHaveBeenCalled();
  expect(onTaken).not.toHaveBeenCalled();
});

it("uploads the photo once the row is saved online", async () => {
  withPhoto();
  mockSave.mockResolvedValue({ status: "saved" });
  await expect(save()).resolves.toEqual({ status: "saved" });
  expect(mockPhoto.applyPhoto).toHaveBeenCalledTimes(1);
  expect(onTaken).toHaveBeenCalledTimes(1);
});

it("uploads the photo also when the stored row differs, as its path is the row's id", async () => {
  withPhoto();
  const differs: SaveOutcome = { status: "differs", message: "older values" };
  mockSave.mockResolvedValue(differs);
  await expect(save()).resolves.toEqual(differs);
  expect(mockPhoto.applyPhoto).toHaveBeenCalledTimes(1);
});

it("keeps the row as taken when only the photo upload fails, and says so", async () => {
  withPhoto();
  mockSave.mockResolvedValue({ status: "saved" });
  mockPhoto.applyPhoto.mockResolvedValue(photoFailed);
  // The form stays open with the message; "Speichern" again saves the same row and uploads.
  await expect(save()).resolves.toEqual(photoFailed);
  expect(onTaken).toHaveBeenCalledTimes(1);
});

it("does not hand a photo over to the queue offline", async () => {
  withPhoto();
  onlineManager.setOnline(false);
  await expect(save()).resolves.toEqual({
    status: "failed",
    message: i18n.t("receipt.offlineSaveBlocked"),
  });
  expect(mockSave).not.toHaveBeenCalled();
  expect(mockPhoto.applyPhoto).not.toHaveBeenCalled();
  expect(onTaken).not.toHaveBeenCalled();
});

it("queues one without a photo offline and lets go of the old copy", async () => {
  onlineManager.setOnline(false);
  mockSave.mockResolvedValue({ status: "queued" });
  await expect(save()).resolves.toEqual({ status: "queued" });
  expect(mockSave).toHaveBeenCalledWith(input);
  expect(mockPhoto.applyPhoto).not.toHaveBeenCalled();
  expect(onTaken).toHaveBeenCalledTimes(1);
});

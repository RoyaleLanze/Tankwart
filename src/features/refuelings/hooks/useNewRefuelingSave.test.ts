import { onlineManager } from "@tanstack/react-query";

import type { SaveOutcome } from "../logic/saveOutcome";
import type { RefuelingInput } from "../types";
import { useNewRefuelingSave } from "./useNewRefuelingSave";

// The hook only calls these hooks (mocked here), so it can run without a React renderer.
const mockSave = jest.fn();
const mockPhoto = { field: { hasPhoto: false }, applyPhoto: jest.fn() };
jest.mock("./useSaveRefueling", () => ({ useSaveRefueling: () => mockSave }));
jest.mock("./useReceiptPhoto", () => ({ useReceiptPhoto: () => mockPhoto }));
jest.mock("@/lib/useIsOnline", () => ({ useIsOnline: () => true }));
jest.mock("../api/receiptsApi", () => ({ uploadReceipt: jest.fn(), removeReceipt: jest.fn() }));

const input = { odometerKm: 55120 } as RefuelingInput;
const onTaken = jest.fn();
// The hook calls no React hook except the mocked ones, so it is a plain factory here.
const createSave = useNewRefuelingSave;
const save = () => createSave("v1", "r1", onTaken).save(input);

beforeEach(() => {
  onTaken.mockReset();
  mockSave.mockReset();
  mockPhoto.field.hasPhoto = false;
  mockPhoto.applyPhoto.mockResolvedValue({ status: "saved" });
  onlineManager.setOnline(true);
});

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
])("keeps the old copy after $status, so nothing is lost", async (outcome) => {
  mockSave.mockResolvedValue(outcome);
  await save();
  expect(onTaken).not.toHaveBeenCalled();
});

it("does not hand a photo over to the queue offline", async () => {
  mockPhoto.field.hasPhoto = true;
  onlineManager.setOnline(false);
  await expect(save()).resolves.toMatchObject({ status: "failed" });
  expect(mockSave).not.toHaveBeenCalled();
  expect(onTaken).not.toHaveBeenCalled();
});

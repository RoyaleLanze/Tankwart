import { renderHook } from "@testing-library/react-native";

import type { Vehicle } from "@/features/vehicles/types";

import type { Refueling } from "../types";
import { useEditRefuelingForm } from "./useEditRefuelingForm";

// Only the wiring of the photo to the error above the save button is under test.
const mockClearErrors = jest.fn();
let mockEdits = 0;
jest.mock("./useReceiptPhoto", () => ({
  useReceiptPhoto: () => ({ field: { hasPhoto: true }, edits: mockEdits, applyPhoto: jest.fn() }),
}));
jest.mock("./receiptSave", () => ({ withReceipt: (save: unknown) => save }));
jest.mock("./useUpdateRefueling", () => ({ useUpdateRefueling: () => jest.fn() }));
jest.mock("./useRefuelingForm", () => ({
  useRefuelingForm: () => ({ clearErrors: mockClearErrors }),
}));
jest.mock("@/lib/format", () => ({ decimalSeparator: () => "," }));
jest.mock("../logic/formValues", () => ({ formValuesOf: () => ({}) }));

const vehicle = { id: "v1" } as Vehicle;
const refueling = { id: "r1", receiptPath: "u1/r1.jpg" } as Refueling;

beforeEach(() => {
  mockClearErrors.mockClear();
  mockEdits = 0;
});

it("clears the root error when the user changes the photo, not on another render", async () => {
  const hook = await renderHook(() => useEditRefuelingForm(vehicle, [], refueling));
  mockClearErrors.mockClear();

  await hook.rerender({});
  expect(mockClearErrors).not.toHaveBeenCalled();

  mockEdits = 1;
  await hook.rerender({});
  expect(mockClearErrors).toHaveBeenCalledWith("root");
});

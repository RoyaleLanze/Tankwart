import { fireEvent, screen } from "@testing-library/react-native";
import type { ReactNode } from "react";
import { Text as MockText } from "react-native";

import type { PrefillStation } from "@/features/refuelings/logic/prefill";
import type { Vehicle } from "@/features/vehicles/types";
import { renderWithProviders } from "@/test/renderWithProviders";

import { NewRefuelingForm } from "./NewRefuelingForm";

jest.mock("@/lib/supabase", () => ({ supabase: {} }));
const mockUseNewRefuelingForm = jest.fn();
jest.mock("@/features/refuelings/hooks/useNewRefuelingForm", () => ({
  useNewRefuelingForm: (...args: unknown[]) => mockUseNewRefuelingForm(...args),
}));
const mockUseSaveAndLeave = jest.fn();
jest.mock("@/features/refuelings/hooks/useSaveAndLeave", () => ({
  useSaveAndLeave: (...args: unknown[]) => mockUseSaveAndLeave(...args),
}));
// The fields are covered by the tests of the form components; here only the wiring counts.
jest.mock("@/components/RefuelingForm", () => ({
  RefuelingForm: ({ onSubmit, notice }: { onSubmit: () => void; notice: ReactNode }) => (
    <>
      <MockText onPress={onSubmit}>save</MockText>
      {notice}
    </>
  ),
}));
jest.mock("@/components/DraftRestoredSnackbar", () => ({
  DraftRestoredSnackbar: ({ visible }: { visible: boolean }) =>
    visible ? <MockText>draft restored</MockText> : null,
}));

const submit = jest.fn();
const saveAndLeave = jest.fn();
const props = { userId: "u1", vehicle: {} as Vehicle, refuelings: [] };
const STATION = { id: "s1", name: "Aral" } as PrefillStation;

beforeEach(() => {
  jest.clearAllMocks();
  mockUseNewRefuelingForm.mockReturnValue({
    submit,
    isSubmitting: false,
    showRestored: false,
    dismissRestored: jest.fn(),
    discardDraft: jest.fn(),
  });
  mockUseSaveAndLeave.mockReturnValue(saveAndLeave);
});

describe("NewRefuelingForm", () => {
  it("passes the station to the form hook and leaves to the history after saving with it", async () => {
    await renderWithProviders(<NewRefuelingForm {...props} station={STATION} />);

    expect(mockUseNewRefuelingForm).toHaveBeenCalledWith("u1", props.vehicle, [], STATION);
    expect(mockUseSaveAndLeave).toHaveBeenCalledWith(submit, false, "/history");
    await fireEvent.press(screen.getByText("save"));
    expect(saveAndLeave).toHaveBeenCalledTimes(1);
  });

  it("leaves one step back without a station (no target)", async () => {
    await renderWithProviders(<NewRefuelingForm {...props} />);

    expect(mockUseSaveAndLeave).toHaveBeenCalledWith(submit, false, undefined);
  });

  it("tells the user about a restored draft", async () => {
    mockUseNewRefuelingForm.mockReturnValue({
      submit,
      isSubmitting: false,
      showRestored: true,
      dismissRestored: jest.fn(),
      discardDraft: jest.fn(),
    });
    await renderWithProviders(<NewRefuelingForm {...props} />);

    expect(screen.getByText("draft restored")).toBeOnTheScreen();
  });
});

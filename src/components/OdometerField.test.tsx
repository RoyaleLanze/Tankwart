import { screen } from "@testing-library/react-native";
import { useForm } from "react-hook-form";

import type { RefuelingFormValues } from "@/features/refuelings/logic/formValues";
import type { LastOdometer } from "@/features/refuelings/logic/lastOdometer";
import type { RefuelingWarningCode } from "@/features/refuelings/logic/rules";
import { refuelingWarningText } from "@/features/refuelings/messages";
import type { RefuelingInput } from "@/features/refuelings/types";
import { renderWithProviders } from "@/test/renderWithProviders";

import { OdometerField } from "./OdometerField";

const FROM_REFUELING: LastOdometer = { km: 84_000, source: "refueling" };
const FROM_INITIAL: LastOdometer = { km: 80_000, source: "initial" };
const WARNING: RefuelingWarningCode = "distanceUnusuallyLarge";

const REFUELING_HINT = "Letzter Kilometerstand: 84.000 km";
const INITIAL_HINT = "Kilometerstand beim Anlegen: 80.000 km";
const ERROR_TEXT = "Bitte den Kilometerstand angeben.";

type Props = { lastOdometer: LastOdometer; warning?: RefuelingWarningCode; hasError?: boolean };

function Harness({ lastOdometer, warning, hasError = false }: Props) {
  const { control, setFocus } = useForm<RefuelingFormValues, unknown, RefuelingInput>({
    errors: hasError ? { odometerKm: { type: "custom", message: "odometerMissing" } } : undefined,
  });
  return (
    <OdometerField
      control={control}
      setFocus={setFocus}
      lastOdometer={lastOdometer}
      warning={warning}
    />
  );
}

describe("OdometerField hint below the field", () => {
  it("shows the last refueling reading", async () => {
    await renderWithProviders(<Harness lastOdometer={FROM_REFUELING} />);

    expect(screen.getByText(REFUELING_HINT)).toBeTruthy();
  });

  it("shows the odometer entered with the vehicle when there is no earlier refueling", async () => {
    await renderWithProviders(<Harness lastOdometer={FROM_INITIAL} />);

    expect(screen.getByText(INITIAL_HINT)).toBeTruthy();
  });

  it("replaces the hint with the warning", async () => {
    await renderWithProviders(<Harness lastOdometer={FROM_REFUELING} warning={WARNING} />);

    expect(screen.getByText(refuelingWarningText(WARNING))).toBeTruthy();
    expect(screen.queryByText(REFUELING_HINT)).toBeNull();
  });

  it("replaces the hint with a validation error", async () => {
    await renderWithProviders(<Harness lastOdometer={FROM_REFUELING} hasError />);

    expect(screen.getByText(ERROR_TEXT)).toBeTruthy();
    expect(screen.queryByText(REFUELING_HINT)).toBeNull();
  });

  it("shows only the error when there is an error and a warning", async () => {
    await renderWithProviders(<Harness lastOdometer={FROM_REFUELING} warning={WARNING} hasError />);

    expect(screen.getByText(ERROR_TEXT)).toBeTruthy();
    expect(screen.queryByText(refuelingWarningText(WARNING))).toBeNull();
    expect(screen.queryByText(REFUELING_HINT)).toBeNull();
  });
});

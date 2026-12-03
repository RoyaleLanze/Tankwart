import { screen } from "@testing-library/react-native";
import { useForm } from "react-hook-form";

import { renderWithProviders } from "@/test/renderWithProviders";

import { FormTextField } from "./FormTextField";

type Values = { km: string };

function Harness({ isLive }: { isLive: boolean }) {
  const { control } = useForm<Values>({ defaultValues: { km: "" } });
  return (
    <FormTextField
      control={control}
      name="km"
      label="Kilometerstand"
      errorText={(message) => message}
      helperText="1,5 €/L"
      helperAccessibilityLabel="1 Euro 50 Cent pro Liter"
      helperLive={isLive}
    />
  );
}

describe("FormTextField helperAccessibilityLabel", () => {
  it("labels the live hint with the spoken text", async () => {
    await renderWithProviders(<Harness isLive />);

    expect(screen.getByLabelText("1 Euro 50 Cent pro Liter")).toBeTruthy();
  });

  it("makes the spoken text the accessibility hint of a static hint", async () => {
    await renderWithProviders(<Harness isLive={false} />);

    expect(screen.getByLabelText("Kilometerstand").props.accessibilityHint).toBe(
      "1 Euro 50 Cent pro Liter",
    );
  });
});

import { screen } from "@testing-library/react-native";
import { useForm } from "react-hook-form";

import { renderWithProviders } from "@/test/renderWithProviders";

import { FormDateField } from "./FormDateField";

type Values = { date: string };

function Harness() {
  const { control } = useForm<Values>({ defaultValues: { date: "2026-12-09" } });
  return (
    <FormDateField
      control={control}
      name="date"
      label="Datum"
      icon="calendar"
      hint="Tippe, um ein Datum zu wählen."
      errorText={(message) => message}
    />
  );
}

describe("FormDateField icon", () => {
  it("keeps the decorative icon out of the keyboard focus order", async () => {
    await renderWithProviders(<Harness />);

    // On Android `accessible` also sets the native focusable flag, so both must be false.
    const icon = screen.getByTestId("left-icon-adornment", { includeHiddenElements: true });
    expect(icon.props.accessible).toBe(false);
    expect(icon.props.focusable).toBe(false);
  });
});

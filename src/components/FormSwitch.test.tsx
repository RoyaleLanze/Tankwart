import { fireEvent, screen } from "@testing-library/react-native";
import { useForm } from "react-hook-form";

import { renderWithProviders } from "@/test/renderWithProviders";

import { FormSwitch } from "./FormSwitch";

type Values = { isFullTank: boolean };

function Harness() {
  const { control } = useForm<Values>({ defaultValues: { isFullTank: true } });
  return <FormSwitch control={control} name="isFullTank" label="Vollgetankt" />;
}

// The row and the switch both have the role "switch"; the switch itself is hidden from
// accessibility on purpose, so it needs `hidden: true` and is the one that is not the row.
const nativeSwitch = () =>
  screen.getAllByRole("switch", { hidden: true }).find((element) => element !== row())!;
const row = () => screen.getByRole("switch", { name: "Vollgetankt" });

describe("FormSwitch", () => {
  it("shows the form value on the row and on the switch", async () => {
    await renderWithProviders(<Harness />);

    expect(row()).toBeChecked();
    expect(nativeSwitch().props.value).toBe(true);
  });

  it("changes the value when the row is pressed", async () => {
    await renderWithProviders(<Harness />);

    await fireEvent.press(row());
    expect(row()).not.toBeChecked();
    expect(nativeSwitch().props.value).toBe(false);

    await fireEvent.press(row());
    expect(row()).toBeChecked();
    expect(nativeSwitch().props.value).toBe(true);
  });

  it("changes the same value when the switch itself is toggled", async () => {
    await renderWithProviders(<Harness />);

    await fireEvent(nativeSwitch(), "valueChange", false);
    expect(row()).not.toBeChecked();
    expect(nativeSwitch().props.value).toBe(false);

    await fireEvent(nativeSwitch(), "valueChange", true);
    expect(row()).toBeChecked();
  });
});

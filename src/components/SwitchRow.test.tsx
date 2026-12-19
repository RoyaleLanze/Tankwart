import { fireEvent, screen } from "@testing-library/react-native";

import { renderWithProviders } from "@/test/renderWithProviders";

import { SwitchRow } from "./SwitchRow";

const row = () => screen.getByRole("switch", { name: "Umweg einrechnen" });
const nativeSwitch = () =>
  screen.getAllByRole("switch", { hidden: true }).find((element) => element !== row())!;

describe("SwitchRow", () => {
  it.each([true, false])("shows value=%s on the row and on the switch", async (value) => {
    await renderWithProviders(
      <SwitchRow label="Umweg einrechnen" value={value} onChange={jest.fn()} />,
    );

    if (value) expect(row()).toBeChecked();
    else expect(row()).not.toBeChecked();
    expect(nativeSwitch().props.value).toBe(value);
  });

  it("reports the opposite value when the row is pressed", async () => {
    const onChange = jest.fn();
    await renderWithProviders(<SwitchRow label="Umweg einrechnen" value onChange={onChange} />);

    await fireEvent.press(row());

    expect(onChange).toHaveBeenCalledWith(false);
  });

  it("reports the switch's own value when the switch is toggled", async () => {
    const onChange = jest.fn();
    await renderWithProviders(
      <SwitchRow label="Umweg einrechnen" value={false} onChange={onChange} />,
    );

    await fireEvent(nativeSwitch(), "valueChange", true);

    expect(onChange).toHaveBeenCalledWith(true);
  });

  it("offers the description as accessibility hint", async () => {
    await renderWithProviders(
      <SwitchRow label="Umweg einrechnen" value onChange={jest.fn()} description="Mehr Weg" />,
    );

    expect(screen.getByText("Mehr Weg")).toBeOnTheScreen();
    expect(row().props.accessibilityHint).toBe("Mehr Weg");
  });
});

import { fireEvent, screen } from "@testing-library/react-native";

import { renderWithProviders } from "@/test/renderWithProviders";

import { WrappingButton } from "./WrappingButton";

describe("WrappingButton", () => {
  it("is named by its label", async () => {
    await renderWithProviders(<WrappingButton mode="text" label="Verlauf" onPress={jest.fn()} />);

    expect(screen.getByRole("button", { name: "Verlauf" })).toBeOnTheScreen();
  });

  it("is named by the accessibility label when one is given, the label stays visible", async () => {
    await renderWithProviders(
      <WrappingButton
        mode="text"
        label="Verlauf"
        accessibilityLabel="Gesamten Verlauf anzeigen"
        onPress={jest.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: "Gesamten Verlauf anzeigen" })).toBeOnTheScreen();
    expect(screen.getByText("Verlauf")).toBeOnTheScreen();
  });

  it("is busy and does not press while loading, the spinner takes the place of the icon", async () => {
    const onPress = jest.fn();
    await renderWithProviders(
      <WrappingButton mode="text" label="Abmelden" icon="logout" loading onPress={onPress} />,
    );

    const button = screen.getByRole("button", { name: "Abmelden" });
    expect(button).toBeDisabled();
    expect(button).toBeBusy();
    expect(screen.getByRole("progressbar")).toBeOnTheScreen();
    await fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
  });

  it("shows no spinner and is not busy when not loading", async () => {
    await renderWithProviders(<WrappingButton mode="text" label="Abmelden" onPress={jest.fn()} />);

    expect(screen.queryByRole("progressbar")).not.toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Abmelden" })).not.toBeBusy();
  });
});

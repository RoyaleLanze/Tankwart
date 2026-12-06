import { screen } from "@testing-library/react-native";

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
});

import { screen } from "@testing-library/react-native";
import { StyleSheet, Text } from "react-native";

import { renderWithProviders } from "@/test/renderWithProviders";

import { DetailRow } from "./DetailRow";

describe("DetailRow", () => {
  it("speaks label and text value as one element", async () => {
    await renderWithProviders(<DetailRow label="Montag" value="06:00 - 22:00" />);

    expect(screen.getByLabelText("Montag: 06:00 - 22:00")).toBeOnTheScreen();
  });

  it("speaks the given value label for a component value", async () => {
    await renderWithProviders(
      <DetailRow label="Diesel" value={<Text>1,74</Text>} valueLabel="1 Euro 74 Cent" />,
    );

    expect(screen.getByLabelText("Diesel: 1 Euro 74 Cent")).toBeOnTheScreen();
  });

  // Jest has no layout: this checks the style that does it. The wrapped case was seen on the emulator.
  it("styles the value wrapper to stay at the line end (marginLeft auto)", async () => {
    await renderWithProviders(<DetailRow label="Diesel" value={<Text>1,74</Text>} />);

    const valueBox = screen.getByTestId("detail-row-value");
    expect(StyleSheet.flatten(valueBox.props.style)).toMatchObject({ marginLeft: "auto" });
  });
});

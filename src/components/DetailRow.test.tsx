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

  it("keeps the value at the end of its line when it wraps below the label", async () => {
    await renderWithProviders(<DetailRow label="Diesel" value={<Text>1,74</Text>} />);

    const valueBox = screen.getByText("1,74").parent;
    expect(StyleSheet.flatten(valueBox?.props.style)).toMatchObject({ marginLeft: "auto" });
  });
});

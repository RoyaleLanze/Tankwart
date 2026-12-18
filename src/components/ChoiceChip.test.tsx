import { StyleSheet } from "react-native";
import { screen } from "@testing-library/react-native";

import { renderWithProviders } from "@/test/renderWithProviders";

import { ChoiceChip } from "./ChoiceChip";

describe("ChoiceChip", () => {
  it("speaks the group and the spoken label when both are given", async () => {
    await renderWithProviders(
      <ChoiceChip
        label="Ø-Preis"
        spokenLabel="Durchschnittlicher Literpreis"
        groupLabel="Kennzahl"
        selected={false}
        onPress={jest.fn()}
      />,
    );

    expect(
      screen.getByRole("radio", { name: "Kennzahl: Durchschnittlicher Literpreis" }),
    ).toBeTruthy();
  });

  it("speaks the group and the visible label when there is no spoken label", async () => {
    await renderWithProviders(
      <ChoiceChip label="5 km" groupLabel="Umkreis" selected onPress={jest.fn()} />,
    );

    expect(screen.getByRole("radio", { name: "Umkreis: 5 km" })).toBeTruthy();
  });

  it("speaks only the spoken label without a group", async () => {
    await renderWithProviders(
      <ChoiceChip
        label="Ø-Preis"
        spokenLabel="Durchschnittlicher Literpreis"
        selected={false}
        onPress={jest.fn()}
      />,
    );

    expect(screen.getByRole("radio", { name: "Durchschnittlicher Literpreis" })).toBeTruthy();
  });

  describe("reserved check space", () => {
    const labelMargin = (label: string) =>
      StyleSheet.flatten(screen.getByText(label).props.style).marginLeft;

    it("widens an unselected chip, so selecting it does not change its width", async () => {
      await renderWithProviders(
        <ChoiceChip label="Diesel" selected={false} reserveCheckSpace onPress={jest.fn()} />,
      );

      expect(labelMargin("Diesel")).toBeGreaterThan(16);
    });

    it("keeps the chip as it is without the option or when selected", async () => {
      await renderWithProviders(
        <>
          <ChoiceChip label="Plain" selected={false} onPress={jest.fn()} />
          <ChoiceChip label="Chosen" selected reserveCheckSpace onPress={jest.fn()} />
        </>,
      );

      expect(labelMargin("Plain")).toBe(16);
      expect(labelMargin("Chosen")).toBe(8);
    });
  });
});

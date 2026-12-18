import { fireEvent, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import { renderWithProviders } from "@/test/renderWithProviders";

import { RadiusChips } from "./StationsFilters";
import { MetricSwitch } from "./MetricSwitch";

describe("MetricSwitch", () => {
  it("shows all four metrics as radio chips in a named group", async () => {
    await renderWithProviders(<MetricSwitch value="totalCents" onChange={jest.fn()} />);

    expect(screen.getByLabelText("Kennzahl")).toBeTruthy();
    expect(screen.getAllByRole("radio")).toHaveLength(4);
    expect(screen.getByText("Ø-Preis")).toBeOnTheScreen();
    expect(screen.getByText("Ausgaben")).toBeOnTheScreen();
  });

  it("speaks the group and the price option in words", async () => {
    await renderWithProviders(<MetricSwitch value="totalCents" onChange={jest.fn()} />);

    expect(
      screen.getByRole("radio", { name: "Kennzahl: Durchschnittlicher Literpreis" }),
    ).toBeTruthy();
    expect(screen.getByRole("radio", { name: "Kennzahl: Ausgaben" })).toBeTruthy();
  });

  it("marks only the chosen metric as selected", async () => {
    await renderWithProviders(<MetricSwitch value="totalCents" onChange={jest.fn()} />);

    expect(screen.getByRole("radio", { name: "Kennzahl: Ausgaben" })).toBeSelected();
    expect(screen.getByRole("radio", { name: "Kennzahl: Verbrauch" })).not.toBeSelected();
  });

  it("reports the pressed metric", async () => {
    const onChange = jest.fn();
    await renderWithProviders(<MetricSwitch value="totalCents" onChange={onChange} />);

    fireEvent.press(screen.getByRole("radio", { name: "Kennzahl: Verbrauch" }));

    expect(onChange).toHaveBeenCalledWith("consumptionMlPer100Km");
  });

  describe("width of the chips", () => {
    const labelMargin = (label: string) =>
      StyleSheet.flatten(screen.getByText(label).props.style).marginLeft;

    it("keeps room for the check mark, so selecting a metric does not shift the row", async () => {
      await renderWithProviders(<MetricSwitch value="totalCents" onChange={jest.fn()} />);

      expect(labelMargin("km")).toBeGreaterThan(16);
    });

    it("is not done for the radius chips, which would wrap at the default font size", async () => {
      await renderWithProviders(<RadiusChips radiusKm={5} onChange={jest.fn()} />);

      expect(labelMargin("2 km")).toBe(16);
    });
  });
});

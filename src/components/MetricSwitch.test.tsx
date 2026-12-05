import { fireEvent, screen } from "@testing-library/react-native";

import { renderWithProviders } from "@/test/renderWithProviders";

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
});

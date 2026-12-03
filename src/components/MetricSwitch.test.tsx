import { screen } from "@testing-library/react-native";

import { renderWithProviders } from "@/test/renderWithProviders";

import { MetricSwitch } from "./MetricSwitch";

describe("MetricSwitch", () => {
  it("shows the price option with the Ø sign and speaks it in words", async () => {
    await renderWithProviders(<MetricSwitch value="totalCents" onChange={jest.fn()} />);

    expect(screen.getByText("Ø-Preis")).toBeOnTheScreen();
    expect(screen.getByLabelText("Durchschnittlicher Literpreis")).toBeTruthy();
    expect(screen.getByText("Ausgaben")).toBeOnTheScreen();
  });
});

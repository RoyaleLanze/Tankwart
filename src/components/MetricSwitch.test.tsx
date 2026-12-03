import { screen } from "@testing-library/react-native";
import * as ReactNative from "react-native";

import { METRIC_SWITCH_STACK_SCALE } from "@/lib/fontScale";
import { renderWithProviders } from "@/test/renderWithProviders";

import { MetricSwitch } from "./MetricSwitch";

describe("MetricSwitch", () => {
  afterEach(() => jest.restoreAllMocks());

  it("shows the price option with the Ø sign and speaks it in words", async () => {
    await renderWithProviders(<MetricSwitch value="totalCents" onChange={jest.fn()} />);

    expect(screen.getByText("Ø-Preis")).toBeOnTheScreen();
    expect(screen.getByLabelText("Durchschnittlicher Literpreis")).toBeTruthy();
    expect(screen.getByText("Ausgaben")).toBeOnTheScreen();
  });

  it("speaks the price option in words also as stacked buttons at a large font", async () => {
    jest.spyOn(ReactNative, "useWindowDimensions").mockReturnValue({
      width: 400,
      height: 800,
      scale: 2,
      fontScale: METRIC_SWITCH_STACK_SCALE,
    });
    await renderWithProviders(<MetricSwitch value="totalCents" onChange={jest.fn()} />);

    expect(screen.getByText("Ø-Preis")).toBeOnTheScreen();
    expect(screen.getByRole("radio", { name: "Durchschnittlicher Literpreis" })).toBeTruthy();
  });
});

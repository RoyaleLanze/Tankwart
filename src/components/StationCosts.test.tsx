import { screen } from "@testing-library/react-native";

import type { DetailCosts } from "@/features/stations/logic/detailCosts";
import { renderWithProviders } from "@/test/renderWithProviders";

import { StationCosts } from "./StationCosts";

const INCLUDED: DetailCosts = {
  fuelType: "e10",
  volumeMl: 40_000,
  detour: "included",
  detourMl: 910,
  refillCents: 6996,
  detourCents: 159,
  totalCents: 7155,
};
const NOT_COUNTED: DetailCosts = {
  ...INCLUDED,
  detourMl: null,
  detourCents: 0,
  totalCents: 6996,
};

describe("StationCosts", () => {
  it("shows refill, detour and total", async () => {
    await renderWithProviders(<StationCosts costs={INCLUDED} />);

    expect(screen.getByText("Kosten für Super E10")).toBeOnTheScreen();
    // TalkBack reads "L" as a letter, so the label says "Liter"
    expect(screen.getByLabelText("Tanken (40,0 Liter): 69,96 €")).toBeOnTheScreen();
    expect(screen.getByLabelText("Anfahrt (+0,9 Liter): 1,59 €")).toBeOnTheScreen();
    expect(screen.getByLabelText("Gesamt: 71,55 €")).toBeOnTheScreen();
    expect(screen.queryByText(/Ohne Umweg gerechnet/)).not.toBeOnTheScreen();
  });

  it.each([
    ["unknown", "Ohne Umweg gerechnet (Verbrauch unbekannt)."],
    ["off", "Ohne Umweg gerechnet (Umweg einrechnen ist aus)."],
  ] as const)("leaves out the detour line and says why (%s)", async (detour, note) => {
    await renderWithProviders(<StationCosts costs={{ ...NOT_COUNTED, detour }} />);

    expect(screen.queryByLabelText(/^Anfahrt/)).not.toBeOnTheScreen();
    expect(screen.getByLabelText("Gesamt: 69,96 €")).toBeOnTheScreen();
    expect(screen.getByText(note)).toBeOnTheScreen();
  });
});

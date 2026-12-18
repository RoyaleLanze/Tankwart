import { screen } from "@testing-library/react-native";

import type { CostsResult, DetailCosts } from "@/features/stations/logic/detailCosts";
import { renderWithProviders } from "@/test/renderWithProviders";

import { StationCosts } from "./StationCosts";

const INCLUDED: DetailCosts = {
  fuelType: "e10",
  volumeMl: 40_000,
  detour: "included",
  detourMeters: 1_900,
  refillCents: 6996,
  detourCents: 159,
  totalCents: 7155,
};
const SHARE = 80;
const ok = (costs: DetailCosts): CostsResult => ({ status: "ok", costs, tankSharePercent: SHARE });
const NOT_COUNTED: DetailCosts = {
  ...INCLUDED,
  detourMeters: null,
  detourCents: 0,
  totalCents: 6996,
};

describe("StationCosts", () => {
  it("shows refill, detour and total", async () => {
    await renderWithProviders(<StationCosts result={ok(INCLUDED)} />);

    expect(screen.getByText("Kosten für Super E10, Tankmenge 80\u00A0%")).toBeOnTheScreen();
    // TalkBack reads "L" as a letter, so the label says "Liter"
    expect(screen.getByLabelText("Tanken (40,0 Liter): 69,96 Euro")).toBeOnTheScreen();
    expect(
      screen.getByLabelText("Anfahrt (circa 1,9 Kilometer, hin und zurück): 1,59 Euro"),
    ).toBeOnTheScreen();
    expect(screen.getByLabelText("Gesamt: 71,55 Euro")).toBeOnTheScreen();
    expect(screen.queryByText(/Ohne Umweg gerechnet/)).not.toBeOnTheScreen();
  });

  it.each([
    ["unknown", "Ohne Umweg gerechnet (Verbrauch unbekannt)."],
    ["off", "Ohne Umweg gerechnet (Umweg einrechnen ist aus)."],
  ] as const)("leaves out the detour line and says why (%s)", async (detour, note) => {
    await renderWithProviders(<StationCosts result={ok({ ...NOT_COUNTED, detour })} />);

    expect(screen.queryByLabelText(/^Anfahrt/)).not.toBeOnTheScreen();
    expect(screen.getByLabelText("Gesamt: 69,96 Euro")).toBeOnTheScreen();
    expect(screen.getByText(note)).toBeOnTheScreen();
  });

  it.each([
    ["noRoute", null, "Die Kosten erscheinen, wenn du die Tankstelle aus der Liste öffnest."],
    ["noVehicle", "e10", "Die Kosten erscheinen, sobald du ein Fahrzeug angelegt hast."],
    ["fuelNotOffered", "diesel", "Diesel gibt es hier nicht, deshalb fehlen die Kosten."],
  ] as const)("says why there are no costs (%s)", async (reason, fuelType, note) => {
    await renderWithProviders(
      <StationCosts result={{ status: "unavailable", reason, fuelType }} />,
    );

    expect(screen.getByText("Kosten")).toBeOnTheScreen();
    expect(screen.getByText(note)).toBeOnTheScreen();
    expect(screen.queryByLabelText(/^Gesamt/)).not.toBeOnTheScreen();
  });
});

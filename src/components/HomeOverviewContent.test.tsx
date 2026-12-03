import { screen } from "@testing-library/react-native";

import { homeOverview } from "@/features/stats/logic/overview";
import { renderWithProviders } from "@/test/renderWithProviders";

import { HomeOverviewContent } from "./HomeOverviewContent";

describe("HomeOverviewContent", () => {
  it("says why the consumption and price tiles have no value", async () => {
    const overview = homeOverview([], 0, "2026-12-03");
    await renderWithProviders(
      <HomeOverviewContent overview={overview} latest={undefined} onOpenRefueling={jest.fn()} />,
    );

    expect(
      screen.getByLabelText("Durchschnittsverbrauch der letzten 12 Monate: Noch zu wenige Daten"),
    ).toBeTruthy();
    expect(
      screen.getByLabelText("Durchschnittlicher Literpreis im Monat: Keine Betankung"),
    ).toBeTruthy();
    expect(screen.getByText("Ø-Preis (Monat)")).toBeOnTheScreen();
  });
});

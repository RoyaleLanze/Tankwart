import { screen } from "@testing-library/react-native";
import { Text } from "react-native-paper";

import { renderWithProviders } from "@/test/renderWithProviders";

import { KpiTile } from "./KpiTile";

describe("KpiTile", () => {
  it("speaks the label with the value and unit by default", async () => {
    await renderWithProviders(<KpiTile label="Gefahrene km" value="1.234" unit="km" />);
    expect(screen.getByLabelText("Gefahrene km: 1.234 km")).toBeTruthy();
  });

  it("speaks the spoken label instead of the visible one", async () => {
    await renderWithProviders(
      <KpiTile label="Ø-Preis (Monat)" spokenLabel="Durchschnittlicher Literpreis" value="1,74" />,
    );
    expect(screen.getByLabelText("Durchschnittlicher Literpreis: 1,74")).toBeTruthy();
    expect(screen.getByText("Ø-Preis (Monat)")).toBeOnTheScreen();
  });

  it("shows the label below the value in the valueFirst layout, with the icon not spoken", async () => {
    await renderWithProviders(
      <KpiTile
        layout="valueFirst"
        icon="speedometer"
        label="Strecke (Monat)"
        value="517"
        unit="km"
      />,
    );
    expect(screen.getByLabelText("Strecke (Monat): 517 km")).toBeTruthy();
    expect(screen.getByText("Strecke (Monat)")).toBeOnTheScreen();
  });

  it("appends the spoken footer to the label and shows the footer below the label", async () => {
    await renderWithProviders(
      <KpiTile
        layout="valueFirst"
        label="Verbrauch"
        value="6,4"
        unit="L/100 km"
        footer={<Text>Anmerkung</Text>}
        spokenFooter="Anmerkung gesprochen"
      />,
    );
    expect(screen.getByLabelText("Verbrauch: 6,4 L/100 km. Anmerkung gesprochen")).toBeTruthy();
    expect(screen.getByText("Anmerkung")).toBeOnTheScreen();
  });

  it("adds nothing to the spoken label without a spoken footer", async () => {
    await renderWithProviders(
      <KpiTile label="Verbrauch" value="6,4" unit="L/100 km" footer={<Text>Anmerkung</Text>} />,
    );
    expect(screen.getByLabelText("Verbrauch: 6,4 L/100 km")).toBeTruthy();
  });

  it("leaves out an empty spoken footer", async () => {
    await renderWithProviders(
      <KpiTile label="Verbrauch" value="6,4" unit="L/100 km" spokenFooter="" />,
    );
    expect(screen.getByLabelText("Verbrauch: 6,4 L/100 km")).toBeTruthy();
  });
});

import { screen } from "@testing-library/react-native";

import { renderWithProviders } from "@/test/renderWithProviders";

import { ComparisonSavings } from "./ComparisonSavings";

async function renderSavings(savingsCents: number | null) {
  await renderWithProviders(
    <ComparisonSavings savingsCents={savingsCents} baseMonth="Oktober" currentMonth="November" />,
  );
}

describe("ComparisonSavings", () => {
  it("shows no amount at zero, only the 'hardly any difference' text", async () => {
    await renderSavings(0);
    expect(screen.getByText(/Kaum Unterschied/)).toBeOnTheScreen();
    expect(screen.queryByText(/€/)).not.toBeOnTheScreen();
  });

  it("shows the absolute amount and both months when it is cheaper", async () => {
    await renderSavings(250);
    expect(screen.getByText(/2,50/)).toBeOnTheScreen();
    expect(screen.getByText(/November.*weniger bezahlt.*Oktober/)).toBeOnTheScreen();
  });

  it("speaks the amount as 'Euro' in one label with title and text", async () => {
    await renderSavings(250);
    expect(screen.getByLabelText(/^Ersparnis\. 2,50 Euro\. Im November.*Oktober/)).toBeTruthy();
  });

  it("speaks title and text without an empty segment when there is no amount", async () => {
    await renderSavings(0);
    expect(screen.getByLabelText(/^Ersparnis\. Kaum Unterschied/)).toBeTruthy();
    expect(screen.queryByLabelText(/\.\s*\./)).toBeNull();
  });

  it("shows only the hint without data", async () => {
    await renderSavings(null);
    expect(screen.getByText(/mindestens eine Betankung/)).toBeOnTheScreen();
    expect(screen.queryByText(/€/)).not.toBeOnTheScreen();
  });
});

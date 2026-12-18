import { screen } from "@testing-library/react-native";

import { NO_VALUE } from "@/lib/format";
import { renderWithProviders } from "@/test/renderWithProviders";

import { YearHeader } from "./YearHeader";

describe("YearHeader", () => {
  it("shows the sum of the year with the average per month", async () => {
    await renderWithProviders(
      <YearHeader
        metric="totalCents"
        year={2026}
        monthLabel={null}
        figures={{ value: 148_736, average: 12_395, averageScope: "month" }}
      />,
    );

    expect(screen.getByText("Ausgaben · 2026")).toBeOnTheScreen();
    expect(screen.getByText("1.487,36 €")).toBeOnTheScreen();
    expect(screen.getByText("Ø 123,95 € pro Monat")).toBeOnTheScreen();
  });

  it("speaks it as one announcement without the Ø sign", async () => {
    await renderWithProviders(
      <YearHeader
        metric="avgPricePerLiterTenthCents"
        year={2026}
        monthLabel="Juni 2026"
        figures={{ value: 1727, average: 1719, averageScope: "year" }}
      />,
    );

    expect(
      screen.getByLabelText(
        "Durchschnittlicher Literpreis · Juni 2026. 1 Euro 72,7 Cent pro Liter. Durchschnitt 1 Euro 71,9 Cent pro Liter im Jahr 2026",
      ),
    ).toBeTruthy();
  });

  it("shows a dash and still the average for a month without refuelings", async () => {
    await renderWithProviders(
      <YearHeader
        metric="totalCents"
        year={2026}
        monthLabel="Januar 2026"
        figures={{ value: null, average: 12_395, averageScope: "month" }}
      />,
    );

    expect(screen.getByText(NO_VALUE)).toBeOnTheScreen();
    expect(screen.getByText("Ø 123,95 € pro Monat")).toBeOnTheScreen();
    expect(
      screen.getByLabelText(
        "Ausgaben · Januar 2026. keine Betankung. Durchschnitt 123,95 Euro pro Monat",
      ),
    ).toBeTruthy();
  });

  it("is one header node that announces changes", async () => {
    await renderWithProviders(
      <YearHeader
        metric="totalCents"
        year={2026}
        monthLabel={null}
        figures={{ value: 148_736, average: 12_395, averageScope: "month" }}
      />,
    );

    const header = screen.getByRole("header");
    expect(header.props.accessibilityLiveRegion).toBe("polite");
  });
});

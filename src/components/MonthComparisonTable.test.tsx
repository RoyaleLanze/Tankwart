import { screen } from "@testing-library/react-native";

import { refueling } from "@/features/stats/__fixtures__/statsFixture";
import { compareMonths } from "@/features/stats/logic/monthComparison";
import { renderWithProviders } from "@/test/renderWithProviders";

import { MonthComparisonTable } from "./MonthComparisonTable";

const MONTHS = { base: "2026-10", current: "2026-11" } as const;

async function renderTable(refuelings: Parameters<typeof compareMonths>[0]) {
  await renderWithProviders(
    <MonthComparisonTable
      comparison={compareMonths(refuelings, 9_000, MONTHS)}
      baseMonth="Oktober 2026"
      currentMonth="November 2026"
    />,
  );
}

describe("MonthComparisonTable", () => {
  it("speaks the price row in words, without the Ø sign and the unit sign", async () => {
    await renderTable([
      refueling({ refueledOn: "2026-10-05", pricePerLiterTenthCents: 1749, odometerKm: 9_500 }),
      refueling({ refueledOn: "2026-11-05", pricePerLiterTenthCents: 1712, odometerKm: 10_000 }),
    ]);

    expect(screen.getByText("Ø-Literpreis")).toBeOnTheScreen();
    expect(
      screen.getByLabelText(
        "Durchschnittlicher Literpreis: Oktober 2026 1 Euro 74,9 Cent pro Liter, " +
          "November 2026 1 Euro 71,2 Cent pro Liter, 3,7 Cent pro Liter weniger",
      ),
    ).toBeTruthy();
  });

  it("speaks the spending and its difference with 'Euro' instead of the € sign", async () => {
    await renderTable([
      refueling({ refueledOn: "2026-10-05", totalCents: 5000, odometerKm: 9_500 }),
      refueling({ refueledOn: "2026-11-05", totalCents: 7550, odometerKm: 10_000 }),
    ]);

    expect(
      screen.getByLabelText(
        "Ausgaben: Oktober 2026 50,00 Euro, November 2026 75,50 Euro, 25,50 Euro mehr",
      ),
    ).toBeTruthy();
  });

  it("speaks liters and a month without refueling as 'keine Betankung'", async () => {
    await renderTable([refueling({ refueledOn: "2026-11-05", volumeMl: 40_000 })]);

    expect(
      screen.getByLabelText(
        "Getankte Liter: Oktober 2026 keine Betankung, November 2026 40,0 Liter, kein Vergleich möglich",
      ),
    ).toBeTruthy();
    expect(screen.getByLabelText(/^Ausgaben: Oktober 2026 keine Betankung/)).toBeTruthy();
  });

  it("speaks the distance in words and a missing consumption as 'keine Daten'", async () => {
    await renderTable([refueling({ refueledOn: "2026-11-05", odometerKm: 10_000 })]);

    expect(
      screen.getByLabelText(
        /^Gefahrene Kilometer: Oktober 2026 keine Betankung, November 2026 \d[\d.]* Kilometer,/,
      ),
    ).toBeTruthy();
    expect(screen.getByLabelText(/^Durchschnittsverbrauch: Oktober 2026 keine Daten/)).toBeTruthy();
  });

  it("says 'unverändert' for an equal price, in the row and in the spoken label", async () => {
    await renderTable([
      refueling({ refueledOn: "2026-10-05", odometerKm: 9_500 }),
      refueling({ refueledOn: "2026-11-05", odometerKm: 10_000 }),
    ]);

    expect(
      screen.getByLabelText(
        "Durchschnittlicher Literpreis: Oktober 2026 1 Euro 75,0 Cent pro Liter, " +
          "November 2026 1 Euro 75,0 Cent pro Liter, unverändert",
      ),
    ).toBeTruthy();
    expect(screen.getAllByText("unverändert").length).toBeGreaterThan(0);
  });
});
